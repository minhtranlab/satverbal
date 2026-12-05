// SVL #3 (SAT Verbal Lib v0.1, made-up fixtures): what makes the SML engine a Verbal app.
// Server: the R skill tree (4 domains, 10 skills, 40 sub-skills, English only), the Skill_Profile defaults, the RW time norms per
// skill, multiple choice only (no grid-in path), every set kind = layout 'split', no calculator / reference, short codes RE / RM / RH.
// Browser (student, laptop + iPad): passage left / question right with the divider, serif text, highlight toolbar on the passage,
// ABC eliminator, Mark for Review, no Math tools and no math library loaded; result; teacher page. Screenshots → SHOTS/svl3_*.png
// (the QA copies for SVL/qa/3/). English only.
const { makeGas } = require('./server');
const H = require('./h'); const { check, sleep, shot } = H;
const T = 'TEACH-FX-9';

console.log('[server]');
{
  const G = makeGas(), C = G.ctx;
  const sk = C.SKILLS_, doms = [...new Set(sk.map(r => r.domain))], skills = [...new Set(sk.map(r => r.skill))];
  check(doms.join() === 'RI,RC,RX,RG' && skills.length === 10 && sk.length === 41, 'skills: 4 domains (RI RC RX RG) · 10 skills · 41 sub-skills (v1.1 + the new Boundaries one)');
  const names = [...new Set(sk.map(r => r.skill_name))];
  check(['Central Ideas and Details', 'Command of Evidence', 'Inferences', 'Words in Context', 'Text Structure and Purpose', 'Cross-Text Connections',
    'Rhetorical Synthesis', 'Transitions', 'Boundaries', 'Form, Structure, and Sense'].every(n => names.includes(n)), 'skill names exactly like the College Board website');
  check(!sk.some(r => /[ạảãầấậẩẫăằắặẳẵẹẻẽềếệểễịỉĩọỏõồốộổỗơờớợởỡụủũưừứựửữỳỵỷỹđ]/i.test(JSON.stringify(r))) && !/grammar/i.test(JSON.stringify(sk)), 'English only (no Vietnamese, the word "Grammar" not used)');
  check(sk.every(r => /^R[ICXG]\.[A-C](\.\d+)?$/.test(r.subskill) && r.subskill.startsWith(r.skill + '.') && r.skill.startsWith(r.domain + '.')), 'codes: domain RI… → skill RI.A → sub-skill RI.A.1 (never H / P / Q / S)');
  const prof = C.SKILL_PROFILE_DEFAULTS_;
  check(prof.length === 10 && prof.reduce((a, p) => a + p[2], 0) === 100 && prof.find(p => p[0] === 'RC.C')[1] === 'M,H', 'Skill_Profile defaults: 10 rows, weights 100, Cross-Text M,H only');
  check(sk.some(r => r.subskill === 'RG.A.6'), 'the new Boundaries sub-skill RG.A.6 (🧭 #12)');
  const tn = C.TIME_NORMS_DEFAULT_.slice(1);
  check(tn.length === 3 && tn.every(r => r[0] === 'RW' && r[1] === '*' && r[4] === '71' && r[5] === '36' && r[6] === '107'), 'Time_Norms: 71 s for every skill, fast 36 / slow 107 (SVL #4)');
  check(C.timeNormFor_('mcq', 'E', 'RG.A').target === 71 && C.timeNormFor_('mcq', 'H', 'RC.C').slow === 107, 'time norm: the "*" row for every skill (a skill row in the tab would still win)');
  check(C.isCorrect_({ type: 'mcq', key: 'B' }, 'b') && !C.isCorrect_({ type: 'mcq', key: 'B' }, 'C') && C.cleanAnswer_({ type: 'mcq', choices: [{ label: 'A' }, { label: 'B' }] }, '3/4') === null, 'grading: multiple choice only (a typed "3/4" is not an answer)');
  check(typeof C.sprCorrect_ === 'undefined' && typeof C.bookSpec_ === 'undefined' && typeof C.desmosKey_ === 'undefined' && typeof C.plRoute_ === 'function' && typeof C.modBuild_ === 'function',
    'Math-only parts dropped (grid-in, book, Desmos); Placement + Real-test module back for Reading and Writing (SVL #55)');
  const sp = G.call('startPractice', ['FX-T01', 'RX.B', 5]), set = G.call('getSet', ['FX-T01', sp.set_id, {}]), p = set.profile.parts[0];
  check(set.profile.exam === 'SAT Verbal' && p.layout === 'split' && !p.calculator && !p.reference && p.annotate && !('desmos_api_key' in set.settings), 'a set: SAT Verbal, split, annotate on, no calculator / reference / Desmos key');
  check(set.questions.every(q => q.type === 'mcq' && q.passage_html && q.choices.length === 4), 'every question: a passage + 4 choices');
  check(!/Desmos|calculator|reference sheet|grid-in|student-produced/i.test(p.directions_html), 'directions: nothing about Math tools');
  const S = C.getSettings_();
  check(S.app_name === 'SAT Verbal Lib' && !('desmos_api_key' in S) && !Object.keys(S).some(k => /^(pl_(easy|medium|hard)_(fast|max)|pl_spr|pl_adv|mod_(gridin|levels_|bands|min_forms|form_cap|min_figures))/.test(k)) && S.mod_minutes == 32 && S.pl_pattern === 'RC,RI,RG,RX',
    'Settings: app name "SAT Verbal Lib", no Desmos / Math-only placement or module rows; Verbal module 32 min, placement RC → RI → RG → RX (SVL #55)');
  const tabs = C.TABS_.map(t => t[0]);
  check(!tabs.some(t => /Item_Forms|Book_|Gridin_/.test(t)) && tabs.includes('Teacher_Sessions') && ['Placements', 'Placement_Forms', 'Modules', 'Module_Rules'].every(t => tabs.includes(t)), 'Sheet tabs: no Math-only tabs; Practice with teacher kept; Placement + module tabs (SVL #55)');
  const qp = G.call('questionPanel', [T, 'RE9101']);
  check(qp.ok && qp.q.qid === 'FX1-001', 'teacher search by an SVL short code (RE9101) finds the question');
  check(/^v0\.\d+\.\d+ \(/.test(C.APP_VERSION), 'APP_VERSION ' + C.APP_VERSION.split(' ')[0]);
}

(async () => {
  const E = await H.setup();
  try {
    console.log('[student, laptop]');
    const { page } = await E.newPage('desktop1280');
    await H.login(page, E.url, 'FX-T01'); await page.waitForSelector('#picker .sm-it');
    const areas = await page.$$eval('#picker .sm-c1 .sm-it .n', a => a.map(e => e.textContent));
    check(areas.join('|') === 'Information and Ideas|Expression of Ideas', 'home: the areas with live questions, College Board names (' + areas.join(' · ') + ')');
    check(/SAT Verbal Lib/.test(await page.$eval('#scr-home', e => e.innerText)) && !/SAT Math/.test(await page.evaluate(() => document.body.innerText)), 'the name is SAT Verbal Lib; "SAT Math" nowhere');
    await page.click('#picker [data-dc="RX"]'); await page.click('#picker [data-k="RX.B"]');
    await shot(page, 'svl3_home');
    check(!(await page.$('script[src*="mathjax"], script[src*="desmos"], script[src*="mathquill"]')), 'no math library on the page');
    await page.click('#btn-start'); await page.waitForSelector('#btn-begin'); await page.click('#btn-begin'); await page.waitForSelector('#qwrap .q.on');
    await sleep(300);
    const lay = await page.$eval('#qwrap .q.on', q => { const a = q.querySelector('.q-pass').getBoundingClientRect(), b = q.querySelector('.q-side').getBoundingClientRect(), d = q.querySelector('.q-divider').getBoundingClientRect();
      return { left: a.right <= d.left + 1 && d.right <= b.left + 1, ser: getComputedStyle(q.querySelector('.q-text-pass')).fontFamily, w: Math.round(d.width) }; });
    check(lay.left && /serif/i.test(lay.ser), 'passage pane left · divider · question right; serif (' + lay.ser.split(',')[0] + ')');
    check(!(await page.$('#tool-calc')) && !(await page.$('#tool-ref')) && !!(await page.$('#tool-annot')), 'top bar: Annotate, no Calculator / Reference');
    await shot(page, 'svl3_passage_split');
    // highlight toolbar on the passage
    await page.evaluate(() => { const p = document.querySelector('#qwrap .q.on .q-text-pass p'), t = p.firstChild, r = document.createRange(); r.setStart(t, 0); r.setEnd(t, 14); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
    const pb = await page.$eval('#qwrap .q.on .q-text-pass p', e => { const r = e.getBoundingClientRect(); return [r.left + 5, r.top + 8]; });
    await page.mouse.move(pb[0], pb[1]); await page.mouse.up();
    await page.waitForSelector('#hl-toolbar.on', { timeout: 5000 }).catch(() => {});
    check(!!(await page.$('#hl-toolbar.on')), 'select words in the passage → the highlight toolbar opens under them');
    await shot(page, 'svl3_highlight_toolbar');
    await page.click('#hl-toolbar .hl-y').catch(() => {});
    await sleep(200);
    check(await page.$$eval('#qwrap .q.on .q-text-pass .hl', a => a.length) >= 1, 'yellow → the words are highlighted in the passage');
    // eliminator + mark
    await page.click('#qwrap .q.on .q-elim'); await page.click('#qwrap .q.on .ch-row[data-l="A"] .strike');
    check(await page.$eval('#qwrap .q.on .ch-row[data-l="A"]', e => e.classList.contains('elim') || e.classList.contains('crossed') || /elim|struck|out/.test(e.className)), 'ABC → choice A crossed out');
    await page.click('#qwrap .q.on .q-mark');
    check(await page.$eval('#qwrap .q.on .q-mark', e => e.classList.contains('on') || e.getAttribute('aria-pressed') === 'true' || /on|marked/.test(e.className)), 'Mark for Review on');
    // answer all → submit → result
    const Q = {}; E.st.gas.table('Questions').forEach(r => { Q[r.qid] = r; });
    for (let i = 0; i < 5; i++) {
      const box = await page.$('#qwrap .q.on'), id = await box.getAttribute('data-qid'), k = String(Q[id].key).replace(/^'/, '');
      await (await box.$('.ch-row[data-l="' + (i === 1 ? ['A', 'B', 'C', 'D'].find(l => l !== k) : k) + '"] .ch')).click();
      await page.click('#btn-next'); await sleep(150);
    }
    await page.waitForSelector('#v-review.on'); await page.click('#btn-next'); await page.waitForSelector('#modal-root.on'); await page.click('#modal-root .btns button:last-child');
    await page.waitForSelector('#score-first');
    check((await page.$eval('#score-first .v', e => e.textContent)) === '4/5', 'result: First Try 4/5');
    await shot(page, 'svl3_result');

    console.log('[teacher]');
    const { page: tp } = await E.newPage('desktop1280');
    await H.login(tp, E.url, T); await tp.waitForSelector('#t-students');
    check(/SAT Verbal Lib/.test(await tp.evaluate(() => document.body.innerText)) && !/Real-test score|Placement|Book chapters/.test(await tp.evaluate(() => document.body.innerText)), 'teacher home: no Real-test / Placement / Book parts');
    await shot(tp, 'svl3_teacher_home');
    await tp.click('#t-students [data-prof="FX-T01"]'); await tp.waitForSelector('#t-sets');
    check((await tp.$$('#t-my .ms-lrow')).length === 10, 'student profile: the 10 SVL skills');
    await shot(tp, 'svl3_teacher_student');

    console.log('[iPad]');
    const { page: ip } = await E.newPage('ipad');
    await H.login(ip, E.url, 'FX-T03'); await ip.waitForSelector('#picker .sm-it');
    await ip.tap('#picker [data-dc="RX"]'); await ip.tap('#picker [data-k="RX.B"]'); await ip.tap('#btn-start'); await ip.waitForSelector('#btn-begin'); await ip.tap('#btn-begin');
    await ip.waitForSelector('#qwrap .q.on.split'); await sleep(300);
    check(await ip.evaluate(() => document.querySelector('#qwrap .q.on .q-side').getBoundingClientRect().right <= innerWidth + 1), 'iPad: both panes on screen');
    await shot(ip, 'svl3_ipad_split');
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close();
  process.exit(H.summary() ? 1 : 0);
})();
