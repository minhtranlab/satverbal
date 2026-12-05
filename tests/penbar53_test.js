// SVL #53 (Math Gym v0.22.1 #96 check): with the pen bar OPEN, the bar never covers the first line of the question —
// go-over (split FX1-003 + one-column FX1-001), Present (teacher) and the student's Practice with teacher, on an iPad
// (1180×820), a phone (390×844) and a laptop (1280×800); both panes (passage + question) of a split question.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, waitMath } = H;
const T = 'TEACH-FX-9';
// the top of the first text line of each pane (or of the whole question) vs the bar's bottom
const measure = page => page.evaluate(() => {
  const bar = document.getElementById('pen-bar'); if (!bar || bar.hidden) return { open: false };
  const bb = bar.getBoundingClientRect(), q = document.querySelector('#scr-test .q.on'); if (!q) return { open: true, err: 'no question' };
  const firstText = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && n.parentElement && n.parentElement.offsetParent !== null ? 1 : 3 });
    const n = w.nextNode(); if (!n) return null; const r = document.createRange(); r.selectNodeContents(n); const rr = r.getClientRects()[0] || r.getBoundingClientRect(); return { top: rr.top, txt: n.textContent.trim().slice(0, 24) }; };
  const panes = q.classList.contains('split') ? [['passage', q.querySelector('.q-pass')], ['question', q.querySelector('.q-side')]] : [['question', q]];
  const tl = document.getElementById('tb-title').getBoundingClientRect(), dr = document.getElementById('btn-dir').getBoundingClientRect(), vb = document.getElementById('btn-view-back');
  const vr = vb && vb.offsetParent !== null ? vb.getBoundingClientRect() : null, titleOk = !vr || (Math.max(tl.right, dr.right) <= vr.left + 1);
  return { open: true, titleOk: titleOk, title: Math.round(Math.max(tl.right, dr.right)), backLeft: vr ? Math.round(vr.left) : null, barTop: Math.round(bb.top), barBottom: Math.round(bb.bottom), panes: panes.map(([n, el]) => { const f = el && firstText(el); return { pane: n, top: f ? Math.round(f.top) : null, txt: f ? f.txt : '' }; }) };
});
const report = (label, m) => {
  if (!m.open) { check(false, label + ': the pen bar did not open'); return; }
  const bad = m.panes.filter(p => p.top === null || p.top < m.barBottom);
  if (m.backLeft !== null) check(m.titleOk, label + ': title + Directions end at ' + m.title + ' px, Back starts at ' + m.backLeft + ' px (no overlap, SVL #55)');
  check(!bad.length, label + ': bar ' + m.barTop + '–' + m.barBottom + ' px · first line ' + m.panes.map(p => p.pane + ' ' + p.top + ' px').join(' · ') + (bad.length ? ' — COVERED' : ' (clear)'));
};
(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  const rows = [];
  try {
    for (const dev of ['ipad', 'phone', 'desktop1280']) {
      console.log('[' + dev + ']');
      // go-over (teacher)
      for (const qid of ['FX1-003', 'FX1-001']) {
        const { page } = await E.newPage(dev); watch(page);
        await H.login(page, E.url, T); await page.waitForSelector('[data-prof="FX-T01"]');
        await page.evaluate(q => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, [q]), { sid: 'go', notesKey: 'pb53', backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }), qid);
        await page.waitForSelector('#scr-test.going #go-show'); await waitMath(page); await sleep(300);
        await page.$eval('#tool-pen', e => e.click()); await sleep(500);
        const m = await measure(page); rows.push({ dev, view: 'go-over ' + qid, m }); report(dev + ' go-over ' + qid, m);
        await page.screenshot({ path: '/tmp/pb53_' + dev + '_goover_' + qid + '.png' });
        await page.close();
      }
      // Practice with teacher: student + Present
      G().fresh(); const SC = G().call('createStudent', [T, 'Bar Kid ' + dev, []]).student_code;
      G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
      G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
      const s = (await E.newPage(dev)).page; watch(s);
      await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.$eval('#pwt-go', e => e.click()); await s.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(s); await sleep(300);
      await s.$eval('#tool-pen', e => e.click()); await sleep(500);
      let m = await measure(s); rows.push({ dev, view: 'student practice', m }); report(dev + ' student practice', m);
      await s.screenshot({ path: '/tmp/pb53_' + dev + '_student.png' }); await s.close();
      const t = (await E.newPage(dev)).page; watch(t);
      await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
      await t.waitForSelector('#t-p-pres'); await t.$eval('#t-p-pres', e => e.click()); await t.waitForSelector('#scr-test.going.present #go-show'); await waitMath(t); await sleep(300);
      await t.$eval('#tool-pen', e => e.click()); await sleep(500);
      m = await measure(t); rows.push({ dev, view: 'Present', m }); report(dev + ' Present', m);
      await t.screenshot({ path: '/tmp/pb53_' + dev + '_present.png' }); await t.close();
    }
    require('fs').writeFileSync('/tmp/pb53_rows.json', JSON.stringify(rows, null, 1));
    check(errs === 0, 'no page errors');
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
