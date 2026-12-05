// SVL #55 real-test module (server, made-up pool FX6): the builder follows 🧭 #54's blueprint (27 slots in College Board
// order, target / allowed level per slot, domain quotas 7 / 7 / 7 / 6, inside a band easy → hard, sub-skill caps, Command of
// Evidence textual + quantitative, Boundaries 3 + Form, Structure, and Sense 4 never 3 in a row), only never-seen items and
// twin groups, no CB practice-test item / book-only / doubt flag; short slots → logged substitutions inside the domain;
// the score (CB RW table test vectors, ranges, route caps); the full test Module 1 → easier / harder Module 2 at 15 / 16
// right; result / review / teacher views. Adapted from SML tests/module101_test.js + module104_test.js.
const { makeGas } = require('./server');
const H = require('./h'); const { check } = H;
const G = makeGas(), C = G.ctx, T = 'TEACH-FX-9';
const fx6 = C.readTable_('Batches').rows.find(x => x.batch === 'FX6'); C.updateRow_('Batches', fx6._row, { live: 'Yes' }); C._batchLive = null; G.fresh();
const st0 = C.readTable_('Settings').rows; const setS = (k, v) => { const r = C.readTable_('Settings').rows.find(x => x.key === k); C.updateRow_('Settings', r._row, { value: v }); G.fresh(); };
setS('mod_book_ok', 'SV2, FX6');                                    // the made-up pool counts as real-test items here
const Q = {}; G.table('Questions').forEach(r => { Q[r.qid] = r; });
const cl = v => String(v || '').replace(/^'/, '');
const key = id => cl(Q[id].key), wrong = id => ['A', 'B', 'C', 'D'].find(l => l !== key(id));
const skill = id => cl(Q[id].skill), sub = id => cl(Q[id].subskill), lv = id => cl(Q[id].difficulty), dom = id => skill(id).split('.')[0];
const QUANT = ['RI.B.4', 'RI.B.5', 'RI.B.6'];

console.log('Builder: the #54 blueprint');
const P1 = C.modParams_('M1');
check(P1.slots.length === 27 && P1.minutes === 32 && P1.bands.map(b => b.band).join(' ') === 'RC.A RC.B RC.C RI.A RI.B RI.C RG RX.B RX.A', '27 slots, 32 minutes, bands in College Board order: ' + P1.bands.map(b => b.band + ' ' + (b.to - b.from + 1)).join(' · '));
let allOk = true, levelOk = true, bandOk = true, quotaOk = true, orderOk = true, subOk = true, coeOk = true, rgOk = true, run3 = true, target = true, logs = 0;
const WANT = { M1: [10, 8, 9], M2H: [2, 9, 16], M2E: [16, 9, 2] };
for (const mod of ['M1', 'M2H', 'M2E']) {
  const P = C.modParams_(mod);
  for (let k = 0; k < 6; k++) {
    const b = C.modBuild_('FX-T01', mod, 'seed' + k);
    logs += b.log.length;
    if (b.qids.length !== 27 || new Set(b.qids).size !== 27 || b.qids.some(q => !/^FX6-/.test(q))) allOk = false;
    b.qids.forEach((q, i) => {
      const sl = P.slots[i];
      if (sl.order.indexOf(lv(q)) < 0) levelOk = false;
      if (sl.band === 'RG' ? dom(q) !== 'RG' : skill(q) !== sl.band) bandOk = false;
      if (i && P.slots[i - 1].bi === sl.bi && 'EMH'.indexOf(lv(q)) < 'EMH'.indexOf(lv(b.qids[i - 1]))) orderOk = false;
      if (i >= 2 && sl.band === 'RG' && P.slots[i - 2].band === 'RG' && skill(q) === skill(b.qids[i - 1]) && skill(q) === skill(b.qids[i - 2])) run3 = false;
    });
    const dc = {}; b.qids.forEach(q => { dc[dom(q)] = (dc[dom(q)] || 0) + 1; });
    if (dc.RC !== 7 || dc.RI !== 7 || dc.RG !== 7 || dc.RX !== 6) quotaOk = false;
    const sc = {}; b.qids.forEach(q => { sc[sub(q)] = (sc[sub(q)] || 0) + 1; });
    Object.keys(sc).forEach(s => { if (sc[s] > (s === 'RC.A.2' ? 4 : 2)) subOk = false; });
    const coe = b.qids.filter((q, i) => P.slots[i].band === 'RI.B');
    if (!coe.some(q => QUANT.includes(sub(q))) || !coe.some(q => !QUANT.includes(sub(q)))) coeOk = false;
    const rg = b.qids.filter((q, i) => P.slots[i].band === 'RG');
    if (rg.filter(q => skill(q) === 'RG.A').length !== 3 || rg.filter(q => skill(q) === 'RG.B').length !== 4) rgOk = false;
    const c = ['E', 'M', 'H'].map(d => b.levels.filter(l => l === d).length);
    if (c.join() !== WANT[mod].join()) target = false;
  }
}
check(allOk, '18 modules (M1, M2 harder, M2 easier × 6 seeds): 27 different items each, all from the live made-up pool');
check(bandOk && quotaOk, 'every slot from its skill band (Standard English Conventions = Boundaries + Form, Structure, and Sense); domains 7 / 7 / 7 / 6');
check(levelOk && target && !logs, 'full pool: every item at its target level (M1 E 10 · M 8 · H 9, harder M2 2 / 9 / 16, easier M2 16 / 9 / 2), no substitution');
check(orderOk, 'inside a band: Easy → Medium → Hard');
check(subOk, 'same sub-skill ≤ 2 per module (Precise word ≤ 4)');
check(coeOk, 'Command of Evidence: ≥ 1 textual and ≥ 1 quantitative in every module');
check(rgOk && run3, 'Standard English Conventions: Boundaries 3 + Form, Structure, and Sense 4, never 3 of one skill in a row');
const m1 = C.modBuild_('FX-T01', 'M1', 'x');
check(m1.stats.levels.E === 10 && m1.stats.skills === 10, 'stats saved with the module: levels ' + JSON.stringify(m1.stats.levels) + ', ' + m1.stats.skills + ' skills, pool ' + m1.stats.pool);

console.log('Pool rule: real-test items only, never seen, no practice-test item / twin, no doubt flag');
C.appendObjects_('Module_Rules', [{ qid: 'CB-made0001', rule: 'practice_test', note: 'made-up' }, { qid: 'XX-001', rule: 'real_old', note: 'made-up' }]); G.fresh(); C._modRules = null;
const ptTw = {};
const E = (r) => C.modEligible_(Object.assign({ qid: 'X-1', batch: 'CB-CAS-E', flags: '', twin_group: '' }, r), ptTw);
check(E({}) === '' && E({ batch: 'PDF-T1' }) === '' && E({ batch: 'SV2', flags: 'book_item' }) === '', 'CB Question Bank, PDF real-test copies and the SV2 book items (Minh 05/12) may be used');
check(E({ batch: 'EL', flags: 'book_item' }) === 'not a real-test item' && E({ batch: 'XX', qid: 'XX-001' }) === '' && E({ batch: 'XX', qid: 'XX-002' }) === 'not a real-test item',
  'old-app items: only those on Module_Rules as real_old (XX-001 yes, XX-002 no); RealHard / Data Reading / Tier 1 book items no');
check(E({ batch: 'PDF-T1', flags: 'key_doubt' }) === 'flag key_doubt' && E({ batch: 'CB-INI-H', flags: 'source_suspect' }) === 'flag source_suspect', 'doubt flags (key_doubt, no_key, source_suspect, not_real_test) never');
check(E({ qid: 'CB-made0001' }) === 'CB practice-test item' && E({ qid: 'CB-made0002' }) === '', 'a CB practice-test item (tab Module_Rules, rule practice_test — real qids stay in the private Sheet) is left out');
ptTw['TW-PT'] = 1; check(E({ twin_group: 'TW-PT' }) === 'twin of a CB practice-test item', 'a twin of a practice-test item is left out too'); delete ptTw['TW-PT'];
const flagged = ['FX6-003', 'FX6-004'];                              // key_doubt + book_item in the made-up pool
setS('mod_book_ok', 'SV2');
check(C.modEligible_(C.questionRows_().find(r => r.qid === 'FX6-005'), {}) === 'not a real-test item', 'FX6 is not a real-test batch unless Settings mod_book_ok names it');
setS('mod_book_ok', 'SV2, FX6');
let fl = 0; for (let k = 0; k < 6; k++) C.modBuild_('FX-T01', ['M1', 'M2E', 'M2H'][k % 3], 'f' + k).qids.forEach(q => { if (q === 'FX6-003') fl++; });
check(!fl, 'the key_doubt item is never picked (6 modules)');
G.fresh();
const pr = G.call('startPractice', ['FX-T01', 'RC.A', 10]); G.fresh();
const prQ = C.readTable_('Sets').rows.find(s => s.set_id === pr.set_id).qids.split(',');
C.appendObjects_('Review', [{ student_code: 'FX-T03', qid: 'FX6-001', status: 'open', added_at: new Date().toISOString() }]); G.fresh();   // FX6-001 seen (in Review)
let seenBad = 0;
for (let k = 0; k < 6; k++) C.modBuild_('FX-T01', ['M1', 'M2H', 'M2E'][k % 3], 'u' + k).qids.forEach(q => { if (prQ.includes(q)) seenBad++; });
check(prQ.some(q => /^FX6-/.test(q)) && !seenBad, 'items of the student\'s own sets (an open Words in Context practice set of ' + prQ.length + ') never used');
let twBad = 0, twUsed = 0; for (let k = 0; k < 6; k++) { const q = C.modBuild_('FX-T03', 'M1', 't' + k).qids; if (q.includes('FX6-002') || q.includes('FX6-001')) twBad++; }
for (let k = 0; k < 6; k++) if (C.modBuild_('FX-T01', 'M1', 't' + k).qids.some(q => q === 'FX6-001' || q === 'FX6-002')) twUsed++;
check(!twBad && twUsed > 0, 'a seen item (FX6-001, in Review) and its twin FX6-002 never used (another student gets one of them in ' + twUsed + ' / 6 modules)');
let pairs = 0; for (let k = 0; k < 8; k++) { const b = C.modBuild_('FX-T02', 'M2E', 'p' + k); if (b.qids.includes('FX6-001') && b.qids.includes('FX6-002')) pairs++; }
check(!pairs, 'never two items of one twin group in a module');

console.log('Short slots → substitutions inside the domain, logged');
const hold = (f) => { const rs = C.readTable_('Questions').rows.filter(r => r.batch === 'FX6' && f(r)); rs.forEach(r => C.updateRow_('Questions', r._row, { status: 'hold' })); G.fresh(); return rs; };
const unhold = (rs) => { rs.forEach(r => C.updateRow_('Questions', r._row, { status: 'live' })); G.fresh(); };
let h1 = hold(r => cl(r.skill) === 'RC.C' && cl(r.difficulty) === 'H');
const s1 = C.modBuild_('FX-T02', 'M1', 'short1'), i7 = 6;
check(lv(s1.qids[i7]) === 'M' && skill(s1.qids[i7]) === 'RC.C' && s1.log.some(l => /slot 7 \(Cross-Text Connections, Hard\): no Hard → Medium/.test(l)), '(1) no Hard Cross-Text: slot 7 takes a Medium one, logged: ' + s1.log[0]);
unhold(h1);
h1 = hold(r => cl(r.skill) === 'RC.C');
const s2 = C.modBuild_('FX-T02', 'M1', 'short2');
check(dom(s2.qids[i7]) === 'RC' && skill(s2.qids[i7]) !== 'RC.C' && s2.log.some(l => /slot 7 .*no Cross-Text Connections item → /.test(l)), '(2) no Cross-Text at all: another Craft and Structure skill, logged: ' + s2.log.filter(l => /slot 7/.test(l))[0]);
unhold(h1);
h1 = hold(r => cl(r.domain) === 'RC' || /^RC/.test(cl(r.skill)));
let err = ''; try { C.modBuild_('FX-T02', 'M1', 'short3'); } catch (e) { err = e.message; }
check(/Not enough new questions for this module \(slot 1\)/.test(err), 'never across domains: no Craft and Structure item left → a clear message (' + err.replace(/^FORM: /, '') + ')');
unhold(h1);

console.log('Score');
check([0, 13, 16, 27, 33, 41, 54, 66].map(x => C.modTable_(x)).join(' ') === '200 280 316.25 407.5 456.25 528.75 663.75 798.12', 'CB RW table (🧭 #54 test vectors): raw 0 → 200 · 13 → 280 · 16 → 316.25 · 27 → 407.5 · 33 → 456.25 · 41 → 528.75 · 54 → 663.75 · 66 → 798.12');
const sc = (levels, nRight, o) => C.modScore_(levels.map((l, i) => ({ lv: l, right: i < nRight })), o);
const easyFirst = b => b.levels.slice().sort((a, c) => 'EMH'.indexOf(a) - 'EMH'.indexOf(c));
const s0 = sc(easyFirst(m1), 0, {}), s27 = sc(easyFirst(m1), 27, {}), s13 = sc(easyFirst(m1), 13, {}), s20 = sc(easyFirst(m1), 20, {});
check(s0.mid <= 230 && s27.mid >= 770 && s13.mid < s20.mid && s20.mid < s27.mid, 'Module 1 alone: 0 right → ' + s0.lo + '–' + s0.hi + ', 13 → ' + s13.lo + '–' + s13.hi + ', 20 → ' + s20.lo + '–' + s20.hi + ', 27 → ' + s27.lo + '–' + s27.hi);
check(s20.hi - s20.lo === 120 && /0$/.test(String(s20.lo)), 'one module: range 120 wide (± mod_range_one 60), in tens');
const m2h = C.modBuild_('FX-T01', 'M2H', 'x'), m2e = C.modBuild_('FX-T01', 'M2E', 'x');
const fullH = C.modScore_(easyFirst(m1).map((l, i) => ({ lv: l, right: i < 18 })).concat(easyFirst(m2h).map((l, i) => ({ lv: l, right: i < 14 }))), { full: true, route: 'M2H' });
const fullE = C.modScore_(easyFirst(m1).map((l, i) => ({ lv: l, right: i < 12 })).concat(easyFirst(m2e).map((l, i) => ({ lv: l, right: i < 22 }))), { full: true, route: 'M2E' });
check(fullH.hi - fullH.lo === 80 && fullE.hi - fullE.lo === 80, 'full test: range 80 wide (± mod_range_full 40): harder route 18 + 14 → ' + fullH.lo + '–' + fullH.hi + ', easier 12 + 22 → ' + fullE.lo + '–' + fullE.hi);
const sameH = sc(easyFirst(m2h), 18, {}), sameE = sc(easyFirst(m2e), 18, { single: 'M2E' });
check(sameH.mid > sameE.mid + 60, 'difficulty adjustment: 18 / 27 on the harder Module 2 (' + sameH.mid + ') > 18 / 27 on the easier one (' + sameE.mid + ')');
const allE = sc(easyFirst(m2e), 27, { single: 'M2E' }), lowH = C.modScore_(easyFirst(m1).map((l, i) => ({ lv: l, right: i < 16 })).concat(easyFirst(m2h).map(l => ({ lv: l, right: false }))), { full: true, route: 'M2H' });
check(allE.mid <= 530 && lowH.mid >= 460, 'route caps: easier Module 2 all right → middle ≤ 530 (' + allE.mid + '); harder route with Module 2 all wrong → middle ≥ 460 (' + lowH.mid + ')');

console.log('Full test: Module 1 → Module 2 by the Module 1 result (≥ 16 of 27 → harder)');
const pub = G.call('publishAssignment', [T, { target: 'st:FX-T01', kind: 'module', form: 'FULL', title: 'Real-test module' }]); G.fresh();
const pubE = G.call('publishAssignment', [T, { target: 'st:FX-T03', kind: 'module', form: 'FULL', title: 'Real-test module' }]); G.fresh();
const one = G.call('publishAssignment', [T, { target: 'st:FX-T03', kind: 'module', form: 'M2H', title: 'Hard module' }]); G.fresh();
const A0 = G.table('Assignments').find(a => a.assignment_id === pub.assignment_id);
check(pub.module && A0.kind === 'module' && A0.form === 'FULL' && !A0.qids, 'teacher publishes kind module, form FULL (no question list: built per student)');
let e0 = ''; try { G.call('publishAssignment', [T, { target: 'st:FX-T01', kind: 'module', form: 'M3' }]); } catch (e) { e0 = e.message; }
check(/Choose Module 1/.test(e0), 'an unknown module form is refused');
const home = G.call('homeData', ['FX-T01']), card = home.assignments.find(a => a.assignment_id === pub.assignment_id);
check(card && card.module && card.n === 54 && card.per_module === 27 && card.minutes === 32 && card.n_modules === 2, 'student home card: 2 modules, 27 questions each (54), 32 minutes each');
function answer(code, setId, nRight) {
  const t = G.call('getSet', [code, setId, {}]);
  const ans = {}, ev = [{ part: 'P', t_ms: 0, qid: null, type: 'part_start', value: 'P' }]; let tt = 1000;
  t.questions.forEach((q, i) => { ev.push({ part: 'P', t_ms: tt, qid: q.qid, type: 'q_enter', value: i + 1 }); tt += 40000; ans[q.qid] = i < nRight ? key(q.qid) : wrong(q.qid);
    ev.push({ part: 'P', t_ms: tt - 5000, qid: q.qid, type: 'select', value: ans[q.qid] }); ev.push({ part: 'P', t_ms: tt, qid: q.qid, type: 'q_leave', value: null }); });
  G.fresh();
  const res = G.call('submit', [code, setId, { state: { v: 1, current_part: 'P', phase: 'review', part_starts: { P: Date.now() - 1800000 }, ended: {}, parts: { P: { cur: 0, ans, elim: {}, mark: {}, ask: {}, hl: {} } } }, events: ev, ev_from: 0, copy: t.copy }]);
  G.fresh();
  return { t, res, setId };
}
function run(code, aid, nRight) { G.fresh(); const st = G.call('startAssignment', [code, aid, { device: 't' }]); G.fresh(); return answer(code, st.set_id, nRight); }
const a1 = run('FX-T01', pub.assignment_id, 16);
check(a1.t.profile.parts[0].time_limit_sec === 1920 && a1.t.profile.untimed === false && a1.t.questions.length === 27 && a1.t.profile.parts[0].title === 'Module 1' && a1.t.profile.next_module && !a1.t.profile.snap,
  'Module 1: 27 questions, timed 32:00, part "Module 1", Module 2 follows, no Snapshot');
check(/reading and writing skills/.test(a1.t.profile.parts[0].directions_html) && a1.t.profile.parts[0].layout === 'split', 'Reading and Writing directions, passage left / question right');
check(!/"key"|"accepted"|"tags"|rationale|"code"\s*:\s*"R[EMH]\d|"levels"|"route"/.test(JSON.stringify(a1.t)), 'set payload: no key, accepted, tags, short code, levels or route');
check(a1.res.module_next && a1.res.set && a1.res.set.profile.auto_begin === true && a1.res.set.profile.parts[0].title === 'Module 2', 'submit Module 1 → Module 2 opens at once (auto start, "Module 2"), no result yet');
const r1 = C.modRecord_(a1.setId), r2 = C.modRecord_(a1.res.module_next);
check(Number(r1.raw) === 16 && r1.route === 'M2H' && r2.module === 'M2H' && r2.test_id === a1.setId, '16 / 27 ≥ mod_route_raw 16 → harder Module 2 (Modules rows: raw, route, same test_id)');
const both = C.readTable_('Sets').rows.filter(s => s.student_code === 'FX-T01' && s.assignment_id === pub.assignment_id);
const allQ = both.flatMap(s => s.qids.split(','));
check(new Set(allQ).size === 54 && !allQ.some(q => Q[q].twin_group && allQ.filter(x => Q[x].twin_group === Q[q].twin_group).length > 1), 'Module 2 shares no item and no twin group with Module 1');
const again = G.call('submit', ['FX-T01', a1.setId, {}]);
check(again.module_next === a1.res.module_next, 'a repeated Module 1 submit answers with the same Module 2 (idempotent)');
G.fresh();
const card2 = G.call('homeData', ['FX-T01']).assignments.find(a => a.assignment_id === pub.assignment_id);
check(card2 && card2.set_id === a1.res.module_next && card2.on_module === 2, 'home card: Continue → Module 2');
const b1 = answer('FX-T01', a1.res.module_next, 14);
check(b1.res.module && b1.res.score && b1.res.score.hi - b1.res.score.lo === 80 && !b1.res.one_module && b1.res.domains.length === 4 && b1.res.score_label === 'Estimated SAT Reading and Writing score',
  'Module 2 submit → result: "Estimated SAT Reading and Writing score" ' + b1.res.score.lo + '–' + b1.res.score.hi + ' (80 wide), 4 areas');
check(b1.res.domains.map(d => d.name).join(' · ') === 'Craft and Structure · Information and Ideas · Standard English Conventions · Expression of Ideas' &&
  b1.res.domains.reduce((a, d) => a + d.n, 0) === 54 && b1.res.domains.reduce((a, d) => a + d.right, 0) === 30, 'per area: 30 / 54 right over both modules');
check(!('modules' in b1.res) && b1.res.route === 'harder' && !/"key"|"code"\s*:\s*"R[EMH]\d/.test(JSON.stringify(b1.res)), 'student result: route harder, no raw per module / substitutions / key / short code');
check(b1.res.first_try.n === 54 && b1.res.first_try.right === 30 && b1.res.review.length === 2 && b1.res.review.map(p => p.title + ' ' + p.questions.length).join(', ') === 'Module 1 27, Module 2 27' && b1.res.fix.open === 24,
  'normal report below the score: First Try 30/54, grids Module 1 27 + Module 2 27, Fix wrong answers 24');
G.fresh();
check(!G.call('homeData', ['FX-T01']).assignments.some(a => a.assignment_id === pub.assignment_id), 'home: the assignment is done');
const tr = G.call('teacherResult', [T, b1.setId]);
check(tr.teacher && tr.modules.length === 2 && tr.modules[0].right === 16 && tr.modules[1].right === 14 && tr.route === 'harder' && tr.score.lo === b1.res.score.lo && tr.route_raw === 16, 'teacher result: raw per module 16 + 14, route harder (rule ≥ 16), the same range');
check(tr.modules.every(m => Array.isArray(m.subs) && m.levels.split(' ').length === 27), 'teacher result: each module\'s levels + substitution log');
check(G.call('teacherResult', [T, a1.setId]).score.lo === tr.score.lo, 'the Module 1 set opens the same test result');
const rv = G.call('getReview', ['FX-T01', b1.setId]);
check(rv.parts.length === 2 && rv.questions.length === 54 && rv.questions.every(q => !('code' in q)) && !/"key"/.test(JSON.stringify(rv)), 'student Go over: both modules (2 parts, 54 questions), no key / code');
const fx = G.call('getFix', ['FX-T01', b1.setId]);
check(fx.questions.length === 24 && fx.parts.length === 2 && fx.best.n === 54, 'Fix wrong answers: the 24 open questions of both modules');
const fq = fx.questions.find(q => q.part === 'M2'), ck = G.call('checkTry', ['FX-T01', b1.setId, fq.qid, key(fq.qid), 20, 2]);
check(ck.ok && ck.correct && ck.best.right === 31 && ck.best.n === 54, 'a Fix check of a Module 2 question goes to its module; best 31 / 54');
const th = G.call('teacherHome', [T]), stT = th.students.find(s => s.code === 'FX-T01');
check(stT.mod && stT.mod.lo === tr.score.lo && stT.mod.full, 'teacher home: the student\'s latest range ' + stT.mod.lo + '–' + stT.mod.hi);
const cv = G.call('classView', [T, 'st:FX-T01', 'a:' + pub.assignment_id]), inf = cv.assignments.find(a => a.assignment_id === pub.assignment_id);
check(inf.kind === 'module' && inf.n === 54 && inf.students[0].state === 'done' && inf.students[0].range === tr.score.lo + '–' + tr.score.hi && cv.rows.length === 54, 'class view: module, done, range, all 54 questions in What to go over');

const e1 = run('FX-T03', pubE.assignment_id, 15);
check(C.modRecord_(e1.setId).route === 'M2E' && C.modRecord_(e1.res.module_next).module === 'M2E', '15 / 27 < 16 → easier Module 2');
const e2 = answer('FX-T03', e1.res.module_next, 20);
check(e2.res.score && e2.res.score.hi - e2.res.score.lo === 80 && (e2.res.score.lo + e2.res.score.hi) / 2 <= 530, 'easier route result ' + e2.res.score.lo + '–' + e2.res.score.hi + ' (middle ≤ 530)');
const o1 = run('FX-T03', one.assignment_id, 11);
check(o1.res.module && o1.res.one_module && o1.res.score.hi - o1.res.score.lo === 120 && !o1.res.module_next, 'one module alone (Module 2 harder): result at once, range 120 wide');

console.log('Settings tunable');
setS('mod_minutes', 20); setS('mod_route_raw', 20);
const pubT = G.call('publishAssignment', [T, { target: 'st:FX-T01', kind: 'module', form: 'FULL' }]); G.fresh();
const t1 = run('FX-T01', pubT.assignment_id, 19);
check(t1.t.profile.parts[0].time_limit_sec === 1200 && C.modRecord_(t1.res.module_next).module === 'M2E', 'mod_minutes 20 → 20:00; mod_route_raw 20 → 19 right goes to the easier Module 2');
setS('mod_minutes', 32); setS('mod_route_raw', 16);
const sRows = C.readTable_('Settings').rows.filter(r => /^mod_/.test(r.key));
check(sRows.length === 17 && sRows.every(r => String(r.meaning).length > 10), '17 module rows in the Settings tab, each with its meaning');
process.exit(H.summary() ? 1 : 0);
