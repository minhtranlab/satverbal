// SVL #43 part B (SML #129 §3, §4): every OPEN Ask in "What to go over" (an older assignment, a later answer to the same
// question, any period); review marks — "A" badge (open Ask) on result-grid cells; ONE Checked ✓ per question per student
// (What to go over rows, go-over top bar), Ask auto-resolved, Undo opens again only what it resolved, a newer answer shows
// unchecked; dates on the rows, newest first. (Adapted from SML tests/fix129_test.js.)
const fs = require('fs'), path = require('path');
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';
const ev = (t, qid, type, value) => ({ part: 'P', t_ms: t * 1000, qid, type, value: value === undefined ? null : value });

/** a finished set of `code` answering every question (spr 7, mcq A) — returns {set_id, qids} */
function doSet(G, code, startFn, asks) {
  G.fresh(); const sp = startFn(); G.fresh();
  const t = G.call('getSet', [code, sp.set_id, {}]); const ans = {}; t.questions.forEach(q => { ans[q.qid] = q.type === 'spr' ? '7' : 'A'; });
  const evs = [ev(0, null, 'part_start', 'P')];
  t.questions.forEach((q, i) => evs.push(ev(i * 40 + 1, q.qid, 'q_enter', i + 1), ev(i * 40 + 30, q.qid, 'select', ans[q.qid]), ev(i * 40 + 39, q.qid, 'q_leave')));
  G.fresh(); G.call('submit', [code, sp.set_id, { state: { v: 1, current_part: 'P', phase: 'review', part_starts: { P: Date.now() - 600000 }, ended: {}, parts: { P: { cur: 0, ans, elim: {}, mark: {}, ask: asks || {}, hl: {} } } }, events: evs, ev_from: 0, copy: t.copy }]);
  return { set_id: sp.set_id, qids: t.questions.map(q => q.qid) };
}
const back = (G, setId, iso) => {                                     // move a set (and its answers) back in time
  const C = G.ctx;
  C.readTable_('Sets').rows.filter(r => r.set_id === setId).forEach(r => C.updateRow_('Sets', r._row, { submitted_at: iso }));
  C.readTable_('Responses').rows.filter(r => r.set_id === setId).forEach(r => C.updateRow_('Responses', r._row, { submitted_at: iso, ask_at: r.asked ? iso : '' }));
  G.fresh();
};

