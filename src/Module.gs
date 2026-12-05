/**
 * SAT Verbal Lib — "Real-test module" (SVL #55, ported from SAT Math Lib Module.gs #101 / #104; Verbal design by 🧭 #54:
 * SVL data/scoring/module_blueprint_rw.md + .csv, HANDOFF_app_modules_placement.md).
 * -------------------------------------------------------------------------------------------------------------------
 * The teacher assigns one module (Module 1 · Module 2 easier · Module 2 harder) or the full Reading and Writing section
 * (Module 1, then the easier or harder Module 2 by the Module 1 result, like Bluebook). Each module = one set (kind
 * "module"), 27 items, 32 minutes, the normal test screen with a timer; it ends at 0:00 by itself. A full test = two sets
 * with the same test_id (the Module 1 set id) in the tab Modules.
 *   Builder (modBuild_): the #54 blueprint slot by slot (Settings mod_slots_m1 / m2h / m2e = "skill band, target, allowed"),
 *   in College Board order: Words in Context → Text Structure → Cross-Text → Central Ideas → Command of Evidence →
 *   Inferences → Standard English Conventions (Boundaries + Form, Structure, and Sense mixed) → Transitions → Rhetorical
 *   Synthesis; inside a band easy → hard. Same sub-skill ≤ 2 (RC.A.2 Precise word ≤ 4); Command of Evidence ≥ 1 textual
 *   and ≥ 1 quantitative. Only live real-test items (modEligible_: CB Question Bank, PDF real-test copies, old items found
 *   in a real-test PDF, and the SV2 book items — Minh 05/12) the student has never seen (any set, Review, assignment,
 *   Placement form), never two of one twin group, no CB practice-test item (tab Module_Rules) nor its twin, no doubt flag.
 *   A short slot: (1) same band, next allowed level → (2) same domain, another skill, target level → (3) same domain,
 *   another skill, next allowed level; never across domains. Each substitution is logged in the Modules row.
 *   Score (modScore_): blended CB table (8 practice tests, raw 0–66) at raw × 66 / n + a difficulty adjustment
 *   (Rasch, E / M / H) = how many more (or fewer) a student of that ability gets on an average CB test than on the items
 *   they had. Shown as a range: one module ± mod_range_one, full ± mod_range_full. An estimate, not a College Board score.
 * Grading is the normal submit (Code.gs): keys never leave the server. Every number is a Settings row (mod_*).
 */
var MOD_TAB = 'Modules', MOD_KIND = 'module';
var MOD_LV_ = ['E', 'M', 'H'];
var MOD_NAMES_ = { M1: 'Module 1', M2E: 'Module 2 (easier)', M2H: 'Module 2 (harder)', FULL: 'Module 1 + Module 2' };
var MOD_DOMS_ = ['RC', 'RI', 'RG', 'RX'];
var MOD_DOM_NAME_ = { RC: 'Craft and Structure', RI: 'Information and Ideas', RG: 'Standard English Conventions', RX: 'Expression of Ideas' };
var MOD_RAW_MAX_ = 66;
// College Board Reading and Writing raw → section score, mean of the 8 practice tests' midpoints (raw 0–66; 🧭 #54 cb_rw_scale.json)
var MOD_BLEND_ = [200, 209.38, 209.38, 209.38, 209.38, 213.75, 220.62, 226.25, 234.38, 241.88, 252.5, 261.25, 271.25, 280, 290, 300.62, 316.25, 330, 340,
  350, 357.5, 363.75, 372.5, 380, 387.5, 395, 402.5, 407.5, 416.25, 426.25, 435, 442.5, 448.75, 456.25, 466.25, 476.25, 485, 493.75, 502.5,
  511.25, 520, 528.75, 538.75, 548.75, 558.75, 568.75, 578.75, 588.75, 600, 611.25, 621.25, 631.25, 641.25, 653.75, 663.75, 673.75, 686.25,
  698.75, 708.75, 720, 730, 741.25, 751.25, 761.25, 773.75, 788.12, 798.12];
// items per CB difficulty in an average practice test (66 items; mean of tests 4, 8, 10 — 🧭 #54 score_check_rw.txt)
var MOD_CB_COUNTS_ = { E: 23.4, M: 17.6, H: 25.0 };

