// SVL #38 part 4 (SML #127, from Math Gym v0.16.0 #68) the new figure zoom:
//  tap a figure → full screen as big as the screen allows (whole figure on screen), double-tap ×2.5, wheel / pinch more, drag,
//  × and Esc close; a small zoom icon on each figure sits ABOVE the pen layer: with the pen on, the Pencil draws on the figure and
//  the icon opens it (no ink); a figure inside an answer choice: the tap picks the choice (no zoom); SVL's readable size (#14/#28)
//  kept (fig14 checks the sizes); a wide table (like a PDF scan, 701 px) at full screen on an iPad-size viewport.
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9', QID = 'FX1-007', W = 528;
(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    console.log('[student iPad: Practice with teacher, a CB table above the passage]');
    G().fresh(); const SC = G().call('createStudent', [T, 'Zoom Kid (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === QID).code }]);
    const { page: s } = await E.newPage('ipad'); watch(s);
    await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.tap('#pwt-go'); await s.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(s);
    await s.waitForFunction(() => { const i = document.querySelector('#scr-test .q.on .q-fig img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 });
    const fz = await s.$eval('#scr-test .q.on .q-fig', e => { const b = e.querySelector('.fz-btn'), i = e.querySelector('img'); const rb = b && b.getBoundingClientRect(), ri = i.getBoundingClientRect();
      return { btn: !!b, lab: b ? b.getAttribute('aria-label') : '', corner: !!b && Math.abs(rb.right - (ri.right - 4)) < 3 && Math.abs(rb.top - (ri.top + 4)) < 3, w: Math.round(ri.width) }; });
    check(fz.btn && fz.lab === 'Zoom the figure' && fz.corner, 'the figure has a small zoom icon ("Zoom the figure") on its top-right corner');
    check(fz.w >= Math.round(W * 0.83) - 1 && fz.w <= W + 1, 'SVL readable size kept: shown ' + fz.w + ' px (≥ 83 % of ' + W + ')');
    await s.click('#scr-test .q.on .q-fig img'); await s.waitForSelector('#figz.on', { timeout: 3000 }); await sleep(150);
    const fv = await s.$eval('#figz', e => { const i = e.querySelector('img'), r = i.getBoundingClientRect(); return { src: i.getAttribute('src'), x: !!e.querySelector('#figz-x'), tip: e.querySelector('.figz-tip').textContent, w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; });
    const src0 = await s.$eval('#scr-test .q.on .q-fig img', e => e.getAttribute('src'));
    check(fv.src === src0 && fv.x && /Pinch or double-tap/.test(fv.tip) && fv.w > W && fv.w <= fv.vw && fv.h < fv.vh, 'tap → full screen, ' + fv.w + '×' + fv.h + ' px (bigger than on the page, all on screen), ×, "Pinch or double-tap to zoom · drag to move"');
    await shot(s, 'figz38_full_screen_ipad');
    const box = await (await s.$('#figz-img')).boundingBox();
    await s.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await sleep(80); await s.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await sleep(150);
    check(/scale\(2\.5\)/.test(await s.$eval('#figz-img', e => e.style.transform)), 'double-tap → zoomed in (×2.5)');
    await s.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await s.mouse.wheel(0, -200); await sleep(100);
    check(/scale\(2\.8/.test(await s.$eval('#figz-img', e => e.style.transform)), 'wheel / pinch → more zoom');
    await sleep(400);                                                   // not a double-tap
    await s.mouse.down(); await s.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2 - 40, { steps: 5 }); await s.mouse.up(); await sleep(80);
    check(/translate\(-1[0-9]{2}(\.\d+)?px, -[0-9.]+px\) scale\(2\.8/.test(await s.$eval('#figz-img', e => e.style.transform)), 'drag → the zoomed figure moves');
    await shot(s, 'figz38_zoomed_ipad');
    await s.click('#figz-x'); await sleep(150);
    check(!(await s.$('#figz.on')), '× closes it');
    await s.click('#scr-test .q.on .fz-btn'); await s.waitForSelector('#figz.on'); await s.keyboard.press('Escape'); await sleep(100);
    check(!(await s.$('#figz.on')), 'the icon opens it too; Esc closes it');
    // pen on: the Pencil draws on the figure; the icon (above the pen layer) opens it
    await s.click('#tool-pen'); await sleep(150);
    const ink = () => s.$eval('#tmain .q.on .q-pass canvas.pen-cv', c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
    const fb = await (await s.$('#scr-test .q.on .q-fig img')).boundingBox();
    await s.mouse.move(fb.x + 40, fb.y + 40); await s.mouse.down(); for (let i = 1; i <= 8; i++) await s.mouse.move(fb.x + 40 + i * 12, fb.y + 40 + i * 5); await s.mouse.up(); await sleep(150);
    check(await ink() > 30 && !(await s.$('#figz.on')), 'pen on: drawing on the figure draws (no zoom opens)');
    const top = await s.evaluate(() => { const b = document.querySelector('#scr-test .q.on .fz-btn').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return e && (e.classList.contains('fz-btn') || !!e.closest('.fz-btn')); });
    check(top, 'pen on: the zoom icon sits above the pen layer');
    const i0 = await ink(); await s.click('#scr-test .q.on .fz-btn'); await s.waitForSelector('#figz.on', { timeout: 3000 });
    check(await ink() === i0, 'pen on: the zoom icon opens the figure and draws nothing');
    await s.click('#figz-x'); await s.click('#tool-pen'); await sleep(100);
    // a figure inside an answer choice: the tap picks the choice
    await s.evaluate(src => { const c = document.querySelector('#scr-test .q.on .ch-row[data-l="B"] .ctext') || document.querySelector('#scr-test .q.on .ch-row[data-l="B"] .ch');
      c.insertAdjacentHTML('beforeend', SMLX.figHtml({ position: 'in_choice', choice: 'B', fid: 'tst', src, alt: 'Choice figure', width: 120 })); }, src0);
    check(!(await s.$('#scr-test .q.on .ch-row[data-l="B"] .fz-btn')), 'a figure inside a choice has no zoom icon');
    await s.click('#scr-test .q.on .ch-row[data-l="B"] .q-fig img'); await sleep(200);
    check(!(await s.$('#figz.on')) && await s.$eval('#scr-test .q.on .ch-row[data-l="B"] .ch', e => e.classList.contains('sel')), 'tapping it picks choice B (no zoom)');
    await s.context().close();

    console.log('[a wide table (PDF-scan size) at full screen, iPad both ways + phone]');
    for (const dev of ['ipad', 'ipad-portrait', 'phone']) {
      const { page, ctx } = await E.newPage(dev); watch(page);
      await H.login(page, E.url, T); await page.waitForSelector('#t-students');
      await page.evaluate(qid => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, [qid]), { sid: 'go', notesKey: 'z' + qid, backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }), QID);
      await page.waitForSelector('#scr-test.going .q.on .q-pass img[src]', { timeout: 15000 });
      await page.evaluate(() => { const f = document.querySelector('#scr-test .q.on .q-figin'); f.style.width = '701px'; f.style.minWidth = '582px'; });   // the size a PDF crop of 526 pt gets (#28)
      await sleep(100);
      const inl = await page.$eval('#scr-test .q.on .q-fig', e => { const fb = e.getBoundingClientRect(), bb = e.querySelector('.fz-btn').getBoundingClientRect(), hit = document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height / 2);
        return { w: Math.round(e.querySelector('img').getBoundingClientRect().width), box: e.clientWidth, sc: e.scrollWidth > e.clientWidth + 1, page: document.documentElement.scrollWidth <= innerWidth + 1,
                 icon: bb.right <= fb.right + 1 && bb.left >= fb.left && !!hit && !!hit.closest('.fz-btn') }; });
      check(inl.icon, dev + ': the zoom icon is on screen and tappable even when the wide table makes its box scroll');
      await page.click('#scr-test .q.on .fz-btn'); await page.waitForSelector('#figz.on'); await sleep(150);
      const z = await page.evaluate(() => { const r = document.querySelector('#figz-img').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; });
      check(inl.w >= 581 && (inl.sc || inl.w <= inl.box) && z.w >= Math.min(inl.w, z.vw * 0.9) && z.w <= z.vw && z.h <= z.vh,
        dev + ': on the page ' + inl.w + ' px' + (inl.sc ? ' (box scrolls)' : '') + '; full screen ' + z.w + '×' + z.h + ' (screen ' + z.vw + '×' + z.vh + '), whole table on screen');
      await shot(page, 'figz38_wide_table_' + dev);
      await ctx.close();
    }
    G().fresh(); G().call('pwtEnd', [T, sid]);
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