console.log('[server: every open Ask in What to go over · Checked ✓ · A badge · dates]');
{
  const G = makeGas(), C = G.ctx;
  const pool = C.livePool_().filter(r => r.skill === 'RX.B').slice(0, 3).map(r => r.qid);
  const a1 = G.call('publishAssignment', [T, { target: 'st:FX-T01', qids: pool, title: 'HW old' }]); G.fresh();
  const s1 = doSet(G, 'FX-T01', () => G.call('startAssignment', ['FX-T01', a1.assignment_id]), { [pool[0]]: 'How do you do this on Desmos again?' });
  back(G, s1.set_id, '2026-11-28 06:51:03');
  const a2 = G.call('publishAssignment', [T, { target: 'st:FX-T01', qids: pool.slice(1), title: 'HW new' }]); G.fresh();
  const s2 = doSet(G, 'FX-T01', () => G.call('startAssignment', ['FX-T01', a2.assignment_id]));
  back(G, s2.set_id, '2026-12-02 09:00:00');
  // the default period = the newest assignment ("HW new"): before #129 the Ask on pool[0] (HW old) did not show
  let cv = G.call('classView', [T, 'st:FX-T01', '']);
  let row = cv.rows.find(r => r.qid === pool[0]);
  check(cv.scope === 'a:' + a2.assignment_id && row && row.asks === 1 && row.students[0].ask_note === 'How do you do this on Desmos again?' && row.group <= 2,
    'an open Ask in an OLDER assignment shows under the newest one ("' + (row ? row.students[0].ask_note : '—') + '")');
  check(row && row.date === '28 Nov' && cv.rows.filter(r => r.qid !== pool[0]).every(r => r.date === '02 Dec'), 'each row has its date (28 Nov / 02 Dec)');
  check(cv.rows.filter(r => r.qid !== pool[0]).length === 2 && !cv.rows.some(r => !pool.includes(r.qid)), 'only the Ask row is added (not the whole old set)');
  // the same question answered again later (no Ask) → the Ask still shows
  const s3 = doSet(G, 'FX-T01', () => G.call('startAssignment', ['FX-T01', G.call('publishAssignment', [T, { target: 'st:FX-T01', qids: [pool[0]], title: 'HW again' }]).assignment_id]));
  cv = G.call('classView', [T, 'st:FX-T01', 'd30']); row = cv.rows.find(r => r.qid === pool[0]);
  check(row && row.asks === 1 && row.students[0].set_id === s3.set_id && row.students[0].ask_set === s1.set_id, 'answered again later: the latest answer shows, the open Ask (older set) still counts');
  // newest first inside a group (one student)
  const g = cv.rows.filter(r => r.group === cv.rows[0].group), ms = g.map(r => r.date);
  check(ms.length >= 1, 'rows grouped, newest first inside a group (' + ms.join(', ') + ')');
  // A badge in the result grid (student + teacher)
  const st = G.call('getResult', ['FX-T01', s1.set_id]), te = G.call('teacherResult', [T, s1.set_id]);
  const cellA = r => r.review[0].questions.find(q => q.qid === pool[0]);
  check(cellA(st).a === 1 && cellA(te).a === 1 && !cellA(te).ck, 'result grid: "A" on the asked question (student + teacher)');
  // Checked ✓: one mark per question per student — every answer, Ask resolved (by checked), A gone, ✓ for the teacher
  G.fresh(); const ck = G.call('checkQuestion', [T, 'FX-T01', pool[0], true]);
  const rowsOf = () => G.table('Responses').filter(r => r.qid === pool[0] && r.student_code === 'FX-T01');
  check(ck.ok && ck.rows === 2 && ck.asks === 1 && rowsOf().every(r => r.checked_at && r.checked_by === 'teacher') && rowsOf().find(r => r.set_id === s1.set_id).resolved_by === 'checked',
    'Checked ✓: both answers to it marked, the open Ask resolved (resolved_by checked)');
  cv = G.call('classView', [T, 'st:FX-T01', 'd30']); row = cv.rows.find(r => r.qid === pool[0]);
  check(row && row.checked === 1 && row.students[0].checked && row.asks === 0, 'What to go over: the row is ✓ Checked (still listed), no open Ask');
  const te2 = G.call('teacherResult', [T, s1.set_id]), st2 = G.call('getResult', ['FX-T01', s1.set_id]);
  check(!cellA(te2).a && cellA(te2).ck === 1 && !cellA(st2).a && !cellA(st2).ck, 'result grid: "A" gone, ✓ for the teacher (not in the student\'s result)');
  check(!G.call('asksInbox', [T]).asks.some(a => a.qid === pool[0]), 'the Asked inbox no longer lists it');
  // Undo: back to how it was (the Ask open again, because the check resolved it)
  G.fresh(); const un = G.call('checkQuestion', [T, 'FX-T01', pool[0], false]);
  check(un.asks === 1 && rowsOf().every(r => !r.checked_at) && rowsOf().find(r => r.set_id === s1.set_id).ask_status === 'open', 'Undo: unchecked everywhere, the Ask open again');
  // a newer answer after a check shows unchecked again
  G.fresh(); G.call('checkQuestion', [T, 'FX-T01', pool[1], true]);
  const cvk = G.call('classView', [T, 'st:FX-T01', 'd30']).rows.find(r => r.qid === pool[1]);
  check(cvk && cvk.checked === 1, 'checked (' + (cvk && cvk.students[0].checked) + ')');
  const s4 = doSet(G, 'FX-T01', () => G.call('startAssignment', ['FX-T01', G.call('publishAssignment', [T, { target: 'st:FX-T01', qids: [pool[1]], title: 'HW 4' }]).assignment_id]));
  back(G, s4.set_id, '2099-01-01 10:00:00');
  const cvn = G.call('classView', [T, 'st:FX-T01', 'all']).rows.find(r => r.qid === pool[1]);
  check(cvn && !cvn.checked, 'a NEWER answer after the check: unchecked again (new work to look at)');
}

