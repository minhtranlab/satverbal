// SVL #38 part 2 (SML #127 + #128, from Math Gym #13) Snapshot: a camera tool on the teacher go-over, Present, the student's
// Practise-with-teacher screen and the student's normal Practice and Fix (NOT the read-only Review). html2canvas 1.4.1 on first
// use; Download / Share / iPad press-and-hold tip; no key unless Show answer showed it.
// Verbal: the picture holds the WHOLE passage + the whole question even when the panes scroll (a long passage, scrolled to the
// middle), and the ink; side by side (iPad / laptop) and one column (phone).
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';

console.log('[server: which screens carry Snapshot]');
{
  const { makeGas } = require('./server');
  const G = makeGas();
  const a = G.call('startPractice', ['FX-T01', 'RX.B', 5]); G.fresh();
  const s1 = G.call('getSet', ['FX-T01', a.set_id, {}]); G.fresh();
  G.call('submit', ['FX-T01', a.set_id, { state: { parts: { P: { ans: {}, cur: 0 } } }, events: [], ev_from: 0, copy: s1.copy }]); G.fresh();
  const fx = G.call('getFix', ['FX-T01', a.set_id]); G.fresh();
  const rv = G.call('getReview', ['FX-T01', a.set_id]);
  check(s1.profile.snap === true && fx.snap === true && !rv.snap, 'a practice set (untimed) and its Fix carry snap; the read-only Review does not');
}