/* ---------------- parameters (Settings, all tunable) ---------------- */
function modLvIdx_(s) { return MOD_LV_.indexOf(String(s || '').trim().toUpperCase()); }
/** 'RC.A E E-M, RG M E-M-H, …' → [{no, band (skill or 'RG'), dom, t: 'E', order: ['E', 'M']}] (order = target, then the other allowed levels). */
function modParseSlots_(txt) {
  return String(txt || '').split(',').map(function (x) { return x.trim(); }).filter(String).map(function (x, i) {
    var m = /^(R[CIGX](?:\.[A-C])?)\s+([EMH])\s+([EMH](?:-[EMH])*)$/i.exec(x);
    if (!m) throw new Error('Settings: module slot "' + x + '" must look like "RC.A E E-M".');
    var t = m[2].toUpperCase(), al = m[3].toUpperCase().split('-').filter(function (l) { return l !== t; });
    return { no: i + 1, band: m[1].toUpperCase(), dom: m[1].toUpperCase().slice(0, 2), t: t, order: [t].concat(al) };
  });
}
function modParseCounts_(txt) {
  var o = {}; String(txt || '').split(/[,;]/).forEach(function (x) { var m = /^\s*([A-Za-z0-9.]+)\s+(\d+)\s*$/.exec(x); if (m) o[m[1]] = Number(m[2]); }); return o;
}
function modParams_(mod) {
  var S = getSettings_(), key = mod === 'M2E' ? 'm2e' : mod === 'M2H' ? 'm2h' : 'm1';
  var slots = modParseSlots_(S['mod_slots_' + key]), bands = [], size = {};
  slots.forEach(function (s) {
    if (!bands.length || bands[bands.length - 1].band !== s.band) bands.push({ band: s.band, dom: s.dom, from: s.no, to: s.no }); else bands[bands.length - 1].to = s.no;
    s.bi = bands.length - 1;
    if (s.band === 'RG') { size['RG.A'] = (size['RG.A'] || 0) + 1; size['RG.B'] = (size['RG.B'] || 0) + 1; } else size[s.band] = (size[s.band] || 0) + 1;
  });
  var caps = modParseCounts_(S.mod_sub_caps), split = modParseCounts_(S.mod_rg_split), quant = {};
  String(S.mod_coe_quant || 'RI.B.4, RI.B.5, RI.B.6').split(/[,\s]+/).filter(String).forEach(function (x) { quant[x.toUpperCase()] = 1; });
  return { mod: mod, slots: slots, bands: bands, size: size, sub_caps: caps, sub_cap: caps.other === undefined ? 2 : caps.other, split: split, quant: quant,
           minutes: Number(S.mod_minutes) || 32 };
}

/* ---------------- the pool: live real-test items, never seen, no CB practice-test item ---------------- */
/** The tab Module_Rules (private Sheet; real qids never go in the repo): rule "practice_test" = a College Board practice-test
 *  item (tests 4–11, 🧭 #54 work/pdf/cb_pt_items.csv) — left out with its twin group; rule "real_old" = an old-app item found
 *  in a real-test PDF (work/pdf/old_confirmed.csv) — the only old-app items a module may use besides mod_book_ok batches. */
var _modRules = null;
function modRules_() {
  if (_modRules) return _modRules;
  var o = { practice_test: {}, real_old: {} };
  try { readTable_('Module_Rules').rows.forEach(function (r) { var k = clean_(r.rule).toLowerCase(), q = clean_(r.qid); if (o[k] && q) o[k][q] = 1; }); } catch (e) {}
  return (_modRules = o);
}
function modCbPt_() { return modRules_().practice_test; }
function modOldOk_() { return modRules_().real_old; }
function modFlags_(r) { return String(r.flags || '').toLowerCase().split(/[,;\s]+/).filter(String); }
/** Why a live item may NOT be in a module ('' = it may). Rule of 🧭 #54 §3 + Minh 05/12 (SV2 book items count as real-test items). */
function modEligible_(r, ptTwins) {
  var S = getSettings_(), b = String(r.batch || ''), q = String(r.qid), fl = modFlags_(r), bookOk = {};
  String(S.mod_book_ok || 'SV2').split(/[,\s]+/).filter(String).forEach(function (x) { bookOk[x.toUpperCase()] = 1; });
  var real = /^(CB|PDF)-/.test(b) || !!bookOk[b.toUpperCase()] || !!modOldOk_()[q];
  if (!real) return 'not a real-test item';
  if (fl.indexOf('book_item') >= 0 && !bookOk[b.toUpperCase()]) return 'book-only';
  if (isYes_(S.mod_exclude_cb_pt)) {
    if (modCbPt_()[q]) return 'CB practice-test item';
    if (r.twin_group && ptTwins && ptTwins[String(r.twin_group)]) return 'twin of a CB practice-test item';
  }
  var doubt = String(S.mod_doubt_flags || 'key_doubt, no_key, source_suspect, not_real_test').toLowerCase().split(/[,;\s]+/).filter(String);
  var bad = fl.filter(function (f) { return doubt.indexOf(f) >= 0; });
  return bad.length ? 'flag ' + bad.join('/') : '';
}
function modPtTwins_() {
  var pt = modCbPt_(), tw = {};
  questionRows_().forEach(function (r) { if (pt[String(r.qid)] && r.twin_group) tw[String(r.twin_group)] = 1; });
  return tw;
}
/** Everything this student has met or will meet: answered, in any of their sets, Review, published assignments for them, Placement forms. */
function modSeen_(codeN) {
  var seen = {};
  readTable_('Responses').rows.forEach(function (r) { if (normCode_(r.student_code) === codeN) seen[String(r.qid)] = 1; });
  readTable_('Sets').rows.forEach(function (s) { if (normCode_(s.student_code) === codeN) setQids_(s).forEach(function (q) { seen[q] = 1; }); });
  readTable_('Review').rows.forEach(function (r) { if (normCode_(r.student_code) === codeN) seen[clean_(r.qid)] = 1; });
  readTable_('Assignments').rows.forEach(function (a) {
    if (String(a.status) === 'published' && String(a.kind) !== MOD_KIND && String(a.kind) !== 'placement' && targetMembers_(a).indexOf(codeN) >= 0) setQids_(a).forEach(function (q) { seen[q] = 1; });
  });
  try { var f = plForms_(); Object.keys(f).forEach(function (k) { seen[f[k]] = 1; }); } catch (e) {}
  return seen;
}
function modRow_(r) {
  var lv = String(r.difficulty || '').toUpperCase(); if (MOD_LV_.indexOf(lv) < 0) return null;
  var sk = clean_(r.skill);
  return { qid: String(r.qid), skill: sk, dom: sk.split('.')[0], sub: clean_(r.subskill).toUpperCase(), lv: lv, twin: String(r.twin_group || '') };
}
function modPool_(codeN) {
  var seen = modSeen_(codeN), twins = {}, ptTw = modPtTwins_();
  questionRows_().forEach(function (r) { var tw = String(r.twin_group || ''); if (tw && seen[String(r.qid)]) twins[tw] = 1; });
  return livePool_().map(function (r) {
    if (seen[String(r.qid)] || (r.twin_group && twins[String(r.twin_group)]) || modEligible_(r, ptTw)) return null;
    var o = modRow_(r); return o && MOD_DOMS_.indexOf(o.dom) >= 0 ? o : null;
  }).filter(Boolean);
}
/** Teacher / test: how many live items a module may use, per skill × difficulty (no student filter). */
function modPoolStats_() {
  var ptTw = modPtTwins_(), o = { n: 0, by: {} };
  livePool_().forEach(function (r) { if (modEligible_(r, ptTw)) return; var x = modRow_(r); if (!x) return; o.n++; var k = x.skill + ' ' + x.lv; o.by[k] = (o.by[k] || 0) + 1; });
  return o;
}