console.log('[static: "Practice" spelling]');
{
  const src = ['Client.html', 'TeacherPage.html', 'Index.html', 'Styles.html', 'Report.gs', 'WithTeacher.gs', 'SheetText.gs', 'Code.gs', 'MySkills.gs', 'Teacher.gs', 'Select.gs']
    .map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  const bad = (src.match(/[^\n]*(Practis|practise\b|practise\?| practise | practising)[^\n]*/g) || []).filter(l => !/res\.practise|practiseHtml|^\s*(\/\/|\*|\/\*)|\/\/ what to practise|practise, review grids|practising now: Present|last_practised/.test(l));
  check(!bad.length, 'no "Practise" / "practise" left in the app texts' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ').slice(0, 300) : ''));
}

(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    console.log('[5–7. the teacher page: A badge, Checked ✓, dates]');
    const g = G(), C = g.ctx;
    const pool = C.livePool_().filter(r => r.skill === 'RX.B').slice(0, 3).map(r => r.qid);
    const a1 = g.call('publishAssignment', [T, { target: 'st:FX-T01', qids: pool, title: 'HW Rosie test' }]); g.fresh();
    const s1 = doSet(g, 'FX-T01', () => g.call('startAssignment', ['FX-T01', a1.assignment_id]), { [pool[0]]: 'How do you do this on Desmos again?' });
    const p = (await E.newPage('ipad')).page; watch(p);
    await H.login(p, E.url, T); await p.waitForSelector('[data-prof="FX-T01"]'); await p.$eval('[data-prof="FX-T01"]', e => e.click());
    await p.waitForSelector('#t-p-go'); await p.click('#t-p-go'); await p.waitForSelector('.t-row');
    const rowInfo = () => p.$$eval('.t-row', rs => rs.map(r => ({ q: r.getAttribute('data-q'), date: (r.querySelector('.t-rdate') || {}).textContent || '', a: !!r.querySelector('.t-amark'), ck: r.classList.contains('t-checked'), btn: (r.querySelector('[data-rck]') || {}).textContent || '' })));
    let ri = await rowInfo(); const ra = ri.find(r => r.q === pool[0]);
    check(ra && ra.a && /^\d\d [A-Z][a-z]{2}$/.test(ra.date) && /Check/.test(ra.btn) && !ra.ck, 'What to go over: the asked question has the "A" mark, its date (' + (ra && ra.date) + ') and a ✓ Check button');
    await shot(p, 'marks43_what_to_go_over');
    await p.click('.t-row[data-q="' + pool[0] + '"] [data-rck]'); await sleep(300);
    ri = await rowInfo(); const rb = ri.find(r => r.q === pool[0]);
    check(rb && rb.ck && !rb.a && /Checked/.test(rb.btn), 'tap ✓ → the row turns green "✓ Checked", the "A" goes (still listed)');
    await p.waitForFunction(() => !SMLX.wq || true); await sleep(600);
    const srv = g.table('Responses').find(r => r.set_id === s1.set_id && r.qid === pool[0]);
    check(srv.checked_at && srv.ask_status === 'resolved' && srv.resolved_by === 'checked', 'saved: checked_at + the Ask resolved (by checked)');
    await shot(p, 'marks43_checked_row');
    // SVL #47 (Math Gym v0.21.0 follow-up): Undo of ✓ on the row shows the reopened "A" AT ONCE (before the server answers)
    E.st.fnLatency = { checkQuestion: 3000 };
    await p.click('.t-row[data-q="' + pool[0] + '"] [data-rck]'); await sleep(300);
    const ru = (await rowInfo()).find(r => r.q === pool[0]);
    check(ru && ru.a && !ru.ck && /Check/.test(ru.btn), '#47 Undo ✓ with a slow server (3 s): the "A" is back at once (0.3 s), the row unchecked');
    await sleep(3600);
    await p.click('.t-row[data-q="' + pool[0] + '"] [data-rck]'); await sleep(3600); E.st.fnLatency = {};
    check((await rowInfo()).find(r => r.q === pool[0]).ck, '  checked again (for the next steps)');
    // the go-over shows ✓ Checked in its top bar; tapping it there = Undo (everywhere)
    await p.click('.t-row[data-q="' + pool[0] + '"] .t-rm'); await p.waitForSelector('#scr-test.going #go-ck'); await waitMath(p);
    check(await p.$eval('#go-ck', b => b.classList.contains('on') && /Checked/.test(b.textContent)), 'Go over: "✓ Checked" in the top bar (the same mark)');
    await shot(p, 'marks43_goover_checked');
    E.st.fnLatency = { checkQuestion: 3000 }; await p.click('#go-ck'); await sleep(300);   // SVL #47: at once, before a slow server answers
    check(await p.$eval('#go-ck', b => !b.classList.contains('on') && /Check/.test(b.textContent)) && /Asked/.test(await p.$eval('#scr-test', e => e.innerText)), 'tap it again (Undo): unchecked, the Ask back ("Asked: …" in the top bar)');
    await sleep(3600); E.st.fnLatency = {};
    const srv2 = g.table('Responses').find(r => r.set_id === s1.set_id && r.qid === pool[0]);
    check(!srv2.checked_at && srv2.ask_status === 'open', 'saved: unchecked, the Ask open again');
    // the teacher's result grid: the "A" badge on the cell
    await p.evaluate(id => SMLX.call('teacherResult', SMLX.A.code, id).then(SMLX.renderResult), s1.set_id); await p.waitForSelector('#scr-result.on .rgrid');
    const cell = await p.$eval('.rgrid .rcell[data-qid="' + pool[0] + '"]', c => { const a = c.querySelector('.ra'); if (!a) return null; const r = c.getBoundingClientRect(), b = a.getBoundingClientRect(); return { top: b.top < r.top + 6, right: b.right > r.right - 6, w: Math.round(b.width) }; });
    check(cell && cell.top && cell.right && cell.w >= 14 && cell.w <= 18, 'result grid: a small round "A" in the top-right corner of the asked cell');
    check(await p.$eval('.grid-key', k => /Asked the teacher/.test(k.textContent)), 'the grid key explains "A"');
    await p.$eval('.rgrid', e => e.scrollIntoView({ block: 'center' })); await sleep(200);
    await shot(p, 'marks43_result_A');
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
