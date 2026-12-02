// SVL #20 (check only, no engine change): every CB item is E2 / M2 / H2 (level 2 of its College Board letter). With a whole
// library at level 2, a student at E1 (level E, weak) and at H3 (level H, strong) still get full, sensible sets in every skill
// and size, Mixed works, Home / My skills / Focus now work; a teacher's level (H2 → H3, Item_Overrides) is saved and used.
const { makeGas } = require('./server');
const H = require('./h'); const { check } = H;
const T = 'TEACH-FX-9';
const G = makeGas(), C = G.ctx;
G.fresh();
['FX2', 'FX3', 'FX4', 'FX5'].forEach(b => { const r = C.readTable_('Batches').rows.find(x => x.batch === b); C.updateRow_('Batches', r._row, { live: 'Yes' }); });
const qt = C.readTable_('Questions'); qt.rows.forEach(r => { if (String(r.level) !== '2') C.updateRow_('Questions', r._row, { level: 2 }); });
G.fresh();
const pool = C.livePool_();
check(pool.length > 100 && pool.every(r => Number(r.level) === 2), 'every live item is level 2 (' + pool.length + ' made-up items: E2 / M2 / H2 like the CB library)');
const SK = ['RI.A', 'RI.B', 'RI.C', 'RC.A', 'RC.B', 'RC.C', 'RX.A', 'RX.B', 'RG.A', 'RG.B'];
const SE = C.createStudent(T, 'Low E1 (test)', []).student_code, SH = C.createStudent(T, 'Top H3 (test)', []).student_code;
C.appendObjects_('Levels', [].concat(SK.map(k => ({ student_code: SE, skill: k, level: 'E', recent_pct: 0.2, good_streak: 0, history: '' })),
                                     SK.map(k => ({ student_code: SH, skill: k, level: 'H', recent_pct: 0.95, good_streak: 1, history: '' }))));
G.fresh();
let errs = [], bad = [], sets = 0;
const live = {}; pool.forEach(r => { live[r.skill] = (live[r.skill] || 0) + 1; });
for (const [sc, want] of [[SE, 'E'], [SH, 'H']]) {
  for (const k of SK) {
    if (!live[k]) continue;
    for (const n of [5, 10, 20]) {
      try {
        G.fresh(); const r = C.pickForPractice_(sc, k, n, 'seed' + k + n);          // the app's sizes (a skill smaller than n → all of it)
        sets++;
        const d = r.qids.map(q => String(pool.find(x => x.qid === q).difficulty));
        const share = d.filter(x => x === want).length / d.length;
        if (r.qids.length !== Math.min(n, live[k]) || new Set(r.qids).size !== r.qids.length) bad.push(sc + ' ' + k + ' ' + n + ': ' + r.qids.length + ' items');
        else if (n === 5 && share < 0.4 && !r.standin && C.skillProfile_(k).allowed[want]) bad.push(sc + ' ' + k + ': only ' + Math.round(share * 100) + '% ' + want);
      } catch (e) { errs.push(sc + ' ' + k + ' ' + n + ': ' + e.message); }
    }
  }
}
check(!errs.length, sets + ' practice sets picked (2 students × every live skill × 5 / 10 / 20), no error' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
check(!bad.length, 'every set full, no repeats, mostly the student\'s letter (E1 student → Easy, H3 student → Hard)' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''));
// the real app calls: start a set, Mixed, Home, My skills (Focus now)
for (const sc of [SE, SH]) {
  try {
    G.fresh(); const p = G.call('startPractice', [sc, 'RC.C', 5]); G.fresh(); const s = G.call('getSet', [sc, p.set_id, {}]);
    G.fresh(); const m = G.call('startMixed', [sc, 10]); G.fresh(); const ms = G.call('getSet', [sc, m.set_id, {}]);
    G.fresh(); const h = G.call('homeData', [sc]); G.fresh(); const my = G.call('mySkills', [sc]);
    check(s.questions.length === 5 && ms.questions.length === 10 && h.domains.length === 4 && my.skills.length >= 10, (sc === SE ? 'E1' : 'H3') + ' student: Cross-Text 5 (Medium / Hard only skill), Mixed 10, Home, My skills — all fine');
  } catch (e) { check(false, sc + ': ' + e.message); }
}
// teacher: H2 → H3 on one item (the go-over level boxes call setItemLevel) → Item_Overrides → used by the picker
G.fresh();
const hardRC = pool.filter(r => r.skill === 'RC.A' && String(r.difficulty) === 'H');
const target = hardRC[hardRC.length - 1].qid;
const res = G.call('setItemLevel', [T, target, 'H', 3, '']);
G.fresh();
const ov = C.readTable_('Item_Overrides').rows.find(r => String(r.qid).replace(/^'/, '') === target);
check(res.ok && res.old.level === 2 && ov && ov.difficulty === 'H' && Number(ov.level) === 3 && /H2 → H3/.test(ov.log), 'teacher H2 → H3 on ' + target + ': saved in Item_Overrides (' + ov.log + ')');
const row = C.livePool_().find(r => r.qid === target);
check(row && Number(row.level) === 3, 'the picker\'s pool now reads it as H3');
let first = 0; for (let i = 0; i < 6; i++) { G.fresh(); const r = C.pickForPractice_(SH, 'RC.A', 5, 'h3-' + i); if (r.qids.includes(target)) first++; }
check(first >= 5, 'H3 student (strong at Hard): the H3 item is picked first (in ' + first + ' of 6 sets)');
G.fresh(); const back = G.call('setItemLevel', [T, target, 'H', 2, '']); G.fresh();
check(back.ok && Number(C.livePool_().find(r => r.qid === target).level) === 2, 'Undo (the same box back to H2) → H2 again');
process.exit(H.summary() ? 1 : 0);