/* ---------------- the builder ---------------- */
function modRand_(seed) { var x = seedOf_(String(seed)) % 2147483647 || 1; return function () { x = (x * 48271) % 2147483647; return (x - 1) / 2147483646; }; }
/** One module for one student → {qids, levels: ['E', …], skills_list, log: [lines], stats}. Throws when the library cannot fill it. */
function modBuild_(codeN, mod, seed) {
  var P = modParams_(mod), rnd = modRand_(seed + '|' + mod), pool = modPool_(codeN);
  var st = { used: {}, twin: {}, skill: {}, sub: {}, picked: [] }, log = [];
  var subCap = function (sub) { return P.sub_caps[sub] !== undefined ? P.sub_caps[sub] : P.sub_cap; };
  var isQ = function (r) { return !!P.quant[r.sub]; };
  /** may r fill slot sl? strict = inside the band's own skill(s) */
  var ok = function (r, sl, lv, strict) {
    if (st.used[r.qid] || (r.twin && st.twin[r.twin]) || r.dom !== sl.dom || r.lv !== lv) return false;
    if (r.sub && (st.sub[r.sub] || 0) >= subCap(r.sub)) return false;
    var inBand = sl.band === 'RG' ? r.dom === 'RG' : r.skill === sl.band;
    if (strict && !inBand) return false;
    if (!strict && inBand) return false;                                         // steps 2–3 = another skill of the domain
    if (!strict && (st.skill[r.skill] || 0) >= (P.size[r.skill] || 0) + 1) return false;   // a stand-in skill: at most one over its own band
    if (strict && sl.want && !sl.relax && r.skill !== sl.want) return false;     // Boundaries 3 + Form, Structure, and Sense 4, planned (rgPlan)
    if (strict && sl.band === 'RI.B') {                                            // ≥ 1 textual and ≥ 1 quantitative
      var mine = st.picked.filter(function (p) { return p.sl.band === 'RI.B'; }), left = P.slots.filter(function (s) { return s.band === 'RI.B'; }).length - mine.length;
      var hasQ = mine.some(function (p) { return isQ(p.r); }), hasT = mine.some(function (p) { return !isQ(p.r); });
      var need = (hasQ ? 0 : 1) + (hasT ? 0 : 1);
      if (left <= need && ((isQ(r) && hasQ) || (!isQ(r) && hasT))) return false;
    }
    return true;
  };
  var choose = function (sl, lv, strict) {
    var c = pool.filter(function (r) { return ok(r, sl, lv, strict); });
    if (!c.length) return null;
    c.forEach(function (r) { r._c = (st.sub[r.sub] || 0) * 3 + (st.skill[r.skill] || 0) * (strict ? 0 : 1) + rnd(); });
    c.sort(function (a, b) { return a._c - b._c; });
    return c[0];
  };
  // Standard English Conventions band: plan its skills first (mod_rg_split, e.g. 3 Boundaries + 4 Form, Structure, and Sense) as a
  // random order with never 3 of one skill in a row, so the band stays mixed whatever its levels
  var rgSl = P.slots.filter(function (s) { return s.band === 'RG'; }), bag = [];
  Object.keys(P.split).forEach(function (k) { for (var n = 0; n < P.split[k]; n++) bag.push(k); });
  if (rgSl.length && bag.length === rgSl.length) {
    for (var tries = 0; tries < 50; tries++) {
      var pl = bag.slice(); for (var x = pl.length - 1; x > 0; x--) { var y = Math.floor(rnd() * (x + 1)), tt = pl[x]; pl[x] = pl[y]; pl[y] = tt; }
      if (!pl.some(function (v, i) { return i >= 2 && v === pl[i - 1] && v === pl[i - 2]; })) { rgSl.forEach(function (s, i) { s.want = pl[i]; }); break; }
    }
  }
  P.slots.forEach(function (sl) {
    var got = null, why = '';
    sl.order.some(function (lv, k) { got = choose(sl, lv, true); if (got && k) why = 'no ' + lv2_(sl.t) + ' → ' + lv2_(lv); return !!got; });                    // (1)
    if (!got && sl.want) {                                                                                                                                  // the other Conventions skill
      sl.relax = true;
      sl.order.some(function (lv, k) { got = choose(sl, lv, true); if (got) why = 'no ' + skillName_(sl.want) + ' item → ' + skillName_(got.skill) + (k ? ' (' + lv2_(lv) + ')' : ''); return !!got; });
    }
    if (!got) sl.order.some(function (lv, k) {                                                                                                              // (2) (3)
      got = choose(sl, lv, false); if (got) why = 'no ' + bandName_(sl.band) + ' item → ' + skillName_(got.skill) + (k ? ' (' + lv2_(lv) + ')' : ''); return !!got;
    });
    if (!got) throw new Error('FORM: Not enough new questions for this module (slot ' + sl.no + '). Ask your teacher.');
    st.used[got.qid] = 1; if (got.twin) st.twin[got.twin] = 1; st.skill[got.skill] = (st.skill[got.skill] || 0) + 1; st.sub[got.sub] = (st.sub[got.sub] || 0) + 1;
    st.picked.push({ sl: sl, r: got });
    if (why) log.push('slot ' + sl.no + ' (' + bandName_(sl.band) + ', ' + lv2_(sl.t) + '): ' + why);
  });
  // inside a band: easier first (as on the real test)
  P.bands.forEach(function (b, bi) {
    var at = []; st.picked.forEach(function (p, i) { if (p.sl.bi === bi) at.push(i); });
    var items = at.map(function (i) { return st.picked[i].r; }).sort(function (x, y) { return modLvIdx_(x.lv) - modLvIdx_(y.lv); });
    at.forEach(function (i, k) { st.picked[i] = { sl: st.picked[i].sl, r: items[k] }; });
  });
  // Standard English Conventions band: never 3 of one skill in a row — swap with an item of the other skill at the same level
  var pk = st.picked, run3 = function (i) { return i >= 2 && pk[i].sl.band === 'RG' && pk[i - 1].sl.band === 'RG' && pk[i - 2].sl.band === 'RG' && pk[i].r.skill === pk[i - 1].r.skill && pk[i].r.skill === pk[i - 2].r.skill; };
  for (var pass = 0; pass < 3; pass++) for (var i = 0; i < pk.length; i++) {
    if (!run3(i)) continue;
    for (var j = 0; j < pk.length; j++) {
      if (j === i || pk[j].sl.band !== 'RG' || pk[j].r.lv !== pk[i].r.lv || pk[j].r.skill === pk[i].r.skill) continue;
      var t = pk[i].r; pk[i] = { sl: pk[i].sl, r: pk[j].r }; pk[j] = { sl: pk[j].sl, r: t };
      if (![i, j, i + 1, i + 2, j + 1, j + 2].filter(function (k) { return k < pk.length && run3(k); }).length) break;
      t = pk[i].r; pk[i] = { sl: pk[i].sl, r: pk[j].r }; pk[j] = { sl: pk[j].sl, r: t };
    }
  }
  var doms = {}; pk.forEach(function (p) { doms[p.r.dom] = (doms[p.r.dom] || 0) + 1; });
  var lvs = { E: 0, M: 0, H: 0 }; pk.forEach(function (p) { lvs[p.r.lv]++; });
  return { qids: pk.map(function (p) { return p.r.qid; }), levels: pk.map(function (p) { return p.r.lv; }), skills_list: pk.map(function (p) { return p.r.skill; }),
           subs_list: pk.map(function (p) { return p.r.sub; }), doms: pk.map(function (p) { return p.r.dom; }), log: log,
           stats: { skills: Object.keys(st.skill).length, doms: doms, levels: lvs, pool: pool.length } };
}
function lv2_(l) { return { E: 'Easy', M: 'Medium', H: 'Hard' }[l] || l; }
function bandName_(b) { return b === 'RG' ? 'Standard English Conventions' : skillName_(b) || b; }

