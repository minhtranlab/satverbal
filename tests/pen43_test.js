// SVL #43 part A (SML #129 §1, §5): (1) the pen on a split pane INSIDE the CSS-zoomed question lands under the pointer at
// 150 % / 200 % on both panes (passage + question; before: 160 px off at 150 %, off the canvas at 200 %), the canvas is sharp
// (backing store = CSS size × pixel ratio × zoom), and SVL's "ink follows the zoom by its block" (#31 D) still holds;
// (2) "Practice" spelling in the app texts.
const H = require('./h'); const { check, sleep, waitMath } = H;
const T = 'TEACH-FX-9';
(async () => {
  const E = await H.setup();
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    const { page } = await E.newPage('desktop1280'); watch(page);
    await H.login(page, E.url, T); await page.waitForSelector('[data-prof="FX-T01"]');
    await page.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-003']), { sid: 'go', notesKey: 'p43', backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }));
    await page.waitForSelector('#scr-test.going #go-show'); await waitMath(page); await sleep(300);
    const zoomTo = async z => { for (let g = 0; g < 14; g++) { const cz = await page.evaluate(() => SMLX.A.st.zoom || 1); if (Math.abs(cz - z) < 0.01) return; await page.click(cz < z ? '#pz-in' : '#pz-out'); await sleep(120); } };
    const nearest = (pane, x, y) => page.$eval('#tmain .q.on ' + pane + ' canvas.pen-cv', (c, [x, y]) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, b = c.getBoundingClientRect(); let best = null;
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i += 2) if (d[(j * c.width + i) * 4 + 3] > 60) {
        const sx = b.left + i * b.width / c.width, sy = b.top + j * b.height / c.height, dd = Math.hypot(sx - x, sy - y); if (!best || dd < best.d) best = { d: dd, dx: sx - x, dy: sy - y }; }
      return best; }, [x, y]);
    await page.click('#tool-pen'); await sleep(150);
    console.log('[pen under the pointer at 150 % / 200 %, both panes]');
    for (const z of [1.5, 2]) {
      await zoomTo(z); await sleep(250);
      for (const pane of ['.q-pass', '.q-side']) {
        const b = await (await page.$('#tmain .q.on ' + pane)).boundingBox(), x = b.x + b.width * 0.45, y = b.y + 220;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y + 6, { steps: 5 }); await page.mouse.up(); await sleep(150);
        const n = await nearest(pane, x, y);
        check(!!n && n.d <= 3, Math.round(z * 100) + ' % ' + (pane === '.q-pass' ? 'passage' : 'question') + ' pane: the ink starts under the pointer (' + (n ? Math.round(n.dx) + ', ' + Math.round(n.dy) + ' px' : 'no ink near') + ')');
        const sh = await page.$eval('#tmain .q.on ' + pane + ' canvas.pen-cv', c => ({ w: c.width, css: c._w, r: window.devicePixelRatio || 1 }));
        check(Math.abs(sh.w - Math.round(sh.css * sh.r * z)) <= 1, '  sharp: canvas ' + sh.w + ' px = ' + sh.css + ' CSS px × ' + sh.r + ' × ' + z);
      }
    }
    console.log('[ink follows the zoom by its block]');
    // a stroke on the 2nd choice row at 200 %, then 100 % and 150 %: still on that row
    await page.evaluate(() => { const d = SMLX.penDbg(); d.strokes.length = 0; }); await page.click('#pen-bar [data-pc="black"]').catch(() => {});
    await zoomTo(2); await sleep(200);
    const rowBox = async () => { await page.$eval('#tmain .q.on .ch-row[data-l="B"]', e => e.scrollIntoView({ block: 'center' })); await sleep(120); return (await (await page.$('#tmain .q.on .ch-row[data-l="B"]')).boundingBox()); };
    let rb = await rowBox(); const px = rb.x + rb.width * 0.6, py = rb.y + rb.height / 2;
    await page.mouse.move(px, py); await page.mouse.down(); await page.mouse.move(px + 30, py, { steps: 4 }); await page.mouse.up(); await sleep(150);
    for (const z of [1, 1.5, 2]) {
      await zoomTo(z); await sleep(300); rb = await rowBox();
      const n = await nearest('.q-side', rb.x + rb.width * 0.6 + 15, rb.y + rb.height / 2);
      check(!!n && Math.abs(n.dy) <= rb.height / 2, Math.round(z * 100) + ' %: the stroke drawn on choice B (at 200 %) is still on that row (' + (n ? Math.round(n.dy) + ' px from its middle' : 'none') + ')');
    }
    await page.click('#tool-pen');
    console.log('[Practice spelling]');
    const { page: s } = await E.newPage('ipad'); watch(s);
    await s.goto(E.url); await s.waitForSelector('#login-code');
    const login = await s.$eval('body', e => e.innerText);
    await H.login(s, E.url, 'FX-T01'); await s.waitForSelector('#picker'); await sleep(400);
    const home = await s.$eval('#scr-home', e => e.innerText);
    check(!/[Pp]ractis(e|ing)/.test(login + home) && /Practice/.test(home), 'student sign-in + home: "Practice", never "Practise" (' + (home.match(/[^\n]*Practice[^\n]*/) || [''])[0].trim().slice(0, 40) + ')');
    const tt = await page.evaluate(() => { SMLX.show('scr-teacher'); return document.body.innerText; });
    check(!/[Pp]ractis(e|ing)/.test(tt), 'teacher page: no "Practise"');
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
