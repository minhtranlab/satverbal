// SVL #31 D (Minh 03/12 21:27–21:28): zoom on every screen. Students = exactly like Bluebook (More → Zoom In / Zoom Out / Reset
// Zoom, no new buttons) in Home sets, Practise with teacher and their review; passage + question + choices + figures scale
// together; the level is remembered on that device. Teacher = A− · % · A+ as VISIBLE buttons on Present, Control and the
// teacher's go-over (never in a menu), each remembered on the device. Made-up fixtures only.
const H = require('./h'); const { check, sleep, shot } = H;
const T = 'TEACH-FX-9';
const zOf = pg => pg.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1);
const sizes = pg => pg.evaluate(() => { const on = document.querySelector('#qwrap .q.on'), r = e => e ? Math.round(e.getBoundingClientRect().height) : 0;
  return { pass: r(on.querySelector('.q-pass p')), ch: r(on.querySelector('.ch-row')), fig: r(on.querySelector('.q-fig img')) }; });
(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  try {
    G().fresh(); const SC = G().call('createStudent', [T, 'Zoom Kid (test)', []]).student_code;
    console.log('[student: More → Zoom, a Home set]');
    const { page: s } = await E.newPage('ipad'); let errs = 0; s.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(s, E.url, SC); await s.waitForSelector('#picker .sm-it');
    await s.click('#picker [data-dc="RI"]'); await s.click('#picker [data-k="RI.B"]'); await s.click('#btn-start'); await s.waitForSelector('#btn-begin'); await s.click('#btn-begin');
    await s.waitForSelector('#qwrap .q.on');
    for (let i = 0; i < 3 && !(await s.$('#qwrap .q.on .q-fig img[src]')); i++) { await s.click('#btn-next'); await sleep(300); }
    await s.waitForSelector('#qwrap .q.on .q-fig img[src]', { timeout: 15000 });
    check(!(await s.$('#scr-test .pz')) && !!(await s.$('#more-menu [data-act="zin"]')), 'student: no new zoom buttons — Zoom In / Zoom Out / Reset Zoom stay in More (Bluebook)');
    const s0 = await sizes(s); await shot(s, 'zoom31_student_100');
    for (let i = 0; i < 5; i++) { await s.click('#tool-more'); await s.click('#more-menu [data-act="zin"]'); }
    await sleep(300);
    const z1 = await zOf(s), s1 = await sizes(s);
    check(z1 === 1.5 && s1.pass > s0.pass * 1.3 && s1.ch > s0.ch * 1.3 && s1.fig > s0.fig * 1.3, 'Zoom In ×5 → 150 %: passage, choices and the table grow together (' + JSON.stringify(s0) + ' → ' + JSON.stringify(s1) + ')');
    await shot(s, 'zoom31_student_150');
    check(await s.evaluate(() => localStorage.getItem('svl_zoom')) === '1.5', 'remembered on this device (svl_zoom = 1.5)');
    await s.reload(); await s.waitForSelector('#qwrap .q.on, #picker .sm-it', { timeout: 20000 });
    if (await s.$('#btn-cont')) { await s.click('#btn-cont'); }
    await s.waitForSelector('#qwrap .q.on', { timeout: 20000 }); await sleep(300);
    check(await zOf(s) === 1.5, 'after a reload the set opens at 150 % again');
    await s.click('#tool-more'); await s.click('#more-menu [data-act="zreset"]'); await sleep(200);
    check(await zOf(s) === 1 && await s.evaluate(() => localStorage.getItem('svl_zoom')) === '1', 'Reset Zoom → 100 % (remembered)');
    for (let i = 0; i < 2; i++) { await s.click('#tool-more'); await s.click('#more-menu [data-act="zin"]'); }
    await s.evaluate(() => localStorage.removeItem('tz_active'));

    console.log('[student: Practise with teacher at the same zoom]');
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    await s.reload(); await s.waitForSelector('#pwt-card', { timeout: 20000 }); await s.click('#pwt-go'); await s.waitForSelector('#scr-test.pwt .q.on');
    await sleep(300);
    check(await zOf(s) === 1.2 && !(await s.$('#scr-test .pz')), 'Practise with teacher opens at the device zoom (120 %), zoom still only in More');
    await shot(s, 'zoom31_student_pwt_120');

    console.log('[teacher: go-over, Present, Control]');
    let { page: t } = await E.newPage('ipad'); t.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="FX-T01"]');
    await t.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-007', 'FX1-003']), { sid: 'go', notesKey: 'z31', backLabel: 'Back' }));
    await t.waitForSelector('#scr-test.going .q.on .q-pass img[src]', { timeout: 15000 });
    const vis = await t.evaluate(() => { const a = document.querySelector('#fb-go #pz-out'), b = document.querySelector('#fb-go #pz-in'), v = document.querySelector('#fb-go #pz-v');
      return !!(a && b && v && a.getClientRects().length && b.getClientRects().length && !a.closest('#more-menu')) && v.textContent; });
    check(vis === '100%', 'teacher go-over: A− · 100% · A+ visible in the bottom bar (not in a menu)');
    check(await zOf(t) === 1, 'the teacher go-over does not take the student\'s zoom of this device (own setting)');
    await shot(t, 'zoom31_goover_100');
    for (let i = 0; i < 5; i++) await t.click('#pz-in');
    await sleep(300);
    check(await zOf(t) === 1.5 && await t.$eval('#pz-v', e => e.textContent) === '150%' && await t.evaluate(() => localStorage.getItem('svl_go_zoom')) === '1.5', 'A+ ×5 → 150 %, "150%" shown, remembered (svl_go_zoom)');
    await shot(t, 'zoom31_goover_150');
    await t.click('#btn-next'); await sleep(400);
    check(await zOf(t) === 1.5 && await t.$eval('#pz-v', e => e.textContent) === '150%', 'next question: still 150 %');
    await t.click('#btn-view-back').catch(() => {}); await sleep(300);
    await t.evaluate(() => SMLX.goOver(SMLX.call('goOverData', SMLX.A.code, ['FX1-001']), { sid: 'go', notesKey: 'z31b', backLabel: 'Back' }));
    await t.waitForSelector('#scr-test.going .q.on', { timeout: 15000 }); await sleep(300);
    check(await zOf(t) === 1.5, 'go-over opened again → 150 % (this device)');
    await t.click('#btn-view-back').catch(() => {}); await sleep(300);
    // Present
    await t.close(); const t2 = (await E.newPage('ipad')).page; t2.on('pageerror', e => { errs++; console.error(e.message); }); t = t2;
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
    await t.waitForSelector('#t-p-pres'); await t.click('#t-p-pres'); await t.waitForSelector('#scr-test.going.present #pz-in', { timeout: 15000 }); await sleep(400);
    const pz0 = await t.$eval('#pz-v', e => e.textContent);
    await t.click('#pz-in'); await sleep(200);
    check(/%$/.test(pz0) && await t.$eval('#pz-v', e => e.textContent) === Math.round((parseInt(pz0) + 10)) + '%', 'Present: A− · ' + pz0 + ' · A+ visible; A+ → ' + await t.$eval('#pz-v', e => e.textContent));
    for (let i = 0; i < 4; i++) await t.click('#pz-in');
    await sleep(300); await shot(t, 'zoom31_present_150');
    await t.click('#gl-ref').catch(() => {}); await sleep(200);
    // Control (phone)
    const { page: c } = await E.newPage('phone'); c.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(c, E.url, T); await c.waitForSelector('[data-prof="' + SC + '"]'); await c.$eval('[data-prof="' + SC + '"]', e => e.click());
    await c.waitForSelector('#t-p-ctl'); await c.click('#t-p-ctl'); await c.waitForSelector('#pc-key', { timeout: 15000 });
    const cv = await c.evaluate(() => { const a = document.querySelector('.pc-top #pcz-out'), b = document.querySelector('.pc-top #pcz-in'); return !!(a && b && a.getClientRects().length && b.getClientRects().length) && document.querySelector('#pcz-v').textContent; });
    check(cv === '100%', 'Control: A− · 100% · A+ visible in its top bar');
    const k0 = await c.$eval('#pc-key', e => e.getBoundingClientRect().height);
    for (let i = 0; i < 5; i++) await c.click('#pcz-in');
    await sleep(300);
    const k1 = await c.$eval('#pc-key', e => e.getBoundingClientRect().height);
    check(k1 > k0 * 1.3 && await c.$eval('#pcz-v', e => e.textContent) === '150%' && await c.evaluate(() => localStorage.getItem('svl_ctl_zoom')) === '1.5', 'Control A+ ×5 → 150 %: the key card grows (' + Math.round(k0) + ' → ' + Math.round(k1) + ' px), remembered');
    const side = await c.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    await shot(c, 'zoom31_control_150');
    await c.click('#pc-ref'); await sleep(500);
    check(await c.$eval('#pcz-v', e => e.textContent) === '150%', 'after Refresh: still 150 %' + (side ? '' : ' (note: the page scrolls sideways at 150 %)'));
    check(errs === 0, 'no page errors');
    G().fresh(); G().call('pwtEnd', [T, sid]);
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