/* ---------------- score ---------------- */
function modP_(th, b) { return 1 / (1 + Math.exp(-(th - b))); }
/** resp: [{lv: 'M', right: true}] → {raw, n, cb_raw, mid, lo, hi}. opt: {full, route ('M2E' / 'M2H' / ''), single ('M1' …)} */
function modScore_(resp, opt) {
  opt = opt || {};
  var S = getSettings_(), step = Number(S.mod_level_step) || 0.5, sd = Number(S.mod_prior_sd) || 3, R = MOD_RAW_MAX_;
  var b = function (lv) { var i = modLvIdx_(String(lv).charAt(0)); return ((i < 0 ? 1 : i) - 1) * 3 * step; };   // E −1.5 · M 0 · H +1.5 (E2 / M2 / H2 on SML's 9 levels)
  var n = resp.length, raw = resp.filter(function (x) { return x.right; }).length;
  if (!n) return null;
  var th = 0;
  for (var it = 0; it < 60; it++) {                                                 // MAP ability (normal prior keeps all-right finite)
    var g = -th / (sd * sd), h = -1 / (sd * sd);
    resp.forEach(function (x) { var p = modP_(th, b(x.lv)); g += (x.right ? 1 : 0) - p; h -= p * (1 - p); });
    var stp = g / h; th -= stp; if (Math.abs(stp) < 1e-7) break;
  }
  var own = resp.reduce(function (a, x) { return a + modP_(th, b(x.lv)); }, 0) * R / n;
  var avg = Object.keys(MOD_CB_COUNTS_).reduce(function (a, k) { return a + MOD_CB_COUNTS_[k] * modP_(th, b(k)); }, 0);
  var cbRaw = Math.max(0, Math.min(R, raw * R / n + (avg - own)));
  var mid = modTable_(cbRaw);
  if (opt.route === 'M2E' || opt.single === 'M2E') mid = Math.min(mid, Number(S.mod_easy_cap) || 800);
  if (opt.full && opt.route === 'M2H') mid = Math.max(mid, Number(S.mod_hard_floor) || 200);
  var half = opt.full ? Number(S.mod_range_full) || 40 : Number(S.mod_range_one) || 60;
  var r10 = function (x) { return Math.round(x / 10) * 10; };
  return { raw: raw, n: n, cb_raw: round_(cbRaw, 1), theta: round_(th, 2), mid: r10(mid), lo: Math.max(200, r10(mid - half)), hi: Math.min(800, r10(mid + half)) };
}
/** The blended table at a (fractional) raw score 0–66. */
function modTable_(raw) {
  var x = Math.max(0, Math.min(MOD_RAW_MAX_, Number(raw) || 0)), i0 = Math.floor(x), f = x - i0;
  return MOD_BLEND_[i0] * (1 - f) + MOD_BLEND_[Math.min(MOD_RAW_MAX_, i0 + 1)] * f;
}

