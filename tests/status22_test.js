// SVL #22 (v0.2.4): old-app batches hold items with status keep / stored / candidate. Only "keep" is served: stored (CB copies,
// duplicates, dropped) and candidate (await Minh's look) get Questions rows but never reach a student; a later file where a
// candidate became keep (or a keep became stored) moves the row on the next sync; Minh's own hold / excluded stays.
// Made-up batch FXO (in memory) only.
const { makeGas } = require('./server');
const H = require('./h'); const { check } = H;
const G = makeGas(), C = G.ctx;
G.fresh();
const base = JSON.parse(JSON.stringify(C.libBatch_('FX1')));
const mk = (n, status) => { const q = JSON.parse(JSON.stringify(base.questions[n % base.questions.length])); q.qid = 'FXO-' + String(n).padStart(3, '0'); q.code = status === 'keep' ? 'RM' + (9500 + n) : ''; q.status = status; q.figures = []; return q; };
let FXO = { batch: 'FXO', title: 'Made-up old bank', source_type: 'mixed', questions: [mk(1, 'keep'), mk(2, 'keep'), mk(3, 'stored'), mk(4, 'candidate'), mk(5, 'keep'), mk(6, 'stored')] };
const idx0 = C.libIndex_;
C.libIndex_ = function (f) { const i = idx0.call(this, f); i.FXO = 'fileFXO|' + Date.now(); return i; };
const b0 = C.libBatch_;
C.libBatch_ = function (b) { return b === 'FXO' ? JSON.parse(JSON.stringify(FXO)) : b0.call(this, b); };
const row = (s) => C.questionRowFromFile_('FXO', { qid: 'x', tags: {}, status: s }).status;
check(row('keep') === 'live' && row(undefined) === 'live' && row('stored') === 'stored' && row('candidate') === 'candidate' && row('excluded') === 'excluded' && row('dropped') === 'stored',
  'file status → Questions status: keep → live, stored → stored, candidate → candidate, excluded → excluded, anything else → stored');
C.syncLibrary_(); G.fresh();
const q = () => { G.fresh(); return C.readTable_('Questions').rows.filter(r => r.batch === 'FXO'); };
let rows = q();
check(rows.length === 6 && rows.filter(r => r.status === 'live').length === 3 && rows.filter(r => r.status === 'stored').length === 2 && rows.filter(r => r.status === 'candidate').length === 1,
  'sync: 6 rows (3 live, 2 stored, 1 candidate)');
const bt = C.readTable_('Batches').rows.find(r => r.batch === 'FXO');
check(bt && String(bt.live) === 'No' && Number(bt.n_items) === 6 && Number(bt.n_live) === 3, 'Batches: new row live = No, n_items 6, n_live 3 (only keep)');
C.updateRow_('Batches', bt._row, { live: 'Yes' }); G.fresh();
const pool = C.livePool_().filter(r => r.batch === 'FXO').map(r => r.qid).sort();
check(JSON.stringify(pool) === '["FXO-001","FXO-002","FXO-005"]', 'live = Yes → only the 3 keep items are served (' + pool.join(', ') + ')');
// a student's sets never hold stored / candidate items
G.fresh(); const sc = C.createStudent('TEACH-FX-9', 'Old Bank (test)', []).student_code;
const sk = base.questions[1 % base.questions.length].tags.skill;
let seen = new Set(); for (let i = 0; i < 8; i++) { G.fresh(); C.pickForPractice_(sc, sk, 20, 's' + i).qids.forEach(x => seen.add(x)); }
check(!['FXO-003', 'FXO-004', 'FXO-006'].some(x => seen.has(x)), '8 practice sets of ' + sk + ': never a stored / candidate item');
// the file changes: candidate 004 → keep, keep 005 → stored; Minh sets 002 to hold by hand (stays)
const r2 = q().find(r => r.qid === 'FXO-002'); C.updateRow_('Questions', r2._row, { status: 'hold' });
FXO.questions[3].status = 'keep'; FXO.questions[4].status = 'stored';
C.syncLibrary_(); rows = q();
const st = id => rows.find(r => r.qid === id).status;
check(st('FXO-004') === 'live' && st('FXO-005') === 'stored' && st('FXO-002') === 'hold' && st('FXO-003') === 'stored', 'next sync: candidate → keep = live, keep → stored = stored, Minh\'s hold kept');
G.fresh();
const pool2 = C.livePool_().filter(r => r.batch === 'FXO').map(r => r.qid).sort();
check(JSON.stringify(pool2) === '["FXO-001","FXO-004"]', 'served now: ' + pool2.join(', '));
// student payload: no key / tags / source / flags / explanation fields
const cq = C.clientQuestion_(C.libQuestions_(['FXO-001'])[0], true);
check(Object.keys(cq).sort().join() === 'choices,display_no,figures,part,passage_html,qid,stem_html,type', 'student payload of an old item: ' + Object.keys(cq).sort().join(', '));
process.exit(H.summary() ? 1 : 0);
