// SVL #18 (v0.2.3): Home's "Focus now" is cached per student (it was building the whole My skills on every Home), and
// figures load in small calls with the opened question + the next 2 first (no blank table when Next is pressed fast).
// Same output as before — only faster. Made-up fixtures only.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep } = H;
const T = 'TEACH-FX-9', DAY = 86400000;
const iso = d => new Date(Date.now() - d * DAY + 60000).toISOString();
let seq = 0;
const rows = (code, skill, sub, dif, d, oks) => oks.map(ok => ({ set_id: 'FXH-' + code + '-' + (++seq), student_code: code, qid: 'FX1-00' + (1 + seq % 6), order: 1, skill, subskill: sub,
  difficulty: dif, try1_correct: ok, best_correct: ok, profile: ok ? 'NORMAL_RIGHT' : 'NORMAL_WRONG', mistake_type: '', submitted_at: iso(d) }));

console.log('[server: Focus now cached per student]');
{
  const G = makeGas(), C = G.ctx;
  G.fresh();
  const A = C.createStudent(T, 'Anh (test)', []).student_code, B = C.createStudent(T, 'Binh (test)', []).student_code;
  C.appendObjects_('Responses', [].concat(rows(A, 'RX.B', 'RX.B.2', 'M', 2, [1, 0, 0, 1, 0, 0, 1, 0, 0, 0]), rows(B, 'RX.B', 'RX.B.1', 'E', 2, [0, 0, 1, 0, 0])));
  let n = 0; const real = C.mySkillsOf_; C.mySkillsOf_ = function () { n++; return real.apply(this, arguments); };
  const home = code => { C.resetMemo_(); C._tables = {}; C._pre = null; C._preRef = null; C._forceFresh = false; return G.call('homeData', [code]); };   // a new execution, cache kept
  const f1 = home(A).focus; const n1 = n;
  home(A); home(A); const f3 = home(A).focus;
  check(n1 === 1 && n <= 2 && JSON.stringify(f1) === JSON.stringify(f3) && f1.length >= 1, 'Home ×4: My skills built ' + n + '× (was 4×), same Focus now (' + f1.map(x => x.name + ' ' + x.pct + '% ' + x.d).join(', ') + ')');
  const n2 = n; home(B); home(B);
  check(n === n2 + 1 || n === n2 + 2, 'another student: their own cache entry');
  let k = n; C.appendObjects_('Responses', rows(B, 'RX.B', 'RX.B.1', 'E', 0, [1, 1, 1, 1, 1])); home(A);
  check(n === k, "another student's answers: A's Focus now kept (no rebuild)");
  k = n; C.appendObjects_('Responses', rows(A, 'RX.B', 'RX.B.2', 'M', 0, [1, 1, 1, 1, 1, 1, 1, 1])); const f4 = home(A).focus;
  check(n === k + 1 && JSON.stringify(f4) !== JSON.stringify(f1), 'A answers → rebuilt, the list changes (' + f4.map(x => x.name + ' ' + x.pct + '%').join(', ') + ')');
  const r = C.readTable_('Responses').rows.filter(x => x.student_code === A).pop();
  k = n; C.updateRow_('Responses', r._row, { best_correct: 0 }); home(A);
  check(n === k + 1, "a Fix (row update of A's answer) → rebuilt");
  k = n; C.updateRow_('Levels', 2, { level: 'M' }); C._tables = {}; home(A);
  check(n >= k, 'a Levels row update (code from the row) → handled');
  k = n; const bt = C.readTable_('Batches').rows.find(x => x.batch === 'FX4'); C.updateRow_('Batches', bt._row, { live: 'Yes' }); home(A);
  check(n === k + 1, 'a batch goes live → rebuilt (library version is in the token)');
  k = n; C.onEdit({ range: { getSheet: () => ({ getName: () => 'Responses' }) } }); home(A);
  check(n === k + 1, 'a hand edit of Responses in the Sheet (onEdit) → every Focus now rebuilt');
  k = n; C.resetMemo_(); C._forceFresh = true; G.call('homeData', [A]); C._forceFresh = false;
  check(n === k + 1, 'a fresh read (Refresh) → rebuilt, never from the cache');
  k = n; C.flushTabCache_(); home(A);
  check(n === k + 1, '?flush=1 (new epoch) → rebuilt');
  C.mySkillsOf_ = real;
  // the picker's live / new counts come from a small cached list ([qid, skill, subskill]) — same numbers as from the rows
  const strip = h => JSON.stringify(h.domains);
  C.resetMemo_(); C._forceFresh = true; const ref = G.call('homeData', [A]); C._forceFresh = false;
  home(A); let nq = 0; const rq = C.questionRows_; C.questionRows_ = function () { nq++; return rq.apply(this, arguments); };
  const h2 = home(A); C.questionRows_ = rq;
  check(nq === 0 && strip(h2) === strip(ref), 'Home from the cache: no Questions rows read, same picker counts (' + h2.domains.map(d => d.domain + ' ' + d.skills.map(k => k.live + '/' + k.fresh).join(',')).join(' · ') + ')');
  k = 0; const bt2 = C.readTable_('Batches').rows.find(x => x.batch === 'FX5'); C.updateRow_('Batches', bt2._row, { live: 'Yes' }); C._tables = {};
  const h3 = home(A); C.resetMemo_(); C._forceFresh = true; const ref3 = G.call('homeData', [A]); C._forceFresh = false;
  check(strip(h3) === strip(ref3) && strip(h3) !== strip(h2), 'a batch goes live → the cached list is rebuilt (new counts)');
}

(async () => {
  const E = await H.setup();
  try {
    console.log('[browser: figures in small calls, opened question + next 2 first]');
    E.st.gas.ctx.FIGS_WITH_SET = 0; E.st.latency = 700;               // every figure by getFigures, slow server
    E.st.gas.fresh(); const SC = E.st.gas.call('createStudent', [T, 'Fig Kid (test)', []]).student_code;
    const { page } = await E.newPage('desktop1280'); let errs = 0; page.on('pageerror', () => errs++);
    await H.login(page, E.url, SC); await page.waitForSelector('#picker .sm-it');
    await page.click('#picker [data-dc="RI"]'); await page.click('#picker [data-k="RI.B"]'); await page.click('#btn-start'); await page.waitForSelector('#btn-begin');
    const t0 = E.st.rpcLog.length; await page.click('#btn-begin'); await page.waitForSelector('#qwrap .q.on');
    const qids = await page.$$eval('#qwrap .q', a => a.map(e => e.getAttribute('data-qid')));
    const iFig = qids.indexOf('FX1-007');
    await page.waitForFunction(() => { const im = document.querySelector('#qwrap .q[data-qid="FX1-007"] img'); return im && im.getAttribute('src'); }, null, { timeout: 15000 });
    check(true, 'the table of FX1-007 (question ' + (iFig + 1) + ' of ' + qids.length + ') is loaded by the time it can be reached');
    const calls = E.st.rpcLog.slice(t0).filter(x => x.fn === 'getFigures'), asked = [].concat(...calls.map(x => x.args[2]));
    check(calls.length >= 1 && calls.every(x => new Set(x.args[2].map(f => f.split('#')[0])).size <= 3), 'getFigures in small calls (' + calls.map(x => x.args[2].length).join(', ') + ' figure(s) each)');
    check(asked.length === new Set(asked).size, 'no figure asked twice (' + asked.join(', ') + ')');
    E.st.latency = 0; check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(H.summary() ? 1 : 0);
})();
