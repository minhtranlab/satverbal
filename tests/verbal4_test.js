// SVL #4 (v0.2, made-up fixtures): College Board explanations are TEACHER ONLY (a separate private file per batch, read by
// teacher functions only); a skill with no live question is hidden from students (picker + My skills) until its batch is live;
// the v0.2 defaults (Verbal mistake types, 71 s norms) replace the v0.1 ones once; every student payload = the whitelist only.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, shot } = H;
const T = 'TEACH-FX-9';
const ALLOWED_Q = ['qid', 'part', 'display_no', 'type', 'stem_html', 'passage_html', 'figures', 'choices'];

console.log('[teacher-only explanations]');
{
  const G = makeGas(), C = G.ctx;
  const sp = G.call('startPractice', ['FX-T01', 'RX.B', 5]), set = G.call('getSet', ['FX-T01', sp.set_id, {}]);
  const qs = set.questions;
  check(qs.every(q => Object.keys(q).every(k => ALLOWED_Q.includes(k))), 'getSet: every question carries only ' + ALLOWED_Q.join(', '));
  check(qs.every(q => q.choices.every(c => Object.keys(c).join() === 'label,html')), 'choices: label + html only');
  const S = JSON.stringify(set);
  check(!/rationale|Made-up explanation|"key"|key_source|"tags"|"source"|"code"|subskill|transcription/i.test(S), 'getSet JSON: no key / tags / source / code / explanation');
  const ans = {}; qs.forEach(q => { ans[q.qid] = 'A'; });
  const state = { v: 1, session_id: sp.set_id, current_part: 'P', phase: 'review', part_starts: { P: Date.now() - 600000 }, ended: {}, parts: { P: { cur: 0, ans, elim: {}, mark: {}, ask: {}, hl: {} } } };
  G.fresh(); const sub = G.call('submit', ['FX-T01', sp.set_id, { state, events: [], ev_from: 0, copy: set.copy }]); G.fresh();
  check(!/rationale|Made-up explanation/i.test(JSON.stringify(sub)), 'submit → result payload: no explanation');
  const rv = G.call('getReview', ['FX-T01', sp.set_id]), fx = G.call('getFix', ['FX-T01', sp.set_id]);
  check(!/rationale|Made-up explanation/i.test(JSON.stringify(rv) + JSON.stringify(fx)), 'review + Fix payloads: no explanation');
  check(!/rationale|Made-up explanation/i.test(JSON.stringify(G.call('homeData', ['FX-T01'])) + JSON.stringify(G.call('mySkills', ['FX-T01']))), 'home + My skills: no explanation');
  const k = G.call('teacherKey', [T, 'FX1-001']);
  check(/Made-up explanation FX1-001/.test(k.rationale_html), 'teacher "Show answer": the CB explanation (from rationales/FX1.json)');
  const go = G.call('goOverData', [T, ['FX1-001', 'FX1-002']]);
  check(/Made-up explanation FX1-002/.test(go.keys['FX1-002'].rationale_html) && !go.questions.some(q => /rationale|Made-up explanation/.test(JSON.stringify(q))), 'teacher go-over: explanation in keys only, never inside a question');
  let threw = false; try { G.call('teacherKey', ['FX-T01', 'FX1-001']); } catch (e) { threw = true; }
  check(threw, 'a student code cannot call teacherKey');
  check(C.libQuestions_(['FX1-001'])[0].rationale_html === undefined, 'a question object never holds the explanation (separate file)');
}

console.log('[skills with no live question are hidden from students]');
{
  const G = makeGas(), C = G.ctx;                                    // default: only FX1 live (RX.B + RI.B)
  const hd = G.call('homeData', ['FX-T01']);
  const doms = hd.domains.map(d => d.domain), sks = [].concat(...hd.domains.map(d => d.skills.map(k => k.skill)));
  check(doms.join() === 'RI,RX' && sks.join() === 'RI.B,RX.B', 'picker: only areas / skills with live questions (' + doms.join(' ') + ' · ' + sks.join(' ') + ')');
  const ms = G.call('mySkills', ['FX-T01']);
  check(ms.skills.map(s => s.k).join() === 'RI.B,RX.B' && ms.domains.map(d => d.d).join() === 'RI,RX', 'My skills (student): the same 2 skills');
  ['FX3', 'FX4'].forEach(b => { const r = C.readTable_('Batches').rows.find(x => x.batch === b); C.updateRow_('Batches', r._row, { live: 'Yes' }); }); G.fresh();
  const hd2 = G.call('homeData', ['FX-T01']);
  check(hd2.domains.length === 4 && [].concat(...hd2.domains.map(d => d.skills)).length === 10, 'batches live → all 4 areas, 10 skills');
}

