// SVL #43 part D: (SML #129 §2) the time of a question = all on-screen visits minus the away time INSIDE them (time_rule 2; old
// rows not rewritten; time_answer_sec kept); (SML #130 §3) in Practice with teacher a RIGHT first try slower than 2 × the
// question's time-norm target (Verbal norms in Time_Norms; no norm → 240 s) → SLOW_HELP, counted nowhere, "Right (slow — not
// counted)", comes back later; normal practice unchanged. (Adapted from SML fix129_test / pwt130_test.)
const { makeGas } = require('./server');
const H = require('./h'); const { check } = H;
const T = 'TEACH-FX-9';
const ev = (t, qid, type, value) => ({ part: 'P', t_ms: t * 1000, qid, type, value: value === undefined ? null : value });
const kq = (G, qid) => { const qq = G.ctx.libQuestions_([qid])[0]; return { key: String(G.ctx.keyList_(qq)[0]), mcq: (qq.type || 'mcq') === 'mcq', type: qq.type || 'mcq' }; };

console.log('[server: time rule — away only inside the visits]');
{
  const G = makeGas(), Q = {}; G.table('Questions').forEach(r => { Q[r.qid] = r; });
  const sp = G.call('startPractice', ['FX-T01', 'RX.B', 5]), t = G.call('getSet', ['FX-T01', sp.set_id, {}]);
  const [q1, q2] = t.questions.map(q => q.qid), key = id => String(Q[id].key).replace(/^'/, '');
  // Rosie's pattern: Q1 answered at 22 s, then 80 s more (checking + writing an Ask), hidden 20 s inside the visit;
  // Q2: the page was closed 10 min (pagehide → the visit closes) and the away of that time comes back on return: NOT subtracted twice
  const events = [ev(0, null, 'part_start', 'P'), ev(0, q1, 'q_enter', 1), ev(22, q1, 'select', key(q1)), ev(70, q1, 'away', 20000), ev(102, q1, 'q_leave'),
    ev(102, q2, 'q_enter', 2), ev(130, q2, 'select', key(q2)), ev(140, q2, 'q_leave', 'pagehide'), ev(740, null, 'resume', 'test'), ev(740, q2, 'away', 600000), ev(740, q2, 'q_enter', 2), ev(760, q2, 'q_leave')];
  const ans = { [q1]: key(q1), [q2]: key(q2) };
  G.call('submit', ['FX-T01', sp.set_id, { state: { v: 1, current_part: 'P', phase: 'review', part_starts: { P: Date.now() - 900000 }, ended: {}, parts: { P: { cur: 1, ans, elim: {}, mark: {}, hl: {} } } }, events, ev_from: 0, copy: t.copy }]);
  const R = {}; G.table('Responses').forEach(r => { R[r.qid] = r; });
  check(+R[q1].time_try1_sec === 82 && +R[q1].time_answer_sec === 22 && +R[q1].time_total_sec === 102, 'Q answered at 22 s, then checking 80 s, hidden 20 s: time 102 − 20 = 82 s (was 22 s before #129)');
  check(+R[q2].time_try1_sec === 58 && +R[q2].time_total_sec === 58, 'closed page 10 min: not counted, and its away not subtracted again (38 + 20 = 58 s)');
  check(+R[q1].time_rule === 2 && +R[q2].time_rule === 2, 'rows carry time_rule 2');
  const tr = G.call('teacherResult', [T, sp.set_id]);
  check(tr.pace.time_min === Math.round((82 + 58 + G.table('Responses').filter(r => r.set_id === sp.set_id && r.qid !== q1 && r.qid !== q2).reduce((a, r) => a + Number(r.time_try1_sec), 0)) / 6) / 10, 'set time = Σ question times (away not taken off twice)');
  const old = G.ctx.setTimeOf_([{ time_try1_sec: 100, away_sec: 30 }, { time_try1_sec: 100, away_sec: 30, time_rule: 2 }]);
  check(old.min === Math.round(170 / 6) / 10, 'old rows (no time_rule): away still taken off; rule-2 rows: not again');
}

console.log('[server: slow-right does not count]');
{
  const G = makeGas(), C = G.ctx;
  G.fresh(); const SC = G.call('createStudent', [T, 'Slow Kid (test)', []]).student_code;
  G.fresh(); const sid = G.call('pwtStart', [T, SC, ['*'], 'M']).session_id;
  const norm = qid => { const tg = C.tagsOf_([qid])[qid] || {}, q = C.libQuestions_([qid])[0]; return C.timeNormFor_(q.type, tg.difficulty, tg.skill).target; };
  const answer = (secs, ok) => {
    G.fresh(); const o = G.call('pwtOpen', [SC, sid]); const q = o.questions[0].qid, k = kq(G, q);
    const wrong = k.mcq ? ['A', 'B', 'C', 'D'].find(l => l !== k.key) : '99999';
    const s2 = secs === 'slow' ? 2 * norm(q) + 5 : secs === 'edge' ? 2 * norm(q) - 5 : secs;
    G.fresh(); const r = G.call('pwtCheck', [SC, sid, q, ok ? k.key : wrong, s2, 1]);
    if (!ok) { G.fresh(); G.call('pwtCheck', [SC, sid, q, k.key, 10, 2]); }
    G.fresh(); G.call('pwtNext', [SC, sid, q]);
    return { q, r, s2 };
  };
  const a1 = answer('slow', true), a2 = answer('edge', true), a3 = answer('slow', false), a4 = answer(30, true);
  const R = q => G.table('Responses').find(r => r.set_id === sid && r.qid === q);
  check(/SLOW_HELP/.test(R(a1.q).flags) && a1.r.correct === true, 'right on the first try in ' + a1.s2 + ' s (> 2 × norm ' + norm(a1.q) + ' s) → marked SLOW_HELP (the student still sees "right")');
  check(!/SLOW_HELP/.test(R(a2.q).flags) && !/SLOW_HELP/.test(R(a3.q).flags) && !/SLOW_HELP/.test(R(a4.q).flags), 'within 2 × norm: counted; a slow WRONG first try stays wrong');
  const ft = C.firstTries_(SC.toUpperCase());
  check(!ft.some(t => t.qid === a1.q) && ft.some(t => t.qid === a2.q) && ft.find(t => t.qid === a3.q).right === false, 'skill bars / mastery (first tries): the slow right is not there; the others are');
  const ms = G.call('mySkills', [SC]);
  check(ms.ok !== false && !JSON.stringify(ms).includes(a1.q), 'My skills: nothing from the slow right');
  G.fresh(); G.call('pwtEnd', [T, sid]);
  G.fresh(); const res = G.call('teacherResult', [T, sid]);
  const P = res.pwt, row = P.questions.find(x => x.qid === a1.q);
  check(P.n === 3 && P.right === 2 && P.wrong === 1 && P.slow === 1 && row.status === 'slow', 'session summary: 2 right · 1 wrong of 3 counted; the slow right listed as "slow" (' + JSON.stringify({ n: P.n, right: P.right, wrong: P.wrong, slow: P.slow }) + ')');
  check(res.first_try.n === 3 && res.first_try.right === 2, 'the session result counts 3 (the slow right in neither)');
  // SVL #47 (SML #131) the label is the TEACHER's: the student's own summary shows a plain "Right" (and counts it), no explanatory line
  G.fresh(); const stu = G.call('getResult', [SC, sid]), SP = stu.pwt, srow = SP.questions.find(x => x.qid === a1.q);
  check(srow.status === 'right' && !SP.slow && SP.n === 4 && SP.right === 3 && SP.wrong === 1 && !/slow/i.test(JSON.stringify(SP.questions.map(x => x.status))),
    '#47 student summary: a plain "Right" for it (4 questions, 3 right, 1 wrong), no "slow" anywhere');
  check(R(a1.q).flags.includes('SLOW_HELP'), '#47 the data keeps SLOW_HELP (counts nothing for skill bars / levels)');
  // normal practice unchanged: a slow right counts as right (SLOW_RIGHT)
  const sp = G.call('startPractice', ['FX-T01', 'RX.B', 5]); G.fresh();
  const t = G.call('getSet', ['FX-T01', sp.set_id, {}]); const q0 = t.questions[0].qid, ans = { [q0]: kq(G, q0).key };
  const ev = [{ part: 'P', t_ms: 0, qid: null, type: 'part_start', value: 'P' }, { part: 'P', t_ms: 1000, qid: q0, type: 'q_enter', value: 1 }, { part: 'P', t_ms: 500000, qid: q0, type: 'select', value: ans[q0] }, { part: 'P', t_ms: 501000, qid: q0, type: 'q_leave', value: null }];
  G.fresh(); G.call('submit', ['FX-T01', sp.set_id, { state: { v: 1, current_part: 'P', phase: 'review', part_starts: { P: Date.now() - 600000 }, ended: {}, parts: { P: { cur: 0, ans, elim: {}, mark: {}, hl: {} } } }, events: ev, ev_from: 0, copy: t.copy }]);
  const pr = G.table('Responses').find(r => r.set_id === sp.set_id && r.qid === q0);
  check(+pr.try1_correct === 1 && !/SLOW_HELP/.test(pr.flags) && C.firstTries_('FX-T01').some(x => x.qid === q0 && x.right), 'normal practice: a 500 s right still counts as right (unchanged)');
}


console.log('[page: the session summary says "Right (slow — not counted)"]');
(async () => {
  const E = await H.setup(); const G = E.st.gas, C = G.ctx;
  try {
    G.fresh(); const SC = G.call('createStudent', [T, 'Slow Page Kid (test)', []]).student_code;
    G.fresh(); const sid = G.call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G.fresh(); const q = G.call('pwtOpen', [SC, sid]).questions[0].qid;
    G.fresh(); G.call('pwtCheck', [SC, sid, q, kq(G, q).key, 900, 1]);
    G.fresh(); G.call('pwtEnd', [T, sid]);
    const { page } = await E.newPage('ipad');
    await H.login(page, E.url, T); await page.waitForSelector('#t-students');
    await page.evaluate(id => SMLX.call('teacherResult', SMLX.A.code, id).then(SMLX.renderResult), sid); await page.waitForSelector('#scr-result.on');
    const tx = await page.$eval('#scr-result', e => e.innerText);
    check(/Right \(slow — not counted\)/.test(tx) && /not counted as right or wrong/.test(tx), 'summary: "Right (slow — not counted)" + the line explaining it');
    await H.shot(page, 'time43_slow_summary');
    const { page: sp } = await E.newPage('ipad');
    await H.login(sp, E.url, SC); await sp.waitForSelector('#scr-home');
    await sp.evaluate(id => SMLX.call('getResult', SMLX.A.code, id).then(SMLX.renderResult), sid); await sp.waitForSelector('#scr-result.on #pwt-qs');
    const sv = await sp.evaluate(() => ({ st: [...document.querySelectorAll('#pwt-qs tbody tr td')].map(x => x.textContent).join('|'), line: !!document.querySelector('#pwt-slowline'), r: document.querySelector('#score-first .v').textContent, body: document.querySelector('#scr-result').innerText }));
    check(/✓ Right/.test(sv.st) && !sv.line && sv.r === '1/1' && !/not counted|Right \(slow/i.test(sv.body), '#47 the student\'s own summary: a plain "✓ Right" (Right ' + sv.r + '), no "not counted" label or line');
    await H.shot(sp, 'time43_slow_summary_student');
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
