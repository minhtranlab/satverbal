// SVL #38 part 3:
//  A. (SML #125) Practice with teacher: the student has the ABC cross-out on every try (first try + after a wrong try), MCQ only;
//     tried-wrong choices stay marked (no Undo on them), the student's own cross-outs are separate and stay after a Check;
//     Present keeps hiding ABC (#119) but shows the student's own cross-outs; normal Fix unchanged (fix47).
//  B. (SML #128) Control in two columns when wide (≥ 900 px: laptop, iPad landscape): question box left (open, passage + question),
//     status / key / Up next / buttons right, full width; phone and iPad portrait one column (question box closed).
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';
(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  let errs = 0; const watch = p => p.on('pageerror', e => { errs++; console.error(e.message); });
  try {
    console.log('[A. the student\'s ABC cross-out on every try; Present shows it]');
    G().fresh(); const SC = G().call('createStudent', [T, 'Cross Kid (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);
    const { page: s } = await E.newPage('ipad'); watch(s);
    await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.tap('#pwt-go'); await s.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(s);
    const q = () => { G().fresh(); return G().table('Teacher_Sessions').find(r => r.session_id === sid).current_qid; };
    const key = String(G().ctx.keyList_(G().ctx.libQuestions_([q()])[0])[0]);
    const vis = sel => s.evaluate(x => { const e = document.querySelector(x); return !!e && getComputedStyle(e).display !== 'none'; }, sel);
    const B = '#scr-test .q.on ';
    check(await vis(B + '.q-elim'), 'first try: the ABC button is there');
    await s.click(B + '.q-elim'); await sleep(150);
    check(await vis(B + '.ch-row[data-l="A"] .strike'), 'ABC on → a cross-out button by each choice');
    const [w1, w2, mine] = ['A', 'B', 'C', 'D'].filter(x => x !== key);
    await s.click(B + '.ch-row[data-l="' + mine + '"] .strike'); await sleep(150);
    check(await s.$eval(B + '.ch-row[data-l="' + mine + '"]', e => e.classList.contains('out')) && await vis(B + '.ch-row[data-l="' + mine + '"] .undo'), 'cross out ' + mine + ' → crossed, Undo shown');
    await s.click(B + '.ch-row[data-l="' + mine + '"] .undo'); await sleep(150);
    check(!(await s.$eval(B + '.ch-row[data-l="' + mine + '"]', e => e.classList.contains('out'))), 'Undo → back');
    await s.click(B + '.ch-row[data-l="' + mine + '"] .strike'); await sleep(150);
    await s.click(B + '.q-elim'); await sleep(100);
    await s.click(B + '.ch-row[data-l="' + w1 + '"] .ch'); await s.click('#btn-check');
    await s.waitForFunction(() => /Not yet/.test(document.querySelector('#view-bar').innerText)); await s.waitForFunction(() => window.SMLX && SMLX.WQ.list.length === 0);
    check(await vis(B + '.q-elim'), 'after a wrong try: the ABC button is still there');
    const st = await s.evaluate(([a, b]) => { const r = L => document.querySelector('#scr-test .q.on .ch-row[data-l="' + L + '"]'); return { triedOut: r(a).classList.contains('tried') && r(a).classList.contains('out'), mine: r(b).classList.contains('out') && !r(b).classList.contains('tried') }; }, [w1, mine]);
    check(st.triedOut && st.mine, 'the wrong try ' + w1 + ' stays marked; the student\'s own cross-out ' + mine + ' stays too (separate)');
    await s.click(B + '.q-elim'); await sleep(150);
    check(!(await vis(B + '.ch-row[data-l="' + w1 + '"] .undo')) && await vis(B + '.ch-row[data-l="' + mine + '"] .undo') && await vis(B + '.ch-row[data-l="' + w2 + '"] .strike'), 'on the retry: no Undo on the tried choice, Undo on the own cross-out, cross-out on the others');
    await s.click(B + '.ch-row[data-l="' + w2 + '"] .strike'); await sleep(1500);
    await shot(s, 'ctl38_student_after_wrong_abc_on');
    G().fresh(); const L = G().call('pwtLive', [T, sid, 'control', []]).live;
    check(L.out === [mine, w2].sort().join(''), 'the cross-outs reach the server with the pick (out = ' + L.out + '), never the Sheet');
    const t = (await E.newPage('ipad')).page; watch(t);
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
    await t.waitForSelector('#t-p-pres'); await t.click('#t-p-pres'); await t.waitForSelector('#scr-test.going #go-show'); await sleep(300);
    const pv = await t.evaluate(([a, b, c]) => { const r = L => document.querySelector('#scr-test .q.on .ch-row[data-l="' + L + '"]'); const qe = document.querySelector('#scr-test .q.on .q-elim');
      return { abc: !!qe && getComputedStyle(qe).display !== 'none', tried: r(a).classList.contains('tried'), m1: r(b).classList.contains('out'), m2: r(c).classList.contains('out') }; }, [w1, mine, w2]);
    check(!pv.abc && pv.tried && pv.m1 && pv.m2, 'Present: no ABC button; the wrong try marked; the student\'s cross-outs (' + mine + ', ' + w2 + ') shown');
    await shot(t, 'ctl38_present_shows_crossouts');
    await s.click(B + '.q-elim'); await s.click(B + '.ch-row[data-l="' + key + '"] .ch'); await s.click('#btn-check'); await s.waitForSelector('#btn-pwt-next'); await s.waitForFunction(() => window.SMLX && SMLX.WQ.list.length === 0);
    check(!(await vis(B + '.q-elim')), 'right → the question is done: no ABC any more');

    console.log('[B. Control in two columns when wide]');
    for (const dev of ['ipad', 'desktop1280', 'ipad-portrait', 'phone']) {
      const { page, ctx } = await E.newPage(dev); watch(page);
      await H.login(page, E.url, T); await page.waitForSelector('[data-prof="' + SC + '"]'); await page.$eval('[data-prof="' + SC + '"]', e => e.click());
      await page.waitForSelector('#t-p-ctl'); await page.click('#t-p-ctl'); await page.waitForSelector('#pc-stat'); await waitMath(page); await sleep(300);
      const R = await page.evaluate(() => {
        const m = document.querySelector('#pc-main'), qb = document.querySelector('#pc-qbox'), st = document.querySelector('#pc-stat'), up = document.querySelector('#pc-up'), end = document.querySelector('#pc-end');
        const r = e => e.getBoundingClientRect();
        return { two: m.classList.contains('pc-2col'), cols: getComputedStyle(m).gridTemplateColumns.split(' ').length, open: qb.open, pass: qb.open && !!qb.querySelector('.pc-qbody') && qb.querySelector('.pc-qbody').innerText.length > 80,
                 qL: r(qb).left, qR: r(qb).right, sL: r(st).left, uL: up ? r(up).left : -1, eL: end ? r(end).left : -1, mW: r(m).width, vw: innerWidth, wide: document.documentElement.scrollWidth - innerWidth };
      });
      if (dev === 'ipad' || dev === 'desktop1280') {
        check(R.two && R.cols === 2 && R.open && R.pass && R.sL > R.qR && R.uL > R.qR && R.eL > R.qR && R.mW > R.vw * 0.85 && R.wide <= 0,
          dev + ' (' + R.vw + ' px): two columns — question box left (open, passage + question), status / Up next / End right; full width (' + Math.round(R.mW) + ' px), no sideways scroll');
        await shot(page, 'ctl38_control_two_columns_' + dev);
        await page.click('#pc-qbox summary'); await sleep(100); await page.click('#pc-ref'); await page.waitForFunction(() => !document.querySelector('#pc-ref').disabled, null, { timeout: 15000 }).catch(() => {}); await sleep(300);
        check(!(await page.$eval('#pc-qbox', e => e.open)), dev + ': the teacher closes the question box → it stays closed after Refresh');
      } else {
        check(R.cols === 1 && !R.open && Math.abs(R.sL - R.qL) < 2 && R.wide <= 0, dev + ' (' + R.vw + ' px): one column, question box closed, no sideways scroll');
        if (dev === 'phone') await shot(page, 'ctl38_control_phone');
      }
      await ctx.close();
    }
    G().fresh(); G().call('pwtEnd', [T, sid]);
    check(errs === 0, 'no page errors');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
