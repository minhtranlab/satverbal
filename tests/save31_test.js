// SVL #31 A (copied from Math Gym #77, v0.16.1): save speed + never lose a save.
// - snapshot chunks under FIXED keys (smlc_<tab>_<i>, each chunk starts with "<version>|"): saves do not pile up new key sets
// - one cache write per save (the tokens of every written tab + Focus now versions in ONE putAll at the lock release)
// - a tab written in the call is read from the Sheet for the rest of the call (never an old snapshot)
// - Google's transient errors (DEADLINE_EXCEEDED …) on a write / read / flush are retried; other errors are not
// - numbered tries: a try sent again (its reply was lost) is saved once (checkTry, pwtCheck)
// - the page: a lost reply / a failed call → quiet "Saving …" retries in order, nothing doubled, no error box
// Made-up fixtures only.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep } = H;
const T = 'TEACH-FX-9';
const keyOf = (G, qid) => G.ctx.libQuestions_([qid])[0].key;

console.log('[server]');
{
  const G = makeGas(), C = G.ctx;
  C.TAB_CHUNK = 300;                                                   // small chunks → every tab has several
  G.fresh(); const SC = C.createStudent(T, 'Save Kid (test)', []).student_code;
  G.fresh(); const st = G.call('startPractice', [SC, 'RX.B', 5]); G.fresh(); const set = G.call('getSet', [SC, st.set_id, {}]);
  const qs = set.questions.map(q => q.qid), state = { parts: { P: { ans: {}, cur: 0 } }, part_starts: { P: Date.now() } };
  const keys = () => [...G.cache.keys()];
  const read = n => { C._tables = {}; C._pre = null; C._preRef = null; C._readMode = 'cached'; C.preloadTabs_(); const t = C.readTable_(n); C._readMode = 'fresh'; return t; };
  // the cache log of ONE save
  const real = { put: G.ctx.CacheService.getScriptCache().put, putAll: G.ctx.CacheService.getScriptCache().putAll };
  const cache = G.ctx.CacheService.getScriptCache(); let LOG = [];
  cache.putAll = function (o) { LOG.push(Object.keys(o)); return real.putAll.call(this, o); };
  cache.put = function (k, v) { LOG.push([k]); return real.put.call(this, k, v); };
  let chunkCounts = [];
  const newExec = () => { C.resetMemo_(); Object.assign(C, { _tables: {}, _pre: null, _preRef: null, _readMode: 'fresh', _dirtyTabs: {}, _relPut: {}, _inLock: 0 }); };   // a new execution, cache kept
  for (let i = 0; i < qs.length; i++) {
    state.parts.P.ans[qs[i]] = 'A'; state.parts.P.cur = i;
    newExec(); C.readTable_('Sets'); newExec(); LOG = [];
    const r = G.call('autosave', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]);
    const tokenWrites = LOG.filter(ks => ks.some(k => /^smlv_/.test(k) || /^svl_fv_/.test(k)));
    if (i === 1) check(r.ok && tokenWrites.length === 1 && tokenWrites[0].includes('smlv_Sets'), 'one save → ONE cache write at the lock release: ' + tokenWrites.map(k => k.join(' + ')).join(' | '));
    read('Sets'); read('Responses');
    const h = G.cache.get('smlh_Sets'); chunkCounts.push([keys().filter(k => /^smlc_Sets_/.test(k)).length, JSON.parse(h.slice(0, h.indexOf('\n'))).n - 1]);
  }
  check(!keys().some(k => /^smlt_/.test(k)), 'no versioned chunk keys (smlt_<tab>_<version>_<i>) any more');
  const mx = Math.max(...chunkCounts.map(x => x[1]));
  check(chunkCounts[0][1] >= 2 && chunkCounts.every(x => x[0] <= mx), '5 saves + reads: the Sets chunk keys stay at the chunks one snapshot needs (' + chunkCounts.map(x => x[0]).join(', ') + '; was a new set per save)');
  const head = G.cache.get('smlh_Sets'), v = JSON.parse(head.slice(0, head.indexOf('\n'))).v;
  check(keys().filter(k => /^smlc_Sets_/.test(k)).every(k => G.cache.get(k).startsWith(v + '|')), 'every chunk starts with "<version>|"');
  // a chunk left from an older version is never used
  const k1 = keys().find(k => /^smlc_Sets_1$/.test(k)); G.cache.set(k1, 'old@x|' + G.cache.get(k1).slice(v.length + 1));
  C._tables = {}; C._pre = null; C._readMode = 'cached'; C.preloadTabs_(); check(C.tabFromCache_('Sets') === null, 'a chunk with another version → the snapshot is not used (read the Sheet)'); C._readMode = 'fresh';
  cache.put = real.put; cache.putAll = real.putAll;
  // a tab written under the lock is read from the Sheet for the rest of the call
  G.fresh(); read('Sets');
  const L = C.scriptLock_(); L.waitLock(1000);
  const row = C.readTable_('Sets').rows.find(x => x.set_id === st.set_id);
  C.updateRow_('Sets', row._row, { progress: 'written in this call' }); delete C._tables.Sets; C._readMode = 'cached';
  const again = C.readTable_('Sets').rows.find(x => x.set_id === st.set_id); C._readMode = 'fresh'; L.releaseLock();
  check(again.progress === 'written in this call', 'under the lock: a tab written in this call is read from the Sheet (never the old snapshot)');
  // Google's transient errors
  state.parts.P.cur = 0;
  G.FAIL.setValues = 2; G.fresh(); let a = G.call('autosave', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]);
  check(a.ok && G.FAIL.setValues === 0, 'setValues fails twice with "reading from storage (DEADLINE_EXCEEDED)" → retried, saved');
  G.FAIL.getValues = 1; G.FAIL.flush = 1; G.fresh(); a = G.call('autosave', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]);
  check(a.ok && G.FAIL.getValues === 0 && G.FAIL.flush === 0, 'a read and the flush fail once → retried, saved');
  G.FAIL.setValues = 5; G.fresh(); let err = ''; try { G.call('autosave', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]); } catch (e) { err = e.message; } G.FAIL.setValues = 0;
  check(/DEADLINE_EXCEEDED/.test(err), 'still failing after 3 retries → the error reaches the page (which retries quietly)');
  const m0 = G.FAIL.msg; G.FAIL.msg = 'Exception: Invalid argument'; G.FAIL.setValues = 1; err = ''; G.fresh(); try { G.call('autosave', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]); } catch (e) { err = e.message; }
  G.FAIL.setValues = 0; G.FAIL.msg = m0;
  check(/Invalid argument/.test(err), 'any other error is not retried');
  // numbered tries: checkTry
  qs.forEach(q => { state.parts.P.ans[q] = 'A'; });
  G.fresh(); G.call('submit', [SC, st.set_id, { state, events: [], ev_from: 0, copy: set.copy || '' }]);
  const wrongQ = qs.find(q => keyOf(G, q) !== 'A'), other = ['B', 'C', 'D'].find(L => L !== keyOf(G, wrongQ));
  const tries = () => { G.fresh(); return G.table('Tries').filter(t => t.set_id === st.set_id && t.qid === wrongQ).length; };
  const n0 = tries();
  G.fresh(); const c1 = G.call('checkTry', [SC, st.set_id, wrongQ, other, 20, 2]);
  G.fresh(); const c2 = G.call('checkTry', [SC, st.set_id, wrongQ, other, 20, 2]);
  check(c1.ok && c2.ok && c2.dup && c2.correct === c1.correct && tries() === n0 + 1, 'Fix: try 2 sent twice (lost reply) → saved once, the same result (' + (c2.dup ? 'dup' : '?') + ')');
  G.fresh(); const c3 = G.call('checkTry', [SC, st.set_id, wrongQ, keyOf(G, wrongQ), 20, 3]);
  check(c3.ok && c3.correct && tries() === n0 + 2, 'try 3 (another answer) → saved as a new try');
  // numbered tries: pwtCheck
  G.fresh(); const sid = G.call('pwtStart', [T, 'FX-T01', ['*'], 'M']).session_id;
  G.fresh(); const o = G.call('pwtOpen', ['FX-T01', sid]); const q = o.questions[0], k = keyOf(G, q.qid), wrong = ['A', 'B', 'C', 'D'].find(L => L !== k);
  const pt = () => { G.fresh(); return [G.table('Tries').filter(t => t.set_id === sid && t.qid === q.qid).length, G.table('Responses').filter(t => t.set_id === sid && t.qid === q.qid).length]; };
  G.fresh(); const p1 = G.call('pwtCheck', ['FX-T01', sid, q.qid, wrong, 30, 1]);
  G.fresh(); const p2 = G.call('pwtCheck', ['FX-T01', sid, q.qid, wrong, 30, 1]);
  check(p1.ok && p2.ok && p2.dup && !p2.correct && JSON.stringify(pt()) === '[1,1]', 'Practise with teacher: try 1 sent twice → 1 try, 1 answer row');
  G.fresh(); const p3 = G.call('pwtCheck', ['FX-T01', sid, q.qid, k, 30, 2]); G.fresh(); const p4 = G.call('pwtCheck', ['FX-T01', sid, q.qid, k, 30, 2]);
  check(p3.correct && p4.dup && p4.correct && p4.can_next && JSON.stringify(pt()) === '[2,1]', 'try 2 (right) sent twice → saved once, can go on');
}

