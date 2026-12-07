// SVL #57: the GitHub Action publishes site/ to gh-pages by itself (job "site") and checks that the Pages link serves it.
// Runs tools/publish_site.sh against a throw-away bare repo and tools/check_site.sh against a local web server (no network, no GitHub).
const fs = require('fs'), os = require('os'), path = require('path'), { execSync, spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const sh = (cmd, cwd, env) => execSync(cmd, { cwd, env: Object.assign({}, process.env, env || {}), stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const shTry = (cmd, cwd, env) => { try { return { code: 0, out: sh(cmd, cwd, env) }; } catch (e) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; } };

// 1. the workflow: job "site" after the tests, only on main pushes, write permission only there, publish + check
const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
const site = (wf.split(/\n  site:\n/)[1] || '');
ok(site.length > 0, 'deploy.yml has a job "site"');
ok(/needs: test/.test(site), 'site job runs after the tests');
ok(/github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'/.test(site), 'site job only on pushes to main');
ok(/permissions:\s*\n\s*contents: write/.test(site), 'site job may push (contents: write)');
ok(/^permissions:\s*\n\s*contents: read/m.test(wf), 'the workflow default stays read-only');
ok((wf.match(/contents: write/g) || []).length === 1, 'write permission only in the site job');
ok(/node tests\/no_leak_test\.js/.test(site), 'site job runs no_leak before publishing');
ok(/bash tools\/publish_site\.sh/.test(site) && /bash tools\/check_site\.sh/.test(site), 'site job publishes then checks');
ok(site.indexOf('publish_site.sh') < site.indexOf('check_site.sh'), 'check after publish');
ok(/clasp create-deployment/.test(wf.split(/\n  site:\n/)[0]), 'the deploy job is still there');

// 2. publish_site.sh on a scratch repo + bare "remote"
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'svl57-'));
const repo = path.join(T, 'repo'), bare = path.join(T, 'remote.git');
fs.mkdirSync(path.join(repo, 'tools'), { recursive: true });
fs.cpSync(path.join(ROOT, 'site'), path.join(repo, 'site'), { recursive: true });
for (const f of ['publish_site.sh', 'check_site.sh']) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(repo, 'tools', f));
const G = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
sh('git init -q --bare ' + JSON.stringify(bare), T);
sh('git init -q -b main && git config user.name t && git config user.email t@t && git add -A && git commit -qm init && git remote add origin ' + JSON.stringify(bare), repo, G);
const tree = () => sh('git ls-tree -r --name-only gh-pages', bare).trim().split('\n').sort();
const siteFiles = fs.readdirSync(path.join(repo, 'site')).sort();

let r = shTry('bash tools/publish_site.sh', repo, G);
ok(r.code === 0 && /gh-pages: published/.test(r.out), 'first publish creates gh-pages: ' + r.out);
ok(JSON.stringify(tree()) === JSON.stringify(siteFiles.concat('.nojekyll').sort()), 'gh-pages = the files of site/ + .nojekyll, nothing else');
for (const f of siteFiles) ok(sh('git rev-parse gh-pages:' + f, bare) === sh('git rev-parse HEAD:site/' + f, repo), 'same bytes: ' + f);
ok(/site: publish from main [0-9a-f]{7}/.test(sh('git log -1 --format=%s gh-pages', bare)), 'commit message names the main commit');

r = shTry('bash tools/publish_site.sh', repo, G);
ok(r.code === 0 && /nothing to publish/.test(r.out), 'unchanged site/ → nothing published');
ok(sh('git rev-list --count gh-pages', bare).trim() === '1', 'no empty commit on gh-pages');

const outFile = path.join(T, 'gh_out');
fs.appendFileSync(path.join(repo, 'site/index.html'), '\n<!-- #57 -->\n');
sh('git commit -qam "change index"', repo, G);
r = shTry('bash tools/publish_site.sh', repo, Object.assign({ GITHUB_OUTPUT: outFile }, G));
ok(r.code === 0 && /gh-pages: published/.test(r.out), 'changed site/ → published again');
ok(sh('git rev-parse gh-pages:index.html', bare) === sh('git rev-parse HEAD:site/index.html', repo), 'the changed file is on gh-pages');
ok(sh('git rev-list --count gh-pages', bare).trim() === '2', 'gh-pages history kept (fast-forward, no force push)');
ok(/published=yes/.test(fs.readFileSync(outFile, 'utf8')), 'GITHUB_OUTPUT published=yes');

// a clone that only has main (like the Action checkout / a single-branch clone) still finds gh-pages (#56)
const clone = path.join(T, 'clone');
sh('git push -q origin main', repo, G);
sh('git clone -q --single-branch -b main ' + JSON.stringify(bare) + ' clone', T);
r = shTry('bash tools/publish_site.sh', clone, G);
ok(r.code === 0 && /nothing to publish/.test(r.out), 'single-branch clone: finds gh-pages, nothing to publish: ' + r.out);

fs.writeFileSync(path.join(repo, 'site/data.json'), '{}');
r = shTry('bash tools/publish_site.sh', repo, G);
ok(r.code !== 0 && /not allowed on the Pages site/.test(r.out), 'a non-site file in site/ stops the publish');
ok(sh('git rev-list --count gh-pages', bare).trim() === '2', 'nothing pushed after the stop');
fs.unlinkSync(path.join(repo, 'site/data.json'));
ok(!fs.readdirSync(T).some(n => /^tmp\./.test(n)) && !/worktree/.test(sh('git worktree list', repo).split('\n').slice(1).join('')), 'no worktree left behind');

// 3. check_site.sh against a local server serving gh-pages content
const served = path.join(T, 'served');
sh('git worktree add -q --detach ' + JSON.stringify(served) + ' gh-pages', bare);
const port = 18000 + Math.floor(Math.random() * 1000);
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: served, stdio: 'ignore' });
const wait = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
for (let i = 0; i < 50 && shTry('curl -fs http://127.0.0.1:' + port + '/index.html', T).code !== 0; i++) wait(100);
const U = { SITE_URL: 'http://127.0.0.1:' + port + '/', WAIT_MAX: '0' };
r = shTry('bash tools/check_site.sh', repo, U);
ok(r.code === 0 && /sha-256 equal/.test(r.out), 'check_site: served = site/ → OK: ' + r.out);
fs.appendFileSync(path.join(repo, 'site/icon.svg'), '\n');
r = shTry('bash tools/check_site.sh', repo, U);
ok(r.code !== 0 && /still serves old\/missing: icon\.svg/.test(r.out), 'check_site: an old file is named and fails: ' + r.out);
srv.kill();

// 4. README documents it
const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
ok(/check_site\.sh/.test(readme) && /job `site`/.test(readme), 'README: the Action publishes site/ (job site) + check_site');

fs.rmSync(T, { recursive: true, force: true });
console.log(`site57_test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