/* ---------------- sets of a module assignment ---------------- */
function modModeOf_(a) { var f = String(a.form || '').trim().toUpperCase(); return MOD_NAMES_[f] ? f : 'M1'; }
function modRows_() { try { return readTable_(MOD_TAB).rows; } catch (e) { return []; } }
function modRecord_(setId) { return modRows_().filter(function (r) { return String(r.set_id) === String(setId); })[0] || null; }
function modTestRows_(testId) { return modRows_().filter(function (r) { return String(r.test_id) === String(testId); }).sort(function (a, b) { return a._row - b._row; }); }
function ensureModTab_() { if (!hasTab_(MOD_TAB)) ensureTabs_(); }
function modItems_() { return modParseSlots_(getSettings_().mod_slots_m1).length || 27; }
/** Makes one module set (+ its Modules row). The caller holds the script lock. */
function modCreateSet_(c, a, mod, testId, mode) {
  var setId = newSetId_(c), b = modBuild_(c, mod, setId);
  appendObjects_('Sets', [{ set_id: setId, student_code: c, kind: MOD_KIND, assignment_id: String(a.assignment_id), skill: '', n: b.qids.length, qids: b.qids.join(','),
                            level_at_start: mod, slots: b.levels.join(','), created_at: nowIso_(), status: 'in_progress', events_saved: 0, last_saved_at: nowIso_() }]);
  ensureModTab_();
  appendObjects_(MOD_TAB, [{ set_id: setId, student_code: c, assignment_id: String(a.assignment_id), test_id: testId || setId, mode: mode, module: mod, n: b.qids.length,
                             levels: b.levels.join(' '), subs: txt_(b.log.join('\n')), stats: txt_(JSON.stringify(b.stats)), built_at: nowIso_() }]);
  return { ok: true, set_id: setId, n: b.qids.length, module: mod };
}
/** startAssignment of kind module: the open module, else the next one (Module 2 of a full test), else done. */
function startModule_(a, c) {
  var mode = modModeOf_(a);
  var sets = readTable_('Sets').rows.filter(function (s) { return normCode_(s.student_code) === c && String(s.assignment_id) === String(a.assignment_id) && String(s.status) !== 'abandoned'; });
  var open = sets.filter(function (s) { return isOpenStatus_(s.status); })[0];
  if (open) return { ok: true, set_id: String(open.set_id), resumed: true, n: Number(open.n) || 0 };
  if (!sets.length) return modCreateSet_(c, a, mode === 'FULL' ? 'M1' : mode, '', mode);
  var done = sets.filter(isFinished_);
  if (mode === 'FULL' && done.length === 1) { var nx = modNext_(done[0], a, c); if (nx) return nx; }
  return { ok: true, set_id: String(done[done.length - 1].set_id), resumed: true, done: true };
}
/** Module 1 of a full test is in: route by its raw score (Settings mod_route_raw, ≥ 16 of 27 → harder) → Module 2 set. */
function modNext_(m1, a, c) {
  var rec = modRecord_(m1.set_id) || {}, raw = Number(rec.raw);
  if (rec.raw === '' || rec.raw === undefined) raw = Number(m1.first_try) || 0;
  var route = raw >= (Number(getSettings_().mod_route_raw) || 16) ? 'M2H' : 'M2E';
  if (rec._row) updateRow_(MOD_TAB, rec._row, { route: route });
  return modCreateSet_(c, a, route, String(m1.set_id), 'FULL');
}
/** After the normal submit of a module set: raw + domains on its Modules row; a full test's Module 1 → Module 2;
 *  the last module → the score of the test. Returns {next: {set_id}} or {final: true}. */