console.log('[v0.2 defaults replace the v0.1 ones once]');
{
  const G = makeGas(), C = G.ctx;
  const st = C.readTable_('Settings').rows.find(r => r.key === 'mistake_types');
  C.updateRow_('Settings', st._row, { value: C.SVL_V01_MISTAKES_ });
  const sh = C.ss_().getSheetByName('Time_Norms'); sh.getRange(2, 1, sh.getLastRow() - 1, 7).clearContent();
  const v01 = []; ['RI.A', 'RI.B', 'RI.C', 'RC.A', 'RC.B', 'RC.C', 'RX.A', 'RX.B', 'RG.A', 'RG.B'].forEach(k => ['E', 'M', 'H'].forEach(d => v01.push(['RW', k, d, 'mcq', 50, 25, 75])));
  ['E', 'M', 'H'].forEach(d => v01.push(['RW', '*', d, 'mcq', 60, 30, 90]));
  sh.getRange(2, 1, v01.length, 7).setValues(v01); G.fresh();
  const msg = C.svlV02Defaults_(); G.fresh();
  const mt = C.readTable_('Settings').rows.find(r => r.key === 'mistake_types').value, tn = C.readTable_('Time_Norms').rows;
  check(/Unknown Word; Fell For A Trap; Careless \/ Rushed/.test(mt) && mt.split(/\s*;\s*/).length === 8, 'mistake_types: the Verbal list (8, Minh\'s order) — ' + msg);
  check(tn.length === 3 && tn.every(r => r.skill === '*' && Number(r.target_sec) === 71), 'Time_Norms v0.1 (33 rows) → 3 rows of 71 s');
  C.updateRow_('Settings', C.readTable_('Settings').rows.find(r => r.key === 'mistake_types')._row, { value: 'Minh A; Minh B' }); G.fresh();
  C.svlV02Defaults_(); G.fresh();
  check(C.readTable_('Settings').rows.find(r => r.key === 'mistake_types').value === 'Minh A; Minh B', 'an edited list is kept (only the v0.1 text is replaced)');
}

(async () => {
  const E = await H.setup();
  try {
    console.log('[browser: student payloads + teacher explanation]');
    const { page } = await E.newPage('desktop1280');
    await H.login(page, E.url, 'FX-T01'); await page.waitForSelector('#picker .sm-it');
    const areas = await page.$$eval('#picker .sm-c1 .sm-it', a => a.map(e => e.getAttribute('data-dc')));
    check(areas.join() === 'RI,RX', 'student picker: only the areas with live questions (' + areas.join(' ') + ')');
    await page.click('#picker [data-dc="RX"]'); await page.click('#picker [data-k="RX.B"]'); await page.click('#btn-start'); await page.waitForSelector('#btn-begin'); await page.click('#btn-begin');
    await page.waitForSelector('#qwrap .q.on');
    const leak = E.st.rpcLog.filter(x => !/^(teacher|goOver|pwtLive|questionPanel)/.test(x.fn)).filter(x => /rationale|Made-up explanation/i.test(JSON.stringify(x.res || '')));
    check(leak.length === 0, 'every student RPC answer: no explanation (' + E.st.rpcLog.length + ' calls)');
    const { page: tp } = await E.newPage('desktop1280');
    await H.login(tp, E.url, T); await tp.waitForSelector('#t-students');
    await tp.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-001']), { sid: 'go', notesKey: 'x', backLabel: 'Back' }));
    await tp.waitForSelector('#scr-test.going #go-show'); await tp.click('#go-show'); await sleep(400);
    const hasRat = await tp.$('#go-rat');
    check(!!hasRat, 'teacher go-over: "CB explanation" button after Show answer');
    if (hasRat) { await tp.click('#go-rat'); await sleep(300); check(/Made-up explanation FX1-001/.test(await tp.evaluate(() => document.body.innerText)), 'the explanation opens on the teacher screen'); }
    await shot(tp, 'svl4_teacher_explanation');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(H.summary() ? 1 : 0);
})();
