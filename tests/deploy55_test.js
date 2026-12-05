// SVL #55 (Math Gym #97) the deploy check: ?build=1 names the build; ?update=1 / ?flush=1 name it near the start (the Action compares it with its commit).
const { makeGas } = require('./server');
let F = 0, P = 0;
function check(c, m) { if (c) { P++; console.log('  ✓ ' + m); } else { F++; console.log('  ✗ FAIL: ' + m); } }
const g = makeGas();
const get = p => { g.fresh(); const o = g.call('doGet', [{ parameter: p }]); return typeof o === 'string' ? o : (o.getContent ? o.getContent() : String(o.content || o)); };
g.ctx.APP_BUILD = 'abc1234';
const b = get({ build: '1' });
check(b === 'SAT Verbal Lib build: abc1234', '?build=1 → "' + b + '" (one short line, no data)');
const u1 = get({ update: '1' }), u2 = get({ update: '1' });
check(/^SAT Verbal Lib update: (done|done with notes) · build abc1234 · v\d/.test(u1), '?update=1 → "' + u1.slice(0, 60) + '…" (the build comes first)');
check(/^SAT Verbal Lib update: already up to date · build abc1234 · v\d/.test(u2), 'again → "already up to date · build abc1234 …"');
check(u1.slice(0, 400).includes('build abc1234'), 'the build is within the first 400 characters the Action reads');
const f = get({ flush: '1' });
check(/flushed · build abc1234$/.test(f), '?flush=1 → "' + f + '"');
console.log('\ndeploy55: ' + P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
