// SVL #38 part 1 (SML #128, Math Gym #85 "FIX FOR ALL APPS"):
//  - the highlighter = one even stroke: a stroke crossing itself / going back and forth keeps one colour; a second stroke on top
//    still darkens; ink stays on top; Undo / Redo unchanged; each stroke blended once (the same on every browser, iPad Safari too);
//    the same pen code serves go-over, Present and the student screens (checked on go-over + the student's session);
//  - the student's pick for the teacher kept in the script cache AND the script properties (survives a cache wipe), the newer
//    copy wins, End deletes both.
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';

console.log('[server: the teacher sees the pick after a cache wipe]');
{
  const { makeGas } = require('./server');
  const G = makeGas();
  G.fresh(); const SC = G.call('createStudent', [T, 'Pick Kid (test)', []]).student_code;
  G.fresh(); const sid = G.call('pwtStart', [T, SC, ['*'], 'M']).session_id;
  G.fresh(); G.call('pwtAssign', [T, sid, { code: G.ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
  G.fresh(); const q = G.call('pwtOpen', [SC, sid]).questions[0].qid;
  G.fresh(); G.call('pwtTyping', [SC, sid, q, 'C']);
  const k = 'pwt_typing_' + sid;
  check(G.cache.has(k) && /"v":"C"/.test(G.props[k] || ''), 'the pick goes to the script cache AND the script properties (one small key per session)');
  G.cache.delete(k);                                                   // Google evicts the small key (big snapshots push it out)
  G.fresh(); const L = JSON.stringify(G.call('pwtLive', [T, sid, 'control', []]));
  check(/"typing":"C"/.test(L), 'cache wiped → the teacher\'s Refresh still shows "Now: C" (from the script properties)');
  G.fresh(); const P = JSON.stringify(G.call('pwtLive', [T, sid, 'present', []]));
  check(/"typing":"C"/.test(P), 'Present too');
  G.fresh(); G.call('pwtTyping', [SC, sid, q, 'D']);
  G.props[k] = JSON.stringify({ code: SC, qid: q, v: 'B', at: 1 });  // an older copy in the properties
  G.fresh(); const L2 = JSON.stringify(G.call('pwtLive', [T, sid, 'control', []]));
  check(/"typing":"D"/.test(L2), 'the newer of the two copies wins (cache D, older properties B → D)');
  G.cache.delete(k); G.props[k] = JSON.stringify({ code: SC, qid: q, v: 'A', at: Date.now() + 5000 });
  G.fresh(); const L3 = JSON.stringify(G.call('pwtLive', [T, sid, 'control', []]));
  check(/"typing":"A"/.test(L3), 'only the properties copy → it is used');
  const rows0 = G.table('Teacher_Sessions').length + G.table('Responses').length;
  G.fresh(); G.call('pwtTyping', [SC, sid, q, 'B']);
  check(G.table('Teacher_Sessions').length + G.table('Responses').length === rows0, 'pwtTyping never writes the Sheet');
  G.fresh(); G.call('pwtEnd', [T, sid]);
  check(!(k in G.props) && !G.cache.has(k), 'End → the kept pick is deleted (cache + properties)');
}

(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    console.log('[highlighter = one even stroke]');
    const run = async (page, where) => {
      const cv = '#tmain canvas.pen-cv';
      const b = await (await page.$(cv)).boundingBox(), sx = Math.min(1, b.width / 560);
      const X = x => Math.round(x * sx);
      const px = (x, y) => page.$eval(cv, (c, [x, y]) => { const r = window.devicePixelRatio || 1; return Array.from(c.getContext('2d').getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data); }, [X(x), y]);
      await page.click('#pen-bar [data-pc="yellow"]');
      await page.mouse.move(b.x + X(150), b.y + 300); await page.mouse.down();
      for (const [x, y] of [[450, 300], [150, 302], [450, 300], [500, 250], [480, 380], [420, 300], [350, 300]]) await page.mouse.move(b.x + X(x), b.y + y, { steps: 6 });
      await page.mouse.up(); await sleep(150);
      const once = await px(475, 275), many = await px(300, 300), cross = await px(440, 300);
      check(once[3] > 40 && once[3] < 140 && Math.abs(many[3] - once[3]) <= 2 && Math.abs(cross[3] - once[3]) <= 2,
        where + ': one stroke going back and forth / crossing itself → one even colour (alpha ' + once[3] + ' / ' + many[3] + ' / ' + cross[3] + ')');
      await shot(page, 'hl38_' + where.replace(/\W+/g, '_') + '_one_stroke');
      await page.mouse.move(b.x + X(300), b.y + 220); await page.mouse.down(); await page.mouse.move(b.x + X(300), b.y + 380, { steps: 8 }); await page.mouse.up(); await sleep(150);
      const two = await px(300, 300), side = await px(300, 230);
      check(two[3] > once[3] + 20 && Math.abs(side[3] - once[3]) <= 2, where + ': a second stroke on top still darkens (alpha ' + once[3] + ' → ' + two[3] + '); alone the same (' + side[3] + ')');
      const blends = await page.evaluate(() => { let n = 0; const P = CanvasRenderingContext2D.prototype, d0 = P.drawImage;
        P.drawImage = function (img) { if (img instanceof HTMLCanvasElement && this.globalAlpha < 0.5) n++; return d0.apply(this, arguments); };
        document.querySelector('#pen-bar [data-pc="yellow"]').click(); P.drawImage = d0; return n; });
      check(blends === 2, where + ': each highlighter stroke drawn solid off-screen, blended ONCE with its alpha (' + blends + ' blends for 2 strokes)');
      await page.click('#pen-bar [data-pc="black"]'); await page.mouse.move(b.x + X(140), b.y + 300); await page.mouse.down(); await page.mouse.move(b.x + X(520), b.y + 300, { steps: 10 }); await page.mouse.up(); await sleep(100);
      const ink = await px(250, 300);
      check(ink[3] === 255 && ink[0] < 60, where + ': black ink over the highlighter stays dark and solid (' + ink.join(',') + ')');
      await page.click('#pen-bar [data-pt="undo"]'); await sleep(100); await page.click('#pen-bar [data-pt="undo"]'); await sleep(100);
      const u = await px(300, 300);
      await page.click('#pen-bar [data-pt="redo"]'); await sleep(100);
      const rd = await px(300, 300);
      check(Math.abs(u[3] - once[3]) <= 2 && Math.abs(rd[3] - two[3]) <= 2, where + ': Undo ×2 → back to one stroke (' + u[3] + '); Redo → the second stroke again (' + rd[3] + ')');
    };
    {
      const { page, ctx } = await E.newPage('desktop1280'); watch(page);
      await H.login(page, E.url, T); await page.waitForSelector('[data-prof="FX-T01"]');
      await page.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-003', 'FX1-001']), { sid: 'go', notesKey: 'h38', backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }));
      await page.waitForSelector('#scr-test.going #go-show'); await waitMath(page); await sleep(300);
      await page.click('#tool-pen'); await sleep(150);
      await run(page, 'go-over (laptop)');
      await ctx.close();
    }
    {
      G().fresh(); const SC = G().call('createStudent', [T, 'Hl Kid (test)', []]).student_code;
      G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
      G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
      const { page, ctx } = await E.newPage('ipad'); watch(page);
      await H.login(page, E.url, SC); await page.waitForSelector('#pwt-card'); await page.tap('#pwt-go'); await page.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(page); await sleep(300);
      await page.click('#tool-pen'); await sleep(150);
      await run(page, 'student session (iPad)');
      await ctx.close();
      G().fresh(); G().call('pwtEnd', [T, sid]);
    }
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
