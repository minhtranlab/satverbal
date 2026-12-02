// SVL #4 Part B (v0.2.1) — Math Gym #35 speed layer (minhtranlab/math@788a1e1, 346451f): one getDataRange per tab read, Students /
// Classes from the versioned snapshot in write calls too, REF tokens + first chunks in one cache round trip, a write patches the
// call's in-memory copy (no re-read), one cache key per library question (no whole batch after the first load). SML #117 kept:
// Teacher_Sessions and the per-answer tabs are still read from the Sheet in write calls.
const { makeGas } = require('./server');
const { check } = require('./h');
const G = makeGas(), C = G.ctx;
const spy = (name) => { const o = C[name]; let n = 0; const names = []; C[name] = function (a) { n++; names.push(a); return o.apply(this, arguments); }; return { n: () => n, names: () => names, reset: () => { n = 0; names.length = 0; }, restore: () => { C[name] = o; } }; };

console.log('[one Sheet call per tab read]');
{
  const sh = C.ss_().getSheetByName('Settings'); const proto = Object.getPrototypeOf(sh);
  let dr = 0, lr = 0; const odr = proto.getDataRange, olr = proto.getLastRow;
  proto.getDataRange = function () { dr++; return odr.apply(this, arguments); };
  G.fresh(); C._forceFresh = true; C.readTableSheet_('Settings'); C._forceFresh = false;
  proto.getDataRange = odr;
  check(dr === 1, 'readTableSheet_: one getDataRange (' + dr + ')');
}

console.log('[Students from the snapshot in a write call; Teacher_Sessions still from the Sheet]');
{
  G.fresh(); G.call('homeData', ['FX-T01']);                        // makes the snapshots
  const s = spy('readTableSheet_');
  G.call('startPractice', ['FX-T01', 'RX.B', 5]);              // a new execution (call), same cache
  const read = s.names(); s.restore();
  check(read.indexOf('Students') < 0 && read.indexOf('Classes') < 0, 'startPractice: Students / Classes not read from the Sheet (' + read.join(', ') + ')');
  check(C.REF_TABS_.indexOf('Teacher_Sessions') < 0 && C.REF_TABS_.indexOf('Responses') < 0 && C.REF_TABS_.indexOf('Sets') < 0, 'SML #117: Teacher_Sessions / Sets / Responses stay out of the REF tabs');
}

console.log('[a write patches the call\'s copy]');
{
  G.fresh(); C._readMode = 'fresh'; C._tables = {};
  const t0 = C.readTable_('Review'); const n0 = t0.rows.length;
  const s = spy('readTableSheet_');
  C.appendObjects_('Review', [{ student_code: 'FX-T01', qid: 'FX1-001', added_at: C.nowIso_(), reason: 'test' }]);
  const t1 = C.readTable_('Review');
  check(t1.rows.length === n0 + 1 && s.n() === 0, 'append → the same call sees the new row with no Sheet read (' + s.n() + ')');
  const r = t1.rows[t1.rows.length - 1];
  C.updateRow_('Review', r._row, { reason: "'3/4" });
  const t2 = C.readTable_('Review');
  check(t2.rows.find(x => x._row === r._row).reason === '3/4' && s.n() === 0, 'update → the copy holds the value as a read would ("\'3/4" → "3/4"), no Sheet read');
  s.restore();
}

console.log('[one cache key per library question]');
{
  G.fresh(); C.libQuestions_(['FX1-001']);                           // first load: the batch file, then every question cached
  const s = spy('libBatch_');
  G.fresh(); const qs = C.libQuestions_(['FX1-002', 'FX1-005', 'FX1-001']);
  check(qs.map(q => q.qid).join() === 'FX1-002,FX1-005,FX1-001' && s.n() === 0, 'a new execution: 3 questions from their own keys, the batch file not opened (' + s.n() + ')');
  check(qs[0].key === 'B' && !('rationale_html' in qs[0]), 'same question object (key from the Sheet / file), no explanation inside');
  s.restore();
}
process.exit(require('./h').summary() ? 1 : 0);
