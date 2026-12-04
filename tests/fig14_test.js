// SVL #14 (v0.2.2): College Board tables / graphs sit ABOVE the passage (figures[].position "before_passage").
// They are shown at a readable size (CB crop width in pt × 96/72 = its printed size; never below 83 % of that — the figure
// box scrolls sideways instead), with alt text, tap / click → full-size view. Checked in practice, review, Fix, the teacher's
// go-over, Present and the Control "Question" box, on desktop, iPad (both ways) and a phone. Made-up fixture FX1-007 only.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, shot } = H;
const T = 'TEACH-FX-9', QID = 'FX1-007', W = 528, MINW = Math.round(W * 0.83);

console.log('[server: what the browser gets for a CB figure]');
{
  const G = makeGas(), C = G.ctx;
  const q = C.libQuestions_([QID])[0], o = C.clientQuestion_(q, true), f = o.figures[0];
  check(f.position === 'before_passage' && f.width === W, 'before_passage, width 396 pt → ' + f.width + ' px (printed size)');
  check(Object.keys(f).sort().join() === 'alt,caption,fid,position,src,width' && /^data:image\/png;base64,/.test(f.src), 'figure fields: src, alt, position, width, caption (+ fid) only — no kind / crop / file / drive_id');
  check(/^Table titled/.test(f.alt), 'alt text = kind + title (' + f.alt.slice(0, 40) + '…)');
  const fx3 = C.clientQuestion_(C.libQuestions_(['FX1-003'])[0], false).figures[0];
  check(fx3.width === 320 && fx3.position === 'before_stem', 'an older figure (px, no crop) keeps its width: ' + fx3.width);
  check(C.figWidth_({ width: null, source_crop: { page: 7, bbox_pt: [40, 60, 566, 130] } }) === 701 && C.figWidth_({ width: null }) === null, 'SVL #28: a PDF crop with no width → its box (526 pt) × 4/3 = 701 px; nothing known → none');
  check(C.figWidth_({ width: null, source_crop: { page: 7, bbox_px: [8, 88, 690, 450] } }) === 682, 'SVL #37: a wave-2 screenshot crop (bbox_px, 682 px wide) → shown at its own 682 px');
  check(C.figWidth_({ width: 400, source_crop: { how: 're-cropped', image_px: [492, 494], before: { bbox_px: [10, 10, 105, 300] } } }) === 400
        && C.figWidth_({ width: 400, source_crop: { bbox_px: [10, 10, 105, 300] } }) === 400, 'SVL #52: a re-cropped figure with `width` 400 → 400 px (the old 95 px crop, top level or under source_crop.before, is ignored)');
  check(C.figWidth_({ width: null, source_crop: { how: 're-cropped', image_px: [492, 494], before: { bbox_px: [10, 10, 105, 300] } } }) === null, 'SVL #52: no `width` and only an old crop under source_crop.before → no width (the readable-size rule)');
}

async function figCheck(page, scope, label, dev) {
  const r = await page.evaluate(([scope, qid]) => {
    const box = document.querySelector(scope); if (!box) return null;
    const img = box.querySelector('img[data-fid="' + qid + '#0"], .pc-fig img');
    if (!img) return { none: true };
    const fig = img.closest('.q-fig, .pc-fig'), pass = img.closest('.q-pass, .pc-pass');
    const first = pass && [...pass.children][0] === fig;
    return { w: img.getBoundingClientRect().width, alt: img.getAttribute('alt'), src: !!img.getAttribute('src'), inPass: !!pass, first,
             scroll: fig.scrollWidth > fig.clientWidth + 1, figW: fig.clientWidth, side: fig.getBoundingClientRect().right <= window.innerWidth + 1 && (document.documentElement.scrollWidth <= window.innerWidth + 1 || !!document.querySelector('#go-drawer')) };   // the go-over drawer waits off-screen (engine, not the figure)
  }, [scope, QID]);
  if (!r || r.none) { check(false, dev + ' ' + label + ': figure not found'); return r; }
  check(r.inPass && r.first, dev + ' ' + label + ': the table is the first thing in the passage pane');
  check(r.src && /^Table titled/.test(r.alt || ''), dev + ' ' + label + ': image loaded, alt text');
  check(r.w >= MINW - 1 && r.w <= W + 1, dev + ' ' + label + ': shown ' + Math.round(r.w) + ' px (≥ ' + MINW + ', ≤ ' + W + ')' + (r.scroll ? ' — box scrolls sideways (' + r.figW + ' px wide)' : ''));
  check(r.side, dev + ' ' + label + ': the figure box stays inside the screen (the page never scrolls sideways)');
  return r;
}