function modAfterSubmit_(s, rows) {
  ensureModTab_();
  var rec = modRecord_(s.set_id); if (!rec) return { final: true };
  var raw = rows.filter(function (r) { return Number(r.try1_correct) === 1; }).length;
  updateRow_(MOD_TAB, rec._row, { raw: raw, by_domain: modDomainsText_(rows), finished_at: nowIso_() });
  if (String(rec.mode) === 'FULL' && String(rec.module) === 'M1') {
    var a = readTable_('Assignments').rows.filter(function (x) { return String(x.assignment_id) === String(s.assignment_id); })[0];
    if (a) return { next: modNext_(s, a, normCode_(s.student_code)) };
  }
  var tr = modTestRows_(rec.test_id), all = [];
  tr.forEach(function (t) { all = all.concat(String(t.set_id) === String(rec.set_id) ? rows : responsesOf_(t.set_id)); });
  var route = tr.length > 1 ? String(tr[tr.length - 1].module) : '';
  var sc = modScore_(all.map(function (r) { return { lv: String(r.difficulty || 'M').toUpperCase(), right: Number(r.try1_correct) === 1 }; }),
                     { full: tr.length > 1, route: route, single: tr.length > 1 ? '' : String(rec.module) });
  var me = modRecord_(s.set_id);
  if (sc && me) updateRow_(MOD_TAB, me._row, { route: route, cb_raw: sc.cb_raw, score_lo: sc.lo, score_hi: sc.hi, score_mid: sc.mid });
  return { final: true };
}
function modDomainsText_(rows) {
  var d = modDomains_(rows); return MOD_DOMS_.map(function (k) { return k + ' ' + d[k].right + '/' + d[k].n; }).join(' · ');
}
function modDomains_(rows) {
  var o = {}; MOD_DOMS_.forEach(function (k) { o[k] = { right: 0, n: 0 }; });
  rows.forEach(function (r) { var k = clean_(r.skill).split('.')[0]; if (!o[k]) return; o[k].n++; if (Number(r.try1_correct) === 1) o[k].right++; });
  return o;
}

