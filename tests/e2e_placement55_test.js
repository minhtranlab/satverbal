// SVL #55 browser, placement test (made-up FX6 forms): teacher assigns a Placement test → the student starts it from the
// Assigned card → one question at a time (no Back, no question list, "time is recorded"), a skipped question asks first,
// leave + come back resumes at the current question → result = Strong / Medium / Weak per area only → teacher report
// (areas, teach first, items + time bands per area, go-over). No key or short code ever reaches the student.
// Adapted from SML tests/e2e_placement_test.js.
const { setup, shot, englishOnly, login, waitMath, check, summary, sleep } = require('./h');

(async () => {
  const E = await setup();
  const G = () => E.st.gas, C = () => E.st.gas.ctx;
  try {
    const b6 = C().readTable_('Batches').rows.find(x => x.batch === 'FX6'); C().updateRow_('Batches', b6._row, { live: 'Yes' }); C()._batchLive = null; G().fresh();
    const Q = {}; G().table('Questions').forEach(r => { Q[r.qid] = r; });
    const cl = v => String(v || '').replace(/^'/, ''), key = id => cl(Q[id].key);
    const PLAN = { RC: ['RC.A', 'RC.B', 'RC.A', 'RC.B', 'RC.C', 'RC.A', 'RC.B', 'RC.C', 'RC.A', 'RC.B'], RI: ['RI.A', 'RI.B', 'RI.C', 'RI.B', 'RI.C', 'RI.A', 'RI.B', 'RI.C', 'RI.A', 'RI.B'],
                   RG: ['RG.B', 'RG.A', 'RG.B', 'RG.A', 'RG.B', 'RG.A', 'RG.B', 'RG.A', 'RG.B', 'RG.A'], RX: ['RX.B', 'RX.A', 'RX.B', 'RX.A', 'RX.B', 'RX.A', 'RX.B', 'RX.A', 'RX.B', 'RX.A'] };
    const SLOTS = ['E1', 'E2', 'E3', 'M1', 'M2', 'M3', 'M4', 'H1', 'H2', 'H3'], used = new Set(), forms = [], slotOf = {};
    ['A', 'B'].forEach(f => Object.keys(PLAN).forEach(d => SLOTS.forEach((sl, i) => {
      const q = Object.keys(Q).filter(id => /^FX6-/.test(id) && cl(Q[id].skill) === PLAN[d][i] && cl(Q[id].difficulty) === sl[0] && !used.has(id) && !cl(Q[id].flags) && !Q[id].twin_group)[0];
      used.add(q); slotOf[q] = d + ' ' + sl; forms.push({ form: f, domain: d, slot: sl, level: sl[0], skill: PLAN[d][i], code: cl(Q[q].code), qid: '' });
    })));
    C().appendObjects_('Placement_Forms', forms); G().fresh();

    console.log('teacher assigns a placement test');
    const { page: tp } = await E.newPage('desktop1280');
    await login(tp, E.url, 'TEACH-FX-9');
    await tp.waitForSelector('#t-students');
    await tp.click('.t-nav [data-go="asg"]'); await tp.waitForSelector('#t-asg-new'); await tp.click('#t-asg-new');
    await tp.waitForSelector('#b-kind-pl');
    await tp.click('#b-kind-pl');
    await tp.selectOption('#b-to', 'st:FX-T01');
    check(await tp.$eval('#b-title', e => e.value) === 'Placement test', 'builder: "Placement test" switch + title');
    check((await tp.$$eval('#b-form option', a => a.map(o => o.value))).join(',') === 'auto,A,B', 'form: Auto (A first time, B retake) · A · B');
    await shot(tp, 'pl55_builder');
    await tp.click('#b-plpub');
    await tp.waitForSelector('.t-asgpl');
    check(/Placement test · form auto/.test(await tp.$eval('.t-asgpl', e => e.innerText)), 'assignments tab: the placement test, form auto, not started');

    console.log('student: one question at a time');
    const { page } = await E.newPage('desktop1280');
    await login(page, E.url, 'FX-T01');
    await page.waitForSelector('#placement-card');
    check(/one at a time · no timer/.test(await page.$eval('#placement-card', e => e.innerText)), 'Assigned card: "Placement test · one at a time · no timer"');
    await shot(page, 'pl55_home');
    await page.click('#placement-card .hz-btn');
    await page.waitForSelector('#btn-begin');
    const dir = await page.$eval('#v-directions', e => e.innerText);
    check(/8–24\s*questions/.test(dir) && /time on each question is recorded/.test(dir) && /cannot go back/.test(dir) && /Reading and Writing/.test(dir), 'directions: 8–24 questions, Reading and Writing, "the time is recorded", no going back');
    await shot(page, 'pl55_directions');
    await page.click('#btn-begin');
    await page.waitForSelector('#qwrap .q.on'); await waitMath(page);
    check(await page.$eval('#nav-label', e => e.textContent) === 'Question 1' && !(await page.isVisible('#btn-back')), '"Question 1" (no total), no Back');
    await page.click('#btn-nav'); await sleep(200);
    check(!(await page.$eval('#nav-pop', e => e.classList.contains('on'))), 'the question list does not open');
    await shot(page, 'pl55_q1');
    const answer = async (right) => {
      const box = await page.$('#qwrap .q.on'), qid = await box.getAttribute('data-qid'), k = key(qid);
      await (await box.$('.ch-row[data-l="' + (right ? k : ['A', 'B', 'C', 'D'].find(l => l !== k)) + '"] .ch')).click();
      return qid;
    };
    const next = async () => {
      const before = await page.$eval('#nav-label', e => e.textContent);
      await page.click('#btn-next');
      await page.waitForFunction(b => (document.querySelector('#nav-label') || {}).textContent !== b || document.querySelector('#pl-doms'), before, { timeout: 20000 });
      await sleep(150);
    };
    const seen = [];
    seen.push(await answer(true)); await next();
    seen.push(await answer(true)); await next();
    const q3 = await page.$eval('#qwrap .q.on', e => e.getAttribute('data-qid'));
    await page.click('#btn-next');
    await page.waitForSelector('#modal-root.on');
    check(/Go on without an answer\?/.test(await page.$eval('#modal-root', e => e.innerText)), 'Next with no answer → "Go on without an answer?"');
    await page.click('#modal-root .btns button:first-child'); await sleep(200);
    check(await page.$eval('#qwrap .q.on', e => e.getAttribute('data-qid')) === q3, '"Answer it" → stays on the question');
    seen.push(await answer(true)); await next();
    const cur = await page.$eval('#qwrap .q.on', e => e.getAttribute('data-qid'));
    await page.click('#tool-more'); await page.waitForSelector('#mm-save', { state: 'visible' });
    await page.click('#mm-save'); await page.waitForSelector('#placement-card');
    await page.waitForFunction(() => /3\s*answered/i.test(document.querySelector('#placement-card').innerText), null, { timeout: 10000 }).catch(() => {});
    check(/3\s*answered/i.test(await page.$eval('#placement-card', e => e.innerText)) && /Continue/.test(await page.$eval('#placement-card .hz-btn', e => e.textContent)), 'Save and continue later → home: "Continue", ring "3 answered"');
    await page.click('#placement-card .hz-btn');
    await page.waitForSelector('#v-directions.on, #v-question.on');
    if (await page.$('#v-directions.on')) await page.click('#v-directions.on #btn-begin');
    await page.waitForSelector('#qwrap .q.on'); await waitMath(page);
    check(await page.$eval('#qwrap .q.on', e => e.getAttribute('data-qid')) === cur && await page.$eval('#nav-label', e => e.textContent) === 'Question 4', 'continue → back at question 4 (' + slotOf[cur] + ')');
    for (let i = 0; i < 30 && !(await page.$('#pl-doms')); i++) { seen.push(await answer(true)); await next(); }
    await page.waitForSelector('#pl-doms');
    const words = await page.$$eval('#pl-doms .pl-dom b', a => a.map(x => x.textContent));
    const names = await page.$$eval('#pl-doms .pl-dom .n', a => a.map(x => x.textContent));
    check(seen.length === 16 && words.join(',') === 'Strong,Strong,Strong,Strong' && names.join(' · ') === 'Craft and Structure · Information and Ideas · Standard English Conventions · Expression of Ideas',
      'all right: ' + seen.length + ' questions → Strong in the 4 areas (' + names.join(' · ') + ')');
    check(!/R[EMH]99\d\d|✓|✗|Answer/.test(await page.$eval('#result-body', e => e.innerText)), 'result: areas only — no codes, no right/wrong per question');
    await shot(page, 'pl55_result');
    await page.click('#res-home'); await page.waitForSelector('#history');
    check(!(await page.$('#placement-card')) && /Placement test/.test(await page.$eval('#history', e => e.innerText)), 'home: card gone, "Placement test" in History');
    const leak = E.st.rpcLog.filter(r => !/^(placementReport|teacher|questionPanel|classView|assignmentTree|publishAssignment|studentProfile|goOverData)/.test(r.fn))
      .filter(r => /\\?"(key|accepted|rationale_html|tags)\\?"\s*:/.test(r.res) || /\\?"code\\?"\s*:\s*\\?"R[EMH]\d/.test(r.res));
    check(!leak.length, 'no key / short code in the student payloads' + (leak.length ? ' — ' + leak[0].fn : ''));

    console.log('teacher report');
    await tp.click('#t-brand'); await tp.waitForSelector('#t-students');
    await tp.click('#t-students [data-prof="FX-T01"]');
    await tp.waitForSelector('#t-sets .t-plrow [data-plrep]');
    check(/Placement/.test(await tp.$eval('#t-sets .t-plrow', e => e.innerText)), 'profile: the Placement is a row of the Sets list');
    await tp.$eval('#t-sets .t-plrow [data-plrep]', e => e.click());
    await tp.waitForSelector('#pl-items');
    const rep = await tp.$eval('#t-body', e => e.innerText);
    check(/Form A/.test(rep) && /16 questions/.test(rep) && (rep.match(/Practice starts: Hard/g) || []).length === 4 && /Craft and Structure/.test(rep), 'report: form A · 16 questions · practice starts Hard in the 4 areas');
    check((await tp.$$('#pl-items tr[data-q]')).length === 16 && /fast|normal/.test(rep) && /Nothing below Strong/.test(rep), 'every question with code, area · slot, time band; teach first: nothing below Strong');
    check(/Craft & Structure E 40\/60 s/.test(await tp.$eval('#pl-bands', e => e.textContent)) && /Conventions E 30\/45 s/.test(await tp.$eval('#pl-bands', e => e.textContent)), 'time bands per area × level under the list (Craft & Structure E 40/60 s · Conventions E 30/45 s …)');
    await shot(tp, 'pl55_report');
    await tp.click('#pl-items tr[data-q]');
    await tp.waitForSelector('#scr-test.going #go-show');
    check(!(await tp.$('#scr-test .ch.rv-key')) && await tp.$('.go-note'), 'a question of the report opens on the test screen: no key, the Placement note');
    await tp.click('#go-show'); await tp.waitForSelector('.go-key');
    check(/Correct answer/.test(await tp.$eval('#fb-go', e => e.textContent)), 'Show answer → the correct answer (teacher only)');
    await shot(tp, 'pl55_goover');
    englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(summary() ? 1 : 0);
})();
