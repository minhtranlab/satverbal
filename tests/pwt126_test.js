// #126 Present / Control faster + roomier:
//  1. Present: the key loads quietly after the question is on screen, hidden; "Show answer" is instant; nothing shown before.
//  2. Teacher prefetch: after each Refresh the student's next question (+ key) loads read-only; a Refresh that finds the
//     student there draws it from memory (pwtLive `have` → slim); a teacher change → the server's question (server wins).
//  3. Present zoom A− / A+ (ink stays on the same spot; remembered on the device).
//  4. Grid-in directions fold to the LEFT (Present: folded by default; student: remembered).
//  5. Present: no top Q bar, no strip — Refresh + "Q<n> · updated" in the bottom bar.
const H = require('./h'); const { check, sleep, shot, waitMath } = H;
const T = 'TEACH-FX-9';
const PLAINKEY = /"(key|keys|accepted|rationale_html|pre_key)"\s*:/;
(async () => {
  const E = await H.setup(); const G = () => E.st.gas;
  try {
    const row = (tab, sid) => { G().fresh(); return G().table(tab).find(r => (r.session_id || r.set_id) === sid); };
    const keyQ = qid => { const qq = G().ctx.libQuestions_([qid])[0]; return { key: String(G().ctx.keyList_(qq)[0]), mcq: (qq.type || 'mcq') === 'mcq' }; };
    G().fresh(); const SC = G().call('createStudent', [T, 'Present Kid (test)', []]).student_code;
    G().fresh(); const sid = G().call('pwtStart', [T, SC, ['*'], 'M']).session_id;
    G().fresh(); G().call('pwtAssign', [T, sid, { code: G().ctx.questionRows_().find(r => r.qid === 'FX1-003').code }]);   // SVL: a made-up item's code
    const cur = () => row('Teacher_Sessions', sid).current_qid;
    // ---------- server: pwtLiveNext + pwtLive `have` ----------
    G().fresh(); const o1 = G().call('pwtOpen', [SC, sid]); const q1 = o1.questions[0].qid;
    const snap = () => JSON.stringify([row('Teacher_Sessions', sid), row('Sets', sid), G().table('Responses').length]);
    const b0 = snap();
    G().fresh(); const ln = G().call('pwtLiveNext', [T, sid, 'control', q1]);
    G().fresh(); const pk = G().call('pwtPeek', [SC, sid, q1]);
    check(ln.ok && ln.after === q1 && ln.qid === pk.qid && ln.d.questions[0].qid === ln.qid && ln.pre_key && ln.pre_key.key && Object.keys(ln.d.keys).length === 0, 'pwtLiveNext (teacher) = the same next question the student would open (= pwtPeek) + its key apart (pre_key)');
    check(snap() === b0, 'pwtLiveNext writes nothing (Teacher_Sessions, Sets, Responses unchanged — #117 read-only)');
    G().fresh(); const lp = G().call('pwtLiveNext', [T, sid, 'present', q1]);
    check(lp.ok && lp.d.questions[0].meta === null && lp.d.questions[0].code === '', 'present mode: no level, no code in the prefetched question (the key rides apart, kept hidden)');
    let threw = false; try { G().fresh(); G().call('pwtLiveNext', ['FX-T01', sid, 'control', q1]); } catch (e) { threw = true; }
    check(threw, 'pwtLiveNext is teacher only (a student code is refused)');
    G().fresh(); const sm = G().call('pwtLive', [T, sid, 'control', [q1]]);
    check(sm.same === true && !sm.questions && !sm.keys && sm.live.qid === q1 && sm.live.no === 1 && sm.live.code, 'pwtLive with `have` = the open question → slim (live info only, no question, no key)');
    G().fresh(); const fl = G().call('pwtLive', [T, sid, 'control', ['NOT-IT']]);
    check(!fl.same && fl.questions[0].qid === q1 && fl.keys[q1], 'pwtLive with `have` ≠ the open question → the full question (server wins)');
    G().fresh(); const fp = G().call('pwtLive', [T, sid, 'present', []]);
    check(Object.keys(fp.keys).length === 0 && fp.questions[0].meta === null, 'Present payload itself still has no key / level (#118)');

    // ---------- browser: student iPad + teacher Present iPad + Control phone ----------
    const s = (await E.newPage('ipad')).page; let errs = 0; s.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(s, E.url, SC); await s.waitForSelector('#pwt-card'); await s.tap('#pwt-go'); await s.waitForSelector('#scr-test.pwt #btn-check'); await waitMath(s);
    const right = async () => { const q = await s.$eval('#scr-test .q.on', e => e.getAttribute('data-qid')), k = keyQ(q);
      if (k.mcq) await s.click('#scr-test .q.on .ch-row[data-l="' + k.key + '"] .ch'); else await s.fill('#scr-test .q.on .spr-in', k.key);
      await s.click('#btn-check'); await s.waitForSelector('#btn-pwt-next'); await s.waitForFunction(() => SMLX.WQ.list.length === 0); };
    const next = async () => { await s.click('#btn-pwt-next'); await s.waitForFunction(() => { const c = document.querySelector('#btn-check'); return c && !c.disabled && c.textContent === 'Check'; }, null, { timeout: 20000 }); await sleep(300); return cur(); };
    const t = (await E.newPage('ipad')).page; t.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(t, E.url, T); await t.waitForSelector('[data-prof="' + SC + '"]'); await t.$eval('[data-prof="' + SC + '"]', e => e.click());
    await t.waitForSelector('#t-p-pres'); await t.click('#t-p-pres'); await t.waitForSelector('#scr-test.going.present #go-show'); await waitMath(t);
    const tq = () => t.$eval('#scr-test .q.on', e => e.getAttribute('data-qid'));
    const nothingShown = () => t.evaluate(() => !document.querySelector('#scr-test .rv-key') && !document.querySelector('.go-key') && !/Correct answer|explanation/i.test(document.querySelector('#scr-test').innerText));
    // 5. one bar less
    const hOf = sel => t.$eval(sel, e => Math.round(e.getBoundingClientRect().height));
    check(await hOf('#view-bar') === 0 && await hOf('#go-strip') === 0, 'Present: no top Q bar, no strip above the bottom bar');
    const foot = await t.$eval('#fbar', e => ({ ref: !!e.querySelector('#gl-ref'), at: (e.querySelector('#gl-at') || {}).textContent || '', zo: !!e.querySelector('#pz-out'), zi: !!e.querySelector('#pz-in'), show: !!e.querySelector('#go-show') }));
    check(foot.ref && /^Q1 · updated \d\d:\d\d:\d\d$/.test(foot.at) && foot.zo && foot.zi && foot.show, 'bottom bar: Show answer · A− A+ · Refresh · "' + foot.at + '"');
    // 1. the key preloaded, hidden
    await t.waitForFunction(q => SMLX.goState() && SMLX.goState().pre[q], q1, { timeout: 8000 });
    check(await nothingShown(), 'the key is in memory, but Present shows nothing before the press (no key, no mark, no explanation)');
    await shot(t, 'pwt126_present_before_show');
    E.st.latency = 2000;
    const ms1 = await t.evaluate(() => new Promise(res => { const t0 = performance.now(); document.querySelector('#go-show').click(); const w = () => document.querySelector('.go-key') ? res(Math.round(performance.now() - t0)) : requestAnimationFrame(w); w(); }));
    E.st.latency = 0;
    const k1 = keyQ(q1);
    check(ms1 < 150 && new RegExp(k1.key).test(await t.$eval('.go-key', e => e.innerText)), 'Show answer → the key at once (' + ms1 + ' ms with a 2 s server)');
    // 2. teacher prefetch on Present
    await t.waitForFunction(q => SMLT.pwt().pre && SMLT.pwt().pre.after === q && SMLT.pwt().pre.hasKey, q1, { timeout: 8000 });
    const pre1 = await t.evaluate(() => SMLT.pwt().pre);
    check(pre1.mode === 'present' && pre1.qid === ln.qid, 'Present prefetched the student\'s next question (Up next #1) + its key, quietly');
    check(await t.$eval('#scr-test .q.on', e => e.getAttribute('data-qid')) === q1, '… and still shows the open question');
    const nIdle = E.st.rpcLog.length; await sleep(3500);
    check(E.st.rpcLog.length === nIdle, 'idle 3.5 s on Present → 0 server calls (no polling)');
    await right(); const q2 = await next();
    check(q2 === pre1.qid, 'the student\'s Next opened that question');
    let n0 = E.st.rpcLog.length;
    await t.click('#gl-ref');
    await t.waitForFunction(q => { const on = document.querySelector('#scr-test .q.on'); return on && on.getAttribute('data-qid') === q; }, q2, { timeout: 10000 }); await waitMath(t);
    const live2 = E.st.rpcLog.slice(n0).filter(r => r.fn === 'pwtLive');
    const last2 = await t.evaluate(() => SMLT.pwt().last);
    check(last2 && last2.what === 'next-from-memory' && live2.length === 1 && /"same":true/.test(live2[0].res) && !/"questions"/.test(live2[0].res), 'Refresh after the student\'s Next → a slim answer, the question drawn from memory (' + (last2 && last2.ms) + ' ms)');
    check(/^Q2 · updated/.test(await t.$eval('#gl-at', e => e.textContent)) && await nothingShown(), 'Present: "Q2 · updated …", still nothing shown before the press');
    n0 = E.st.rpcLog.length;
    await t.click('#go-show'); await t.waitForSelector('.go-key', { timeout: 1000 });
    check(!E.st.rpcLog.slice(n0).some(r => r.fn === 'teacherKey') && new RegExp(keyQ(q2).key).test(await t.$eval('.go-key', e => e.innerText)), 'Show answer on the new question: at once, no server call (the key came with the prefetch)');
    // server wins: the teacher changes the next question after the prefetch
    await t.waitForFunction(q => SMLT.pwt().pre && SMLT.pwt().pre.after === q, q2, { timeout: 8000 });
    const pre2 = await t.evaluate(() => SMLT.pwt().pre);
    G().fresh(); const used = String(row('Sets', sid).qids).split(',');
    const X = G().ctx.livePool_().map(r => String(r.qid)).find(q => used.indexOf(q) < 0 && q !== pre2.qid && keyQ(q).mcq);
    G().fresh(); G().call('pwtAssign', [T, sid, { code: X }]);
    await right(); const q3 = await next();
    check(q3 === X && q3 !== pre2.qid, 'teacher Assign next after the prefetch → the student opened the teacher\'s question');
    n0 = E.st.rpcLog.length;
    await t.click('#gl-ref');
    await t.waitForFunction(q => { const on = document.querySelector('#scr-test .q.on'); return on && on.getAttribute('data-qid') === q; }, X, { timeout: 10000 });
    const last3 = await t.evaluate(() => SMLT.pwt().last);
    check(last3.what === 'full' && E.st.rpcLog.slice(n0).filter(r => r.fn === 'pwtLive').some(r => /"questions"/.test(r.res)), 'Present Refresh → the server\'s question in full (server wins), not the stale prefetch');
    await t.waitForFunction(q => SMLX.goState() && SMLX.goState().pre[q], X, { timeout: 8000 });
    check(await nothingShown(), 'its key loads hidden too');
    // 3. zoom + ink
    await t.click('#tool-pen'); await sleep(150);
    const rB = () => t.$eval('#scr-test .q.on .ch-row[data-l="B"] .ltr', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const inkAt = (p) => t.evaluate(pp => { const c = [...document.querySelectorAll('#tmain canvas.pen-cv')].find(x => { const b = x.getBoundingClientRect(); return pp.x >= b.left && pp.x <= b.right && pp.y >= b.top && pp.y <= b.bottom; }) || document.querySelector('#tmain canvas.pen-cv'), r = c.getBoundingClientRect(), k = c.width / r.width, x = Math.round((pp.x - r.left) * k), y = Math.round((pp.y - r.top) * k);
      const d = c.getContext('2d').getImageData(x - 6, y - 6, 13, 13).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }, p);
    let pB = await rB();
    await t.mouse.move(pB.x - 14, pB.y - 14); await t.mouse.down(); for (let i = 1; i <= 8; i++) await t.mouse.move(pB.x - 14 + i * 3.5, pB.y - 14 + i * 3.5); await t.mouse.up();
    check(await inkAt(pB) > 5, 'ink drawn on choice B\'s letter (zoom 100 %)');
    const z0 = await t.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim() || '1');
    for (let i = 0; i < 4; i++) await t.click('#pz-in');
    await sleep(400);
    const z1 = await t.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--z').trim());
    const pB2 = await rB();
    check(+z1 === 1.4 && (+z0 || 1) === 1 && pB2.y > pB.y, 'A+ ×4 → zoom 140 %: the question is bigger (B moved ' + Math.round(pB.x) + ',' + Math.round(pB.y) + ' → ' + Math.round(pB2.x) + ',' + Math.round(pB2.y) + ')');
    const ink2 = await inkAt(pB2);
    check(ink2 > 5, 'the ink followed: still on choice B\'s letter after the zoom (' + ink2 + ' ink pixels there)');
    await shot(t, 'pwt126_present_zoom_ink');
    check(await t.evaluate(() => localStorage.getItem('sml_present_zoom')) === '1.4', 'zoom remembered on this device');
    await t.click('#pz-out'); await sleep(300); pB = await rB();
    check(await inkAt(pB) > 5, 'A− → 130 %: the ink still on B');
    await t.click('#tool-pen');
    // Control (phone): from memory too
    const c = (await E.newPage('phone')).page; c.on('pageerror', e => { errs++; console.error(e.message); });
    await H.login(c, E.url, T); await c.waitForSelector('[data-prof="' + SC + '"]'); await c.$eval('[data-prof="' + SC + '"]', e => e.click());
    await c.waitForSelector('#t-p-ctl'); await c.click('#t-p-ctl'); await c.waitForSelector('#pc-key');
    await c.waitForFunction(q => SMLT.pwt().pre && SMLT.pwt().pre.after === q && SMLT.pwt().pre.mode === 'control', X, { timeout: 8000 });
    const preC = await c.evaluate(() => SMLT.pwt().pre);
    await right(); const q4 = await next();
    check(q4 === preC.qid, 'Control prefetched the student\'s next question');
    await c.click('#pc-ref'); await c.waitForFunction(n => new RegExp('Q' + n + '\\b').test(document.querySelector('#pc-stat').innerText), 4, { timeout: 10000 });
    const lastC = await c.evaluate(() => SMLT.pwt().last);
    check(lastC.what === 'next-from-memory' && new RegExp(keyQ(q4).key).test(await c.$eval('#pc-key', e => e.innerText)), 'Control Refresh after the student\'s Next → drawn from memory, key card at once');
    await c.click('#pc-ref'); await c.waitForFunction(() => !document.querySelector('#pc-ref').disabled);
    check((await c.evaluate(() => SMLT.pwt().last)).what === 'same', 'Control Refresh on the same question → slim (no question sent again)');
    await shot(c, 'pwt126_control_from_memory');
    // no plain key to the student
    const stuCalls = E.st.rpcLog.filter(r => /^pwt(Open|Next|Check|Peek|Typing|Status)$/.test(r.fn));
    check(stuCalls.length > 5 && !stuCalls.some(r => PLAINKEY.test(r.res)), 'the student device got no plain key (' + stuCalls.length + ' student answers)');
    // 4. (SML: grid-in directions fold to the left) — not in SVL: Verbal is multiple choice only
    check(errs === 0, 'no page errors');
    G().fresh(); G().call('pwtEnd', [T, sid]);
    H.englishOnly(E);
  } catch (e) { console.error(e); check(false, 'exception: ' + e.message); }
  await E.close(); process.exit(H.summary() ? 1 : 0);
})();