/* ---------------- what the student / teacher see ---------------- */
function modTitle_(s) {
  var rec = modRecord_(s.set_id), mod = String(s.level_at_start || (rec && rec.module) || 'M1');
  return assignmentTitle_(s.assignment_id) + ' · ' + (mod === 'M1' ? 'Module 1' : 'Module 2');
}
/** The test screen profile of a module: one timed part (Settings mod_minutes); Module 2 of a full test starts by itself. */
function modProfile_(s, n) {
  var rec = modRecord_(s.set_id) || {}, mod = String(s.level_at_start || rec.module || 'M1'), mins = Number(getSettings_().mod_minutes) || 32;
  var p = setProfile_(s, n);
  p.untimed = false; p.title = modTitle_(s); p.module = true;
  p.auto_begin = String(rec.mode) === 'FULL' && mod !== 'M1'; p.next_module = String(rec.mode) === 'FULL' && mod === 'M1'; p.part_word = 'module';
  p.parts[0].title = mod === 'M1' ? 'Module 1' : 'Module 2'; p.parts[0].time_limit_sec = mins * 60;
  p.parts[0].directions_html = '<p>This module tests key reading and writing skills. Each question has one or more short passages, which may include ' +
    'a table or a graph. Read each passage and question carefully, then choose the best answer based on the passage(s). Every question is ' +
    'multiple-choice with four answer choices and one best answer. You can mark questions to come back to and check your work on the review ' +
    'page before you submit. At 0:00 the module ends and your answers are submitted.</p>';
  return p;
}
/** Result of a module set (the whole test for a full one) = the normal set report (resultCore_: skills, types of mistakes,
 *  times + slow / rush, first try / best, fix, asked; one question grid per module) + the score header on top: range, route,
 *  4 domains; teacher: raw per module, route, substitutions. */
