// SVL #43 part C (SML #130 §1–2 + old SVL #39): Present auto-refresh (Manual · 1 · 3 · 5 min, this device; only on the CURRENT
// question with the tab visible; Back pauses it, Current resumes it); Present Back / Forward / Current (earlier questions as
// the student answered them via read-only pwtLiveAt — no key / code / level; the ink of each question kept); students get no
// Back; Control shows "Crossed out: B, D" (the student's own cross-outs on the open question). (Adapted from SML pwt130_test.)
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';
const kq = (G, qid) => { const qq = G.ctx.libQuestions_([qid])[0]; return { key: String(G.ctx.keyList_(qq)[0]), mcq: (qq.type || 'mcq') === 'mcq', type: qq.type || 'mcq' }; };

console.log('[server: pwtLiveAt + qids]');
{
  const G = makeGas();
  G.fresh(); const SC = G.call('createStudent', [T, 'Back Kid (test)', []]).student_code;
  G.fresh(); const sid = G.call('pwtStart', [T, SC, ['*'], 'M']).session_id;
  G.fresh(); const q1 = G.call('pwtOpen', [SC, sid]).questions[0].qid, k1 = kq(G, q1);
  const w = k1.mcq ? ['A', 'B', 'C', 'D'].find(l => l !== k1.key) : '99999';
  G.fresh(); G.call('pwtCheck', [SC, sid, q1, w, 20, 1]); G.fresh(); G.call('pwtCheck', [SC, sid, q1, k1.key, 20, 2]);
  G.fresh(); G.call('pwtNext', [SC, sid, q1]);
  G.fresh(); const lv = G.call('pwtLive', [T, sid, 'present', []]);
  check(lv.live.qids.length === 2 && lv.live.qids[0] === q1 && lv.live.qid === lv.live.qids[1] && !lv.live.past, 'pwtLive (Present) carries the session\'s questions in order');
  G.fresh(); const at = G.call('pwtLiveAt', [T, sid, q1]);
  check(at.live.past && at.live.no === 1 && at.live.tries.length === 2 && !at.live.tries[0].ok && at.live.tries[1].ok && at.live.state === 'fixed' && !Object.keys(at.keys).length && at.questions[0].code === '' && at.questions[0].meta === null,
    'pwtLiveAt: Q1 as the student answered it (wrong → right = fixed), no key, no code, no level');
  let e1 = false; try { G.fresh(); G.call('pwtLiveAt', [T, sid, 'NOT-IN-IT']); } catch (e) { e1 = true; }
  let e2 = false; try { G.fresh(); G.call('pwtLiveAt', [SC, sid, q1]); } catch (e) { e2 = true; }
  check(e1 && e2, 'another question → refused; a student code → refused (teacher only)');
}

