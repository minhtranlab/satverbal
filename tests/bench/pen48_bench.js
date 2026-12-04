// SVL #48 bench (not in CI), the SML #132 way: Chromium iPad emulation (1180×820, DPR 2), CPU throttled 4×, a long Verbal
// passage (the passage pane made ~4 300 px tall), 40 pen strokes + 0 / 10 / 40 highlighter strokes on the passage pane;
// the cost of ONE frame while drawing (the pointer handler + that frame's repaint + the canvas raster it causes, forced by a
// 1-px read), median / p95 over MOVES moves (default 40).   node tests/bench/pen48_bench.js [label]
const H = require('../h'); const { sleep, waitMath } = H;
const T = 'TEACH-FX-9', MOVES = +(process.env.MOVES || 40);
(async () => {
  const E = await H.setup(); const out = [];
  try {
    const { page } = await E.newPage('ipad');
    await page.addInitScript(() => {
      const o = window.requestAnimationFrame.bind(window); window.__raf = 0;
      window.requestAnimationFrame = cb => o(t => { const s = performance.now(); try { cb(t); } finally { window.__raf += performance.now() - s; } });
    });
    const cdp = await page.context().newCDPSession(page);
    await H.login(page, E.url, T); await page.waitForSelector('[data-prof="FX-T01"]');
    await page.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-003']), { sid: 'go', notesKey: 'b48', backLabel: 'Back' }));
    await page.waitForSelector('#scr-test.going #go-show'); await waitMath(page);
    await page.evaluate(() => { const p = document.querySelector('#tmain .q.on .q-pass'); for (let i = 0; i < 60; i++) { const e = document.createElement('p'); e.textContent = 'Line ' + (i + 1) + ' of a long made-up passage that goes on and on so that the passage pane must scroll a long way down the page.'; p.appendChild(e); } });
    await page.click('#tool-pen'); await sleep(300);
    const SEL = '#tmain .q.on .q-pass canvas.pen-cv';
    const bb = await (await page.$(SEL)).boundingBox();
    const stroke = async (x, y, n) => { await page.mouse.move(bb.x + x, bb.y + y); await page.mouse.down(); for (let i = 1; i <= n; i++) await page.mouse.move(bb.x + x + i * 14, bb.y + y + Math.sin(i / 2) * 10); await page.mouse.up(); };
    let nHL = 0;
    const addStrokes = async (color, n, y0, dy) => { await page.click('#pen-bar [data-pc="' + color + '"]'); for (let k = 0; k < n; k++) await stroke(30 + (k % 3) * 150, y0 + Math.floor(k / 3) * (dy || 12), 8); };
    const measure = async (color) => {
      await page.click('#pen-bar [data-pc="' + color + '"]'); await sleep(200);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const r = await page.evaluate(async ([N, SEL]) => {
        const c = document.querySelector(SEL), b = c.getBoundingClientRect();
        const ev = (type, x, y) => new PointerEvent(type, { pointerId: 7, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: b.left + x, clientY: b.top + y, bubbles: true, cancelable: true });
        const fr = () => new Promise(res => requestAnimationFrame(() => setTimeout(res, 0)));
        c.dispatchEvent(ev('pointerdown', 60, 520)); await fr();
        const ms = [];
        for (let i = 1; i <= N; i++) {
          const r0 = window.__raf, s = performance.now();
          c.dispatchEvent(ev('pointermove', 60 + i * 9, 520 + Math.sin(i / 3) * 30));
          const d = performance.now() - s; await fr();
          const f0 = performance.now(); c.getContext('2d').getImageData(0, 0, 1, 1); const fl = performance.now() - f0;
          ms.push(d + (window.__raf - r0) + fl);
        }
        c.dispatchEvent(ev('pointerup', 60 + N * 9, 520)); await fr();
        ms.sort((a, b) => a - b);
        return { med: ms[Math.floor(N / 2)], p95: ms[Math.floor(N * 0.95) - 1], max: ms[N - 1], px: [c.width, c.height] };
      }, [MOVES, SEL]);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.click('#pen-bar [data-pt="undo"]'); await sleep(200);
      return r;
    };
    await addStrokes('blue', 40, 30, 26);
    for (const want of [0, 10, 40]) {
      if (want > nHL) { await addStrokes('yellow', want - nHL, 40 + nHL / 3 * 12); nHL = want; }
      const ns = await page.evaluate(() => SMLX.penDbg().strokes.length); if (ns !== 40 + nHL) console.log('WARN strokes on the page: ' + ns + ' (want ' + (40 + nHL) + ')');
      for (const tool of ['blue', 'yellow']) {
        const r = await measure(tool);
        const row = { hl: nHL, pen: 40, drawing: tool === 'blue' ? 'pen' : 'highlighter', med: +r.med.toFixed(1), p95: +r.p95.toFixed(1), max: +r.max.toFixed(1), canvas: r.px.join('×') }; out.push(row); console.log('ROW ' + (process.argv[2] || '') + ' ' + JSON.stringify(row));
      }
    }
  } catch (e) { console.error(e); }
  console.log(JSON.stringify({ label: process.argv[2] || '', rows: out }));
  await E.close(); process.exit(0);
})();
