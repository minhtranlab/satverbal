// SVL #55 browser: the teacher assigns a real-test module (Full: Module 1 → adaptive Module 2) → the student takes Module 1
// on the timed test screen (directions, 32:00, review page) → Module 2 starts by itself (harder route) → result: the range
// big, 4 area bars + the normal report below (First Try, a grid per module) → the teacher sees raw per module, route, range,
// the student's latest range. A second student: one module on a phone, the timer runs out → submitted by itself.
// No key in any payload. Adapted from SML tests/e2e_module_test.js (made-up pool FX6, Settings mod_book_ok names it).
const { setup, shot, englishOnly, login, waitMath, check, summary, sleep } = require('./h');
const T = 'TEACH-FX-9';

(async () => {
  const E = await setup();
  const G = () => E.st.gas, C = () => E.st.gas.ctx;
  try {
    const b = C().readTable_('Batches').rows.find(x => x.batch === 'FX6'); C().updateRow_('Batches', b._row, { live: 'Yes' }); C()._batchLive = null;
    const so = C().readTable_('Settings').rows.find(x => x.key === 'mod_book_ok'); C().updateRow_('Settings', so._row, { value: 'SV2, FX6' }); G().fresh();
    const Q = {}; G().table('Questions').forEach(r => { Q[r.qid] = r; });
    const key = id => String(Q[id].key).replace(/^'/, '');

    console.log('teacher assigns');
    const { page: tp } = await E.newPage('desktop1280');
    await login(tp, E.url, T);
    await tp.waitForSelector('#t-students');
    check(await tp.$eval('#t-students', e => /Real-test score/i.test(e.innerText)), 'student list has a "Real-test score" column');
    await tp.click('#t-students [data-prof="FX-T01"]'); await tp.waitForSelector('#t-p-asg'); await tp.click('#t-p-asg');
    await tp.waitForSelector('#b-kind-mod');
    check((await tp.$$eval('.b-kind [data-kind]', a => a.map(x => x.textContent))).join(' · ') === 'Questions · Placement test · Real-test module', 'kind of assignment: Questions · Placement test · Real-test module (no Book chapter)');
    await tp.click('#b-kind-mod');
    await tp.waitForSelector('#b-mod');
    check(await tp.$eval('#b-title', e => e.value) === 'Real-test module' && (await tp.$$eval('#b-mod option', a => a.map(o => o.value))).join(',') === 'FULL,M1,M2E,M2H' &&
      /Full Reading and Writing section/.test(await tp.$eval('#b-mod', e => e.options[0].text)), 'Real-test module: Full Reading and Writing section / Module 1 / Module 2 easier / Module 2 harder');
    await shot(tp, 'mod55_assign');
    await tp.click('#b-modpub');
    for (let i = 0; i < 40 && !G().table('Assignments').some(a => a.kind === 'module'); i++) await sleep(250);
    const asg = G().table('Assignments').find(a => a.kind === 'module');
    check(asg && asg.form === 'FULL' && asg.target_id === 'FX-T01', 'published: kind module, Full, for the student');

    console.log('Module 1');
    const { page } = await E.newPage('desktop1280');
    await login(page, E.url, 'FX-T01');
    await page.waitForSelector('#assigned .hz-btn.big');
    check(await page.$eval('#assigned', e => /2\s*modules/.test(e.innerText) && /27\s*questions each/.test(e.innerText) && /32 min/.test(e.innerText)), 'home card: 2 modules · 27 questions each · 32 min each');
    await shot(page, 'mod55_home');
    await page.click('#assigned .hz-btn.big');
    await page.waitForSelector('#btn-begin'); await waitMath(page);
    check(await page.$eval('#v-directions', e => /Module 1/.test(e.innerText) && /32:00/.test(e.innerText) && /27/.test(e.innerText) && /reading and writing/i.test(e.innerText)), 'directions: Module 1 · 27 questions · 32:00 · reading and writing');
    await shot(page, 'mod55_directions');
    await page.click('#btn-begin');
    await page.waitForSelector('#qwrap .q.on'); await waitMath(page);
    const t0 = await page.$eval('#timer .digits', e => e.textContent);
    check(/^3[12]:\d\d$/.test(t0) && await page.$eval('#timer', e => getComputedStyle(e).visibility !== 'hidden'), 'the timer runs: ' + t0);
    check(await page.$eval('#qwrap .q.on', e => e.classList.contains('split')) && !(await page.isVisible('#tool-snap')), 'passage left / question right; no Snapshot in a module');
    await shot(page, 'mod55_m1_q1');
    async function answerAll(nRight) {
      const n = await page.$$eval('#qwrap .q', a => a.length);
      for (let i = 0; i < n; i++) {
        const box = await page.$('#qwrap .q.on'), qid = await box.getAttribute('data-qid');
        const L = i < nRight ? key(qid) : ['A', 'B', 'C', 'D'].find(l => l !== key(qid)); await (await box.$('.ch-row[data-l="' + L + '"] .ch')).click();
        await sleep(50);
        await page.click('#btn-next'); await sleep(80);
      }
      return n;
    }
    const n1 = await answerAll(16);
    await page.waitForSelector('#v-review.on');
    check(n1 === 27 && await page.$eval('#v-review', e => /27/.test(e.innerText)), 'review page before submit (27 questions)');
    await shot(page, 'mod55_m1_review');
    await page.click('#btn-next'); await page.waitForSelector('#modal-root.on');
    check(await page.$eval('#modal-root', e => /Submit Module 1\?/.test(e.innerText) && /Module 2 starts right after/.test(e.innerText)), 'confirm: "Submit Module 1?" · Module 2 starts right after');
    await page.click('#modal-root .btns button:last-child');

    console.log('Module 2 starts by itself');
    await page.waitForFunction(() => /Module 2/.test(document.querySelector('#tb-title').textContent) && document.querySelector('#qwrap .q.on'), null, { timeout: 30000 });
    await waitMath(page);
    check(!(await page.$('#v-directions.on')) && /^3[12]:\d\d$/.test(await page.$eval('#timer .digits', e => e.textContent)), 'Module 2: no directions to click, its own 32:00 runs');
    G().fresh();
    const m2 = C().readTable_('Modules').rows.filter(r => r.student_code === 'FX-T01');
    check(m2.length === 2 && m2[0].route === 'M2H' && m2[1].module === 'M2H', '16 / 27 in Module 1 → harder Module 2');
    await shot(page, 'mod55_m2_q1');
    await answerAll(14);
    await page.waitForSelector('#v-review.on'); await page.click('#btn-next'); await page.waitForSelector('#modal-root.on');
    check(await page.$eval('#modal-root', e => /Submit Module 2\?/.test(e.innerText) && /submitted/.test(e.innerText)), 'confirm: "Submit Module 2?"');
    await page.click('#modal-root .btns button:last-child');

    console.log('result');
    await page.waitForSelector('#mod-score', { timeout: 30000 });
    const range = await page.$eval('#mod-score .v', e => e.textContent);
    check(/^\d{3}–\d{3}$/.test(range) && +range.split('–')[1] - +range.split('–')[0] === 80 && /Estimated SAT Reading and Writing score/i.test(await page.$eval('#mod-score .k', e => e.textContent)), 'result: "Estimated SAT Reading and Writing score" ' + range + ' (80 wide), big');
    check((await page.$$('#mod-doms .mod-dom')).length === 4 && await page.$eval('#mod-doms', e => /Craft and Structure/.test(e.innerText) && /Expression of Ideas/.test(e.innerText)), '4 area bars');
    check(await page.$eval('#mod-route', e => e.textContent) === 'Module 2: harder' && !(await page.$('#mod-mods')), 'route shown to the student (Module 2: harder); no raw per module');
    check(await page.$eval('#score-first .v', e => e.textContent.replace(/\s/g, '')) === '30/54' && !!(await page.$('#btn-fix')), 'below: First Try 30/54, Best Score, Fix wrong answers');
    const grids = await page.$$eval('#result-body .res-part', a => a.map(x => x.querySelector('h3').innerText.replace(/\s+/g, ' ') + ':' + x.querySelectorAll('.rgrid .rcell').length));
    check(grids.length === 2 && /^Module 1 16 \/ 27:27$/.test(grids[0]) && /^Module 2 14 \/ 27:27$/.test(grids[1]), 'question grids by module: ' + grids.join(' | '));
    await shot(page, 'mod55_result');

    console.log('teacher sees it');
    await tp.evaluate(() => location.reload()); await tp.waitForSelector('#login-code').catch(() => {});
    await login(tp, E.url, T); await tp.waitForSelector('#t-students');
    check((await tp.$eval('#t-students', e => e.innerText)).includes(range), 'student list: latest range ' + range);
    await tp.click('#t-students [data-prof="FX-T01"]'); await tp.waitForSelector('#t-sets');
    await tp.click('#t-sets [data-res]');
    await tp.waitForSelector('#mod-mods');
    const mm = await tp.$eval('#mod-mods', e => e.innerText);
    check(/Module 1: 16\/27/.test(mm) && /harder\): 14\/27/.test(mm) && /route harder/.test(mm) && /Module 1 ≥ 16/.test(mm) && /\/ 66/.test(mm) && await tp.$eval('#mod-score .v', e => e.textContent) === range,
      'teacher result: Module 1 16/27 · Module 2 (harder) 14/27 · route harder (Module 1 ≥ 16) · CB raw of 66 · the range');
    await shot(tp, 'mod55_teacher_result');

    console.log('one module on a phone, time runs out');
    const st = C().readTable_('Settings').rows.find(x => x.key === 'mod_minutes'); C().updateRow_('Settings', st._row, { value: 0.15 }); G().fresh();
    G().call('publishAssignment', [T, { target: 'st:FX-T03', kind: 'module', form: 'M2E', title: 'Real-test module' }]); G().fresh();
    const { page: pp } = await E.newPage('phone');
    await login(pp, E.url, 'FX-T03');
    await pp.waitForSelector('#assigned .hz-btn.big');
    check(await pp.$eval('#assigned', e => /27\s*questions/.test(e.innerText) && /One module/.test(e.innerText)), 'phone home card: one module, 27 questions');
    await pp.click('#assigned .hz-btn.big'); await pp.waitForSelector('#btn-begin'); await pp.click('#btn-begin');
    await pp.waitForSelector('#qwrap .q.on'); await waitMath(pp);
    await shot(pp, 'mod55_phone_q1');
    const bx = await pp.$('#qwrap .q.on'), q1 = await bx.getAttribute('data-qid');
    await (await bx.$('.ch-row[data-l="' + key(q1) + '"] .ch')).click();
    await pp.waitForSelector('#mod-score', { timeout: 30000 });
    const r2 = await pp.$eval('#mod-score', e => e.innerText);
    check(/\d{3}–\d{3}/.test(r2) && /One module only: a wider range/.test(r2), 'at 0:00 the module is submitted by itself → result with the wider-range line');
    G().fresh();
    const s3 = C().readTable_('Sets').rows.find(s => s.student_code === 'FX-T03' && s.kind === 'module');
    check(s3.status === 'submitted' && Number(s3.first_try) === 1, 'the answer given before the time ran out counts (1 right)');
    await shot(pp, 'mod55_phone_result');
    check(await pp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'phone: nothing wider than the screen');

    console.log('no key');
    const pays = E.st.rpcLog.filter(r => /getSet|startAssignment|submit|getResult|getReview|homeData|getFigures|autosave/.test(r.fn)).map(r => r.res);
    check(pays.length > 6 && pays.every(t => !/"key"|"accepted"|"tags"|rationale|"code"\s*:\s*"R[EMH]\d|"levels"|"subs"/.test(t)), 'student payloads (' + pays.length + '): no key, accepted, tags, short code, levels or substitution log');
    englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(summary() ? 1 : 0);
})();