(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    G().fresh(); const SC = G().call('createStudent', [T, 'Present Kid (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
    G().fresh(); const q1 = G().call('pwtOpen', [SC, sid]).questions[0].qid, k1 = kq(G(), q1);
    const w1 = ['A', 'B', 'C', 'D'].find(l => l !== k1.key);
    G().fresh(); G().call('pwtCheck', [SC, sid, q1, w1, 20, 1]); G().fresh(); G().call('pwtCheck', [SC, sid, q1, k1.key, 20, 2]);
    G().fresh(); G().call('pwtNext', [SC, sid, q1]);
    G().fresh(); const q2 = G().call('pwtOpen', [SC, sid]).questions[0].qid;
    const t = (await E.newPage('ipad')).page; watch(t);
    await t.addInitScript(() => { const real = Date.now; let off = 0; Date.now = () => real() + off; window.__skip = s => { off += s * 1000; }; });
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
    await t.waitForSelector('#t-p-pres'); await t.click('#t-p-pres'); await t.waitForSelector('#scr-test.going.present #go-show'); await waitMath(t);
    const bar = () => t.$eval('#fbar', e => ({ back: !!e.querySelector('#pv-back') && !e.querySelector('#pv-back').disabled, fwd: !!e.querySelector('#pv-fwd') && !e.querySelector('#pv-fwd').disabled,
      cur: !!e.querySelector('#pv-cur'), ref: !!e.querySelector('#gl-ref') && !e.querySelector('#gl-ref').disabled, at: (e.querySelector('#gl-at') || {}).textContent || '', auto: (e.querySelector('#pa-auto') || {}).value }));
    const tq = () => t.$eval('#scr-test .q.on', e => e.getAttribute('data-qid'));
    let b = await bar();
    check(await tq() === q2 && b.back && !b.fwd && !b.cur && b.ref && b.auto === '0', 'Present on Q2 (current): ◀ Back on, Forward off, no Current, Refresh on, auto "Manual" by default');
    const opts = await t.$$eval('#pa-auto option', o => o.map(x => x.textContent));
    check(opts.join('|') === 'Manual|Every 1 min|Every 3 min|Every 5 min', 'auto-refresh choices: ' + opts.join(' · '));
    // ink on Q2
    await t.click('#tool-pen'); await sleep(150);
    const ink = () => t.$$eval('canvas.pen-cv', cs => cs.reduce((a, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return a + n; }, 0));
    const scribble = async () => { const r = await (await t.$('#scr-test .q.on .q-stem, #scr-test .q.on')).boundingBox(); await t.mouse.move(r.x + 80, r.y + 60); await t.mouse.down(); for (let i = 1; i < 10; i++) await t.mouse.move(r.x + 80 + i * 14, r.y + 60 + i * 4); await t.mouse.up(); await sleep(150); };
    await scribble(); const ink2 = await ink();
    check(ink2 > 50, 'ink on Q2 (' + ink2 + ' px)');
    // Back → Q1 as answered
    const n0 = E.st.rpcLog.filter(r => r.fn === 'pwtLive').length;
    await t.click('#pv-back'); await t.waitForFunction(q => document.querySelector('#scr-test .q.on') && document.querySelector('#scr-test .q.on').getAttribute('data-qid') === q, q1, { timeout: 8000 }); await waitMath(t); await sleep(200);
    b = await bar();
    const marks = await t.evaluate(() => ({ tried: document.querySelectorAll('#scr-test .q.on .ch-row.tried').length, right: document.querySelectorAll('#scr-test .q.on .ch.pv-right').length }));
    check(!b.back && b.fwd && b.cur && !b.ref && /^Q1 · earlier · now Q2$/.test(b.at), 'Back → Q1: Forward + Current on, Refresh off, "' + b.at + '"');
    check(marks.tried === 1 && marks.right === 1, 'Q1 as the student answered it: the wrong try crossed out, the right one marked');
    check(await ink() === 0, 'Q1 has its own (empty) ink — Q2\'s ink is not on it');
    await shot(t, 'pres43_present_back_q1');
    await scribble(); const ink1 = await ink();
    // auto-refresh: 1 min — not on an earlier question
    await t.selectOption('#pa-auto', '60'); await sleep(200);
    check(await t.evaluate(() => localStorage.getItem('sml_present_auto')) === '60', 'the choice is remembered on this device (1 min)');
    await t.evaluate(() => window.__skip(70)); await sleep(1500);
    check(E.st.rpcLog.filter(r => r.fn === 'pwtLive').length === n0, 'on an earlier question: no auto-refresh after 70 s');
    // Forward → Q2 = current: its ink back, Refresh on
    await t.click('#pv-fwd'); await t.waitForFunction(q => document.querySelector('#scr-test .q.on').getAttribute('data-qid') === q, q2, { timeout: 8000 }); await sleep(600);
    b = await bar();
    check(b.back && !b.fwd && !b.cur && b.ref, 'Forward to Q2 = the current question again (Current gone, Refresh on)');
    check(Math.abs(await ink() - ink2) <= 5, 'Q2\'s ink is back (' + await ink() + ' px)');
    // auto-refresh on the current question with the tab visible
    const n1 = E.st.rpcLog.filter(r => r.fn === 'pwtLive').length;
    await t.evaluate(() => window.__skip(65)); await t.waitForFunction(n => true, null); await sleep(2500);
    const n2 = E.st.rpcLog.filter(r => r.fn === 'pwtLive').length;
    check(n2 === n1 + 1, 'current question + 1 min: ONE auto-refresh (the same read-only pwtLive)');
    // hidden tab: no refresh
    await t.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); window.__skip(200); }); await sleep(2000);
    check(E.st.rpcLog.filter(r => r.fn === 'pwtLive').length === n2, 'tab hidden: no auto-refresh');
    await t.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); });
    // Back again: Q1 keeps its ink; Current from Q1
    await t.click('#pv-back'); await t.waitForFunction(q => document.querySelector('#scr-test .q.on').getAttribute('data-qid') === q, q1, { timeout: 8000 }); await sleep(600);
    check(Math.abs(await ink() - ink1) <= 5 && ink1 > 50, 'back on Q1: its ink is kept (' + ink1 + ' px)');
    await t.click('#pv-cur'); await t.waitForFunction(q => document.querySelector('#scr-test .q.on').getAttribute('data-qid') === q, q2, { timeout: 8000 }); await sleep(800);
    b = await bar();
    check(!b.cur && b.ref && /^Q2 · updated/.test(b.at), '"Current" → the student\'s question, Refresh back on ("' + b.at + '")');
    await shot(t, 'pres43_present_current');
    // the student has no Back
    const s = (await E.newPage('ipad')).page; watch(s);
    await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.tap('#pwt-go'); await s.waitForSelector('#scr-test.pwt #btn-check');
    check(!(await s.$('#pv-back')) && !(await s.$('#pa-auto')), 'the student\'s screen: no Back, no auto-refresh (unchanged)');
    // old #39: Control shows the student's own cross-outs on the open question
    const k2 = kq(G(), q2), [x1, x2] = ['A', 'B', 'C', 'D'].filter(l => l !== k2.key);
    await s.click('#scr-test .q.on .q-elim'); await sleep(120);
    await s.click('#scr-test .q.on .ch-row[data-l="' + x2 + '"] .strike'); await s.click('#scr-test .q.on .ch-row[data-l="' + x1 + '"] .strike'); await sleep(1600);
    const c = (await E.newPage('ipad-portrait')).page; watch(c);
    await H.login(c, E.url, T); await c.waitForSelector('[data-prof="' + SC + '"]'); await c.$eval('[data-prof="' + SC + '"]', e => e.click());
    await c.waitForSelector('#t-p-ctl'); await c.click('#t-p-ctl'); await c.waitForSelector('#pc-stat');
    const co = await c.$eval('#pc-stat', e => e.innerText);
    check(new RegExp('Crossed out: ' + [x1, x2].sort().join(', ')).test(co), 'Control: "Crossed out: ' + [x1, x2].sort().join(', ') + '" (' + (co.match(/Crossed out:[^\n]*/) || ['none'])[0] + ')');
    await s.click('#scr-test .q.on .ch-row[data-l="' + x1 + '"] .undo'); await sleep(1600);
    await c.click('#pc-ref'); await c.waitForFunction(() => !document.querySelector('#pc-ref').disabled, null, { timeout: 15000 }); await sleep(300);
    check(new RegExp('Crossed out: ' + x2 + '(\\n|$)').test(await c.$eval('#pc-stat', e => e.innerText)), 'Undo one → after Refresh: "Crossed out: ' + x2 + '"');
    await shot(c, 'pres43_control_crossed_out');
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