(async () => {
  const E = await H.setup();
  try {
    console.log('[page: a lost reply / failed calls during Practise with teacher]');
    const G = () => E.st.gas;
    G().fresh(); const SC2 = G().call('createStudent', [T, 'Pwt Save (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC2, ['*'], 'M']).session_id;
    const { page } = await E.newPage('desktop1280'); let errs = 0; page.on('pageerror', () => errs++);
    await H.login(page, E.url, SC2);
    await page.waitForSelector('#pwt-go', { timeout: 20000 }); await page.click('#pwt-go'); await page.waitForSelector('#qwrap .q.on');
    await sleep(1200);
    const qid = await page.$eval('#qwrap .q.on', e => e.getAttribute('data-qid')), k = G().ctx.libQuestions_([qid])[0].key, wrong = ['A', 'B', 'C', 'D'].find(L => L !== k);
    E.st.lose.pwtCheck = 1; E.st.fail.pwtCheck = 1;                  // 1st: saved but the reply is lost; 2nd: never arrives; 3rd: ok
    await page.click('#qwrap .q.on .ch-row[data-l="' + wrong + '"] .ch'); await page.click('#btn-check');
    await page.waitForFunction(() => /Saving/.test((document.querySelector('#wq-dot') || {}).textContent || ''), null, { timeout: 8000 });
    const dot = await page.$eval('#wq-dot', e => e.textContent);
    await page.waitForFunction(() => /Saved/.test((document.querySelector('#wq-dot') || {}).textContent || ''), null, { timeout: 30000 });
    G().fresh();
    const rows = G().table('Tries').filter(t => t.set_id === sid && t.qid === qid).length, modal = await page.$('#modal-root.on');
    const calls = E.st.rpcLog.filter(x => x.fn === 'pwtCheck');
    check(rows === 1 && !modal, 'lost reply + failed call → "' + dot + '" → saved, 1 try in the Sheet (' + calls.length + ' calls), no error box');
    // the next try waits for the first (in order)
    E.st.fnLatency.pwtCheck = 1500;
    await page.click('#qwrap .q.on .ch-row[data-l="' + k + '"] .ch'); await page.click('#btn-check');
    await page.waitForFunction(() => /Saved/.test((document.querySelector('#wq-dot') || {}).textContent || ''), null, { timeout: 30000 });
    G().fresh(); const tr = G().table('Tries').filter(t => t.set_id === sid && t.qid === qid).map(t => Number(t.try_no));
    check(JSON.stringify(tr) === '[1,2]', 'tries saved in order: ' + tr.join(', '));
    E.st.fnLatency = {}; check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(H.summary() ? 1 : 0);
})();