(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  const vis = pg => pg.evaluate(() => { const b = document.querySelector('#tool-snap'); return !!b && getComputedStyle(b).display !== 'none' && b.offsetParent !== null; });
  // a long passage (scrolls in its pane) with coloured marks at its start and end + a mark at the end of the question pane
  const longPassage = pg => pg.evaluate(() => {
    const q = document.querySelector('#tmain .q.on'), pass = q.querySelector('.q-pass'), side = q.querySelector('.q-side') || q;
    const mark = (c, id) => '<span id="' + id + '" style="display:inline-block;width:70px;height:22px;background:' + c + '"></span>';
    const p0 = document.createElement('p'); p0.innerHTML = mark('#ff8800', 'mk-top') + ' The start of a very long passage.'; (pass || q).insertBefore(p0, (pass || q).firstChild);
    for (let i = 0; i < 40; i++) { const p = document.createElement('p'); p.textContent = 'Line ' + (i + 1) + ' of a long made-up passage that goes on and on so the pane has to scroll to show it all.'; (pass || q).appendChild(p); }
    const pe = document.createElement('p'); pe.innerHTML = mark('#ff0000', 'mk-end') + ' The end of the passage.'; (pass || q).appendChild(pe);
    const se = document.createElement('div'); se.className = 'mk-side'; se.innerHTML = mark('#8a00ff', 'mk-side'); side.appendChild(se);
    if (pass) pass.scrollTop = Math.round(pass.scrollHeight / 2);         // scrolled to the middle on purpose
    return { passH: pass ? pass.scrollHeight : 0, passC: pass ? pass.clientHeight : 0 };
  });
  const snapOk = async pg => {
    await pg.click('#tool-snap'); await pg.waitForSelector('#snap.on', { timeout: 20000 });
    return pg.evaluate(() => new Promise(res => {
      const im = document.querySelector('#snap-img'), dl = document.querySelector('#snap-dl');
      const go = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width; let blue = 0; const at = { o: -1, r: -1, v: -1 };
        for (let i = 0; i < d.length; i += 4) {
          const R = d[i], Gg = d[i + 1], B = d[i + 2], y = Math.floor(i / 4 / W);
          if (R < 80 && Gg > 70 && Gg < 130 && B > 180) blue++;
          if (R > 240 && Gg > 120 && Gg < 150 && B < 20 && at.o < 0) at.o = y;
          if (R > 240 && Gg < 15 && B < 15) at.r = y;
          if (R > 120 && R < 150 && Gg < 15 && B > 240) at.v = y;
        }
        res({ png: /^data:image\/png/.test(im.src), w: im.naturalWidth, h: im.naturalHeight, blue, at, dl: dl.getAttribute('download'), href: /^data:image\/png/.test(dl.getAttribute('href') || ''),
              tip: document.querySelector('.snap-tip').textContent, last: SMLX.snapLast() }); };
      im.complete && im.naturalWidth ? go() : (im.onload = go);
    }));
  };
  const ink = async (pg, sel) => {                                       // a blue stroke on the first pane
    await pg.click('#tool-pen'); await sleep(120); await pg.click('#pen-bar [data-pc="blue"]').catch(() => {});
    const b = await (await pg.$(sel)).boundingBox(); const y0 = Math.max(b.y + 10, 0) + 120;
    await pg.mouse.move(b.x + 60, y0); await pg.mouse.down(); for (let i = 1; i <= 10; i++) await pg.mouse.move(b.x + 60 + i * 15, y0 + i * 3); await pg.mouse.up(); await sleep(150);
    await pg.click('#tool-pen'); await sleep(80);
  };
  try {
    G().fresh(); const SC = G().call('createStudent', [T, 'Snap Kid (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
    // ---------- student, Practise with teacher (iPad): long passage, scrolled, ink ----------
    console.log('[student Practise with teacher, iPad: the whole passage + question + ink]');
    const { page: s } = await E.newPage('ipad'); watch(s);
    await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.tap('#pwt-go'); await s.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(s);
    check(await vis(s) && /^Snapshot/.test(await s.$eval('#tool-snap', e => e.getAttribute('title'))), 'Practise with teacher: the Snapshot tool (camera icon) is in the top bar');
    check(!(await s.evaluate(() => !!window.html2canvas)), 'html2canvas is not loaded before the first Snapshot');
    const lp = await longPassage(s);
    check(lp.passH > lp.passC * 2, 'the passage pane scrolls (' + lp.passH + ' px of text in ' + lp.passC + ' px), scrolled to the middle');
    await ink(s, '#tmain .q.on .q-pass');
    const sn = await snapOk(s);
    const sc = sn.w / sn.last.plan.h * 0 + (sn.h / sn.last.plan.h);
    check(sn.png && sn.href && /^question_\d{12}\.png$/.test(sn.dl) && /press and hold/.test(sn.tip), 'Snapshot → a PNG (' + sn.w + '×' + sn.h + '), Download (' + sn.dl + '), "press and hold" tip');
    check(sn.last.plan.two && sn.at.o >= 0 && sn.at.o < 120 * sc && sn.at.r > sn.at.o && sn.at.v > 0, 'side by side: the picture holds the passage from its first line (orange at ' + Math.round(sn.at.o / sc) + ' px) to its last (red at ' + Math.round(sn.at.r / sc) + ' px) and the end of the question pane (violet) — though the pane was scrolled');
    check(sn.last.plan.h >= lp.passH - 60 && sn.last.plan.h < lp.passH + 400, 'picture height ' + sn.last.plan.h + ' px ≈ the whole passage (' + lp.passH + ' px), not the screen (' + lp.passC + ' px), no blank paper below');
    check(sn.blue > 50, 'the ink is in the picture (' + sn.blue + ' blue ink pixels)');
    check(await s.evaluate(() => !!window.html2canvas), 'html2canvas loaded on first use');
    await shot(s, 'snap38_student_pwt_long_passage');
    await s.click('#snap-close'); await sleep(100);
    check(!(await s.$('#snap.on')) && await s.$eval('#tmain .q.on .q-pass', e => e.scrollTop > 0), 'Close closes it; the passage stays where the student was');
    // ---------- Present (teacher iPad): no key before Show answer; zoom kept ----------
    console.log('[teacher Present + go-over]');
    const { page: t } = await E.newPage('ipad'); watch(t);
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
    await t.waitForSelector('#t-p-pres'); await t.click('#t-p-pres'); await t.waitForSelector('#scr-test.going.present #go-show'); await waitMath(t);
    await t.click('#pz-in'); await t.click('#pz-in'); await sleep(200);
    const z1 = await t.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim());
    const keyIn = () => t.evaluate(() => !!document.querySelector('#tmain .rv-key, #tmain .go-key, #tmain .ch-row.key'));
    check(await vis(t) && !(await keyIn()), 'Present: Snapshot there; before Show answer no key mark in the question area');
    const st = await snapOk(t);
    check(st.png && st.w > 800, 'Present: Snapshot works (' + st.w + '×' + st.h + ') — the question area only, no key before Show answer');
    await shot(t, 'snap38_present_snapshot');
    await t.click('#snap-close');
    check(await t.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim()) === z1, 'the Present zoom (' + z1 + ') is back after the snapshot (the picture is taken at 100 %)');
    await t.click('#go-show'); await t.waitForSelector('.go-key');
    await t.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-001', 'FX1-003']), { sid: 'go', notesKey: 't38', backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }));
    await t.waitForSelector('#scr-test.going:not(.present) #go-show'); await waitMath(t);
    check(await vis(t), 'teacher Go over: Snapshot there');
    // ---------- phone: one column ----------
    console.log('[phone: one column]');
    const { page: ph } = await E.newPage('phone'); watch(ph);
    await H.login(ph, E.url, T); await ph.waitForSelector('[data-prof="FX-T01"]');
    await ph.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-003', 'FX1-001']), { sid: 'go', notesKey: 'p38', backLabel: 'Back', back: function () { SMLX.show('scr-teacher'); } }));
    await ph.waitForSelector('#scr-test.going #go-show'); await waitMath(ph); await sleep(200);
    const lpp = await longPassage(ph);
    await ph.evaluate(() => { document.querySelector('#tmain').scrollTop = 400; });
    const sp = await snapOk(ph); const scp = sp.h / sp.last.plan.h;
    check(!sp.last.plan.two && sp.at.o >= 0 && sp.at.o < 200 * scp && sp.at.r > sp.at.o && sp.at.v > sp.at.r, 'phone (one column, page scrolled): passage start → end → the question below it, all in the picture (' + sp.w + '×' + sp.h + ')');
    check(await ph.evaluate(() => { const b = document.querySelector('#tool-snap').getBoundingClientRect(); return b.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), 'phone: the Snapshot tool fits the top bar, no sideways scroll');
    await shot(ph, 'snap38_phone_one_column');
    // ---------- student normal Practice, Fix, Review, home ----------
    console.log('[student Practice / Fix / Review]');
    G().fresh(); G().call('pwtEnd', [T, sid]);
    const { page: p } = await E.newPage('ipad'); watch(p);
    await H.login(p, E.url, 'FX-T01'); await p.waitForSelector('#scr-home'); await sleep(400);
    check(!(await vis(p)), 'student home: no Snapshot');
    await p.click('#picker [data-dc="RX"]'); await p.click('#picker [data-k="RX.B"]'); await p.click('#btn-start'); await p.waitForSelector('#btn-begin'); await p.click('#btn-begin');
    await p.waitForSelector('#scr-test .q.on'); await waitMath(p);
    check(await vis(p), 'a normal Practice set: Snapshot in the top bar');
    const pr = await snapOk(p);
    check(pr.png && pr.w > 800, 'Practice: Snapshot → a PNG (' + pr.w + '×' + pr.h + ')');
    await shot(p, 'snap38_practice_snapshot'); await p.click('#snap-close');
    const setId = await p.evaluate(() => SMLX.A.st.session_id);
    G().fresh(); const s1 = G().call('getSet', ['FX-T01', setId, {}]);
    G().fresh(); G().call('submit', ['FX-T01', setId, { state: { parts: { P: { ans: {}, cur: 0 } } }, events: [], ev_from: 0, copy: s1.copy }]);
    await p.evaluate(id => SMLX.openFix(id), setId);
    await p.waitForSelector('#scr-test.viewing #btn-check', { timeout: 10000 }); await waitMath(p);
    check(await vis(p), 'Fix wrong answers: Snapshot there too');
    await p.evaluate(id => SMLX.openReview(id, false), setId);
    await p.waitForSelector('#scr-test.viewing:not(.fixing) .q.on', { timeout: 10000 }); await sleep(200);
    check(!(await vis(p)), 'the read-only Review: no Snapshot');
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