function modResultView_(s, asTeacher) {
  var rec = modRecord_(s.set_id) || { test_id: s.set_id, module: s.level_at_start, mode: '' };
  var tr = modTestRows_(rec.test_id || s.set_id), setsById = {};
  if (!tr.length) tr = [{ set_id: s.set_id, module: s.level_at_start || 'M1', n: s.n }];
  var last = tr[tr.length - 1] || rec;
  readTable_('Sets').rows.forEach(function (x) { setsById[String(x.set_id)] = x; });
  var all = [], parts = [], mods = [], lastSet = s, multi = tr.length > 1;
  tr.forEach(function (t, i) {
    var ss = setsById[String(t.set_id)], done = !!(ss && isFinished_(ss));
    var rs = (done ? responsesOf_(t.set_id) : []).map(function (r) {
      var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c._m = i; c._lab = 'Q' + r.order + (multi ? ' (M' + (i + 1) + ')' : ''); return c;
    });
    if (done) { lastSet = ss; if (rs.length) parts.push({ part: 'M' + (i + 1), title: i ? 'Module 2' : 'Module 1', rows: rs }); }
    all = all.concat(rs);
    var o = { set_id: String(t.set_id), title: i ? 'Module 2' : 'Module 1', right: rs.filter(function (r) { return Number(r.try1_correct) === 1; }).length, n: Number(t.n) || rs.length, done: done };
    if (asTeacher) { o.module = String(t.module); o.name = MOD_NAMES_[String(t.module)] || ''; o.subs = String(t.subs || '').replace(/^'/, '').split('\n').filter(String); o.levels = String(t.levels || ''); }
    mods.push(o);
  });
  var v = resultCore_(lastSet, all, asTeacher, { title: assignmentTitle_(s.assignment_id), parts: parts });
  var full = String(rec.mode) === 'FULL', finished = mods.every(function (m) { return m.done; }) && (!full || mods.length > 1);
  var d = modDomains_(all), sc = finished && last.score_lo !== '' && last.score_lo !== undefined ? { lo: Number(last.score_lo), hi: Number(last.score_hi) } : null;
  v.session_id = String(s.set_id); v.kind = MOD_KIND; v.module = true; v.score = sc; v.one_module = !full; v.finished = finished;
  v.route = full && mods.length > 1 ? (String(tr[1].module) === 'M2H' ? 'harder' : 'easier') : '';
  v.score_label = 'Estimated SAT Reading and Writing score'; v.n_per_module = modItems_(); v.raw_max = MOD_RAW_MAX_;
  v.domains = MOD_DOMS_.map(function (k) { return { name: MOD_DOM_NAME_[k], right: d[k].right, n: d[k].n }; });
  if (asTeacher) { v.modules = mods; v.mode = String(rec.mode || ''); v.cb_raw = last.cb_raw === '' || last.cb_raw === undefined ? null : Number(last.cb_raw); v.route_raw = Number(getSettings_().mod_route_raw) || 16; }
  return v;
}
/** The set of the same test that holds this question (Result / Go over / Fix / Ask of a full test use one set id). */
function modSetOf_(setId, qid) {
  var rec = modRecord_(setId); if (!rec) return String(setId);
  var hit = modTestRows_(rec.test_id).filter(function (t) { var ss = findSet_(t.set_id); return ss && setQids_(ss).indexOf(String(qid)) >= 0; })[0];
  return hit ? String(hit.set_id) : String(setId);
}
/** All answers of the test (both modules), for the "best" line of Fix. */
function modTestResponses_(setId) {
  var rec = modRecord_(setId); if (!rec) return responsesOf_(setId);
  var out = []; modTestRows_(rec.test_id).forEach(function (t) { out = out.concat(responsesOf_(t.set_id)); }); return out;
}
function modPart_(d, part, title) {
  var p0 = d.parts[0] || {};
  return { part: part, title: title, layout: p0.layout || 'split', choices: 4, calculator: false, reference: false, annotate: true, directions_html: '' };
}
/** Read-only review of the whole test (Module 1 + Module 2 as two parts), never a key. */
function modReviewData_(s, asTeacher) {
  var rec = modRecord_(s.set_id) || { test_id: s.set_id }, tr = modTestRows_(rec.test_id || s.set_id), parts = [], qs = [];
  if (!tr.length) tr = [{ set_id: s.set_id, module: s.level_at_start || 'M1' }];
  tr.forEach(function (t, i) {
    var ss = findSet_(t.set_id); if (!ss || !isFinished_(ss)) return;
    var d = reviewData_(ss, responsesOf_(t.set_id), asTeacher), part = 'M' + (i + 1), title = i ? 'Module 2' : 'Module 1';
    parts.push(modPart_(d, part, title));
    d.questions.forEach(function (q) { q.part = part; q.label = 'Q' + q.no + (tr.length > 1 ? ' (M' + (i + 1) + ')' : ''); q.set_id = String(t.set_id); qs.push(q); });
  });
  return { ok: true, session_id: String(s.set_id), form_id: String(s.set_id), title: assignmentTitle_(s.assignment_id), question_font: 'serif', reference_sheet: '',
           parts: parts, questions: qs, settings: {} };
}
/** Teacher: the latest finished test range per student ({CODE: {lo, hi, date, full}}). */
function modLatest_() {
  var out = {};
  modRows_().forEach(function (r) {
    if (r.score_lo === '' || r.score_lo === undefined) return;
    var c = normCode_(r.student_code), ms = toMs_(r.finished_at);
    if (!out[c] || ms >= out[c].ms) out[c] = { lo: Number(r.score_lo), hi: Number(r.score_hi), date: dateStr_(r.finished_at), full: String(r.mode) === 'FULL', ms: ms };
  });
  Object.keys(out).forEach(function (k) { delete out[k].ms; });
  return out;
}
/** A second submit of Module 1 of a full test (lost answer, retry): its Module 2 when that one is still open. */
function modOpenNext_(s) {
  var rec = modRecord_(s.set_id); if (!rec || String(rec.mode) !== 'FULL' || String(rec.module) !== 'M1') return null;
  var m2 = modTestRows_(rec.test_id)[1]; if (!m2) return null;
  var ss = findSet_(m2.set_id); return ss && isOpenStatus_(ss.status) ? String(m2.set_id) : null;
}
/** Home card of a module assignment for one student (null = nothing left to do). */
function modCardFor_(a, c, sets) {
  var mode = modModeOf_(a), mine = sets.filter(function (x) { return String(x.assignment_id) === String(a.assignment_id) && String(x.status) !== 'abandoned'; });
  var open = mine.filter(function (x) { return isOpenStatus_(x.status); })[0], done = mine.filter(isFinished_), per = modItems_();
  if (!open && done.length && (mode !== 'FULL' || done.length >= 2)) return null;
  var stt = open ? parseState_(open) || {} : {}, ps = (stt.parts || {})[SET_PART] || {};
  return { module: true, mode: mode, n: mode === 'FULL' ? 2 * per : per, per_module: per, minutes: Number(getSettings_().mod_minutes) || 32, n_modules: mode === 'FULL' ? 2 : 1,
           set_id: open ? String(open.set_id) : '', answered: Object.keys(ps.ans || {}).length, on_module: open ? (String(open.level_at_start) === 'M1' ? 1 : 2) : (done.length ? 2 : 1) };
}
/** Fix wrong answers of a module test: the open questions of both modules (each Check goes to the module that holds it). */
function modFix_(code, s) {
  var rec = modRecord_(s.set_id) || { test_id: s.set_id }, tr = modTestRows_(rec.test_id || s.set_id), d0 = null, qs = [], parts = [];
  if (!tr.length) tr = [{ set_id: s.set_id }];
  tr.forEach(function (t, i) {
    var ss = findSet_(t.set_id); if (!ss || !isFinished_(ss)) return;
    var d = getFix(code, String(t.set_id), true);
    if (!d0) d0 = d;
    var part = 'M' + (i + 1);
    parts.push(modPart_(d, part, i ? 'Module 2' : 'Module 1'));
    d.questions.forEach(function (q) { q.part = part; q.label = 'Q' + q.no + (tr.length > 1 ? ' (M' + (i + 1) + ')' : ''); qs.push(q); });
  });
  if (!d0) throw new Error('SESSION: This set has not been submitted yet.');
  var all = modTestResponses_(s.set_id);
  d0.session_id = String(s.set_id); d0.form_id = String(s.set_id); d0.title = assignmentTitle_(s.assignment_id); d0.parts = parts; d0.questions = qs;
  d0.best = { right: all.filter(function (r) { return Number(r.best_correct) === 1; }).length, n: all.length };
  delete d0.fk;                                                    // its key is sealed with one module's set id
  return d0;
}