(async () => {
  const E = await H.setup();
  try {
    for (const dev of ['desktop1280', 'ipad', 'ipad-portrait', 'phone']) {
      console.log('[' + dev + ': practice]');
      const { page } = await E.newPage(dev); let errs = 0; page.on('pageerror', () => errs++);
      E.st.gas.fresh(); const SC = E.st.gas.call('createStudent', [T, 'Fig ' + dev + ' (test)', []]).student_code;
      await H.login(page, E.url, SC); await page.waitForSelector('#picker .sm-it');
      await page.click('#picker [data-dc="RI"]'); await page.click('#picker [data-k="RI.B"]'); await page.click('#btn-start'); await page.waitForSelector('#btn-begin'); await page.click('#btn-begin');
      await page.waitForSelector('#qwrap .q.on');
      for (let i = 0; i < 3 && !(await page.$('#qwrap .q.on[data-qid="' + QID + '"]')); i++) { await page.click('#btn-next'); await sleep(250); }
      await page.waitForSelector('#qwrap .q.on[data-qid="' + QID + '"] .q-pass img[src]', { timeout: 15000 });
      await figCheck(page, '#qwrap .q.on', 'practice', dev);
      await shot(page, 'fig14_practice_' + dev);
      // SVL #38 (SML #127): full screen, as big as the screen allows (the whole figure on screen; pinch / double-tap for more)
      await page.click('#qwrap .q.on .q-fig img'); await page.waitForSelector('#figz.on #figz-img[src]'); await sleep(150);
      const zz = await page.evaluate(() => { const r = document.querySelector('#figz-img').getBoundingClientRect(); return { w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; });
      check(zz.w >= Math.min(W, zz.vw * 0.9) && zz.w <= zz.vw + 1 && zz.h <= zz.vh, dev + ': tap the table → full screen, ' + Math.round(zz.w) + ' px wide (screen ' + zz.vw + '), whole figure on screen');
      await shot(page, 'fig14_zoom_' + dev);
      await page.click('#figz-x'); check(!(await page.$('#figz.on')), dev + ': × closes it');
      if (dev === 'desktop1280') { await page.click('#qwrap .q.on .q-fig img'); await page.waitForSelector('#figz.on'); await page.keyboard.press('Escape'); check(!(await page.$('#figz.on')), 'Esc closes it'); }
      check(errs === 0, dev + ': no page errors');
      await page.close();
    }
    console.log('[teacher: go-over, Present, Control]');
    for (const dev of ['desktop1280', 'phone']) {
      const { page: tp } = await E.newPage(dev);
      await H.login(tp, E.url, T); await tp.waitForSelector('#t-students');
      await tp.evaluate(qid => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, [qid]), { sid: 'go', notesKey: 'x', backLabel: 'Back' }), QID);
      await tp.waitForSelector('#scr-test.going .q.on .q-pass img[src]', { timeout: 15000 });
      await figCheck(tp, '#scr-test.going .q.on', 'go-over', dev);
      await shot(tp, 'fig14_goover_' + dev);
      await tp.close();
    }
    {
      // Control "Question" box (the teacher's phone) — the same renderer the Control page uses (pcQHtml via questionPanel data)
      const G = E.st.gas; G.fresh();
      const qp = G.call('questionPanel', [T, QID]);
      const q = qp.question || qp.q || qp;
      check(q && q.figures && q.figures[0].position === 'before_passage' && q.figures[0].width === W, 'questionPanel (Control / Present): the figure with its readable width');
    }
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(H.summary() ? 1 : 0);
})();
