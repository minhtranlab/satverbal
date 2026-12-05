/**
 * SAT Verbal Lib — Sheet update after a new version (Test Zone pattern). Runs once per deploy (stamp = APP_VERSION +
 * APP_BUILD, the commit id the Action writes into Code.gs). Each step is safe to repeat:
 *   ensureTabs_ → ensureSettingsRows_ → syncSheetTexts_ → ensureTimeNorms_ → syncSkills_ → syncLibrary_ → syncStudents_ (codes,
 *   classes mirror) → syncTaggedReview_ (Sheet tags → Review) → backfillAskTags_ (#71) → ensureMistakeDropdown_ → checkSheet_
 * Then Settings row `code_version` = the stamp (its meaning cell = when it ran + a one-line result).
 * Who starts it: 1. the GitHub Action, right after the deploy, opens <web app URL>?update=1 (doGet);
 *                2. fallback: run updateAfterNewVersion in the Apps Script editor (also the one-time authorization).
 * The ?update=1 answer is one line of status text: no Sheet data ever goes back to the caller.
 */
var UPDATE_SETTING = 'code_version';
var UPDATE_PREFIX = 'SAT Verbal Lib update: ';

function stamp_() { return APP_VERSION + ' · ' + APP_BUILD; }

/** SVL #55 (Math Gym #97) the answer names the build FIRST ("SAT Verbal Lib update: done · build f0cdafb · v0.6.0 (…)") so the
 *  Action (tools/after_deploy.sh) can check, within its first 400 characters, that the version it just deployed answered. */
function runUpdateIfNeeded_() {
  var tail = ' · build ' + APP_BUILD + ' · ' + APP_VERSION;
  var lock = scriptLock_();
  if (!lock.tryLock(20000)) return UPDATE_PREFIX + 'busy (another update is running)' + tail;
  try {
    if (String(currentStamp_().value) === stamp_()) return UPDATE_PREFIX + 'already up to date' + tail;
    return UPDATE_PREFIX + doUpdate_().status + tail;
  } finally { lock.releaseLock(); }
}

/** Editor (owner): always runs. Also the function Minh runs once to give the app its permissions. */
function updateAfterNewVersion() {
  requireEditor_();
  var lock = scriptLock_();
  lock.waitLock(30000);
  try {
    var r = doUpdate_();
    console.log(r.line);
    try { SpreadsheetApp.getActive().toast(r.line, 'SAT Verbal Lib ' + APP_VERSION, 10); } catch (e) {}
  } finally { lock.releaseLock(); }
}

function currentStamp_() {
  try {
    var row = readTable_('Settings').rows.filter(function (r) { return String(r.key).trim() === UPDATE_SETTING; })[0];
    return row || { _row: 0, value: '' };
  } catch (e) { return { _row: 0, value: '' }; }
}

function doUpdate_() {
  var steps = [['tabs', ensureTabs_], ['settings', ensureSettingsRows_], ['texts', syncSheetTexts_], ['time norms', ensureTimeNorms_],
               ['skills', syncSkills_], ['skill profile', ensureSkillProfile_], ['library', syncLibrary_], ['students', syncStudents_], ['tags', syncTaggedReview_], ['asks backfill', backfillAskTags_],
               ['svl v0.2 defaults', svlV02Defaults_], ['dropdown', ensureMistakeDropdown_], ['check', checkSheet_], ['cache', flushTabCache_]];
  var notes = [], failed = 0, log = [];
  _forceFresh = true; _readMode = 'fresh'; _tables = {};               // the update reads and writes the Sheet itself (row numbers)
  steps.forEach(function (s) {
    try { var msg = String(s[1]() || ''); log.push('[' + s[0] + '] ' + msg); notes.push(msg); }
    catch (err) { failed++; notes.push(s[0] + ' FAILED'); log.push('[' + s[0] + '] FAILED: ' + (err && err.stack || err)); }
  });
  _forceFresh = false;
  console.log('UPDATE ' + stamp_() + '\n' + log.join('\n'));
  var line = nowIso_() + ' · ' + notes.join(' · ');
  if (!failed) writeStamp_(line);   // a failed step leaves the old stamp → the next ping / editor run tries again
  return { status: failed ? 'FAILED (' + failed + ' step(s), see Apps Script Executions log)' : 'done', line: line };
}

function writeStamp_(line) {
  var cur = currentStamp_();
  var fields = { key: UPDATE_SETTING, value: txt_(stamp_()), meaning: SETTING_MEANINGS_.code_version + ' Last run: ' + line.slice(0, 1500) };
  if (cur._row) updateRow_('Settings', cur._row, fields); else appendObjects_('Settings', [fields]);
}

/** SVL #4 (v0.2): two defaults changed after the Sheet was made (v0.1). Each one is replaced only while it still holds the
 *  v0.1 content (an edit by Minh is kept). Safe to repeat. */
var SVL_V01_MISTAKES_ = "Concept Gap; Didn't Understand The Question; Misread A Detail; Careless Calculation; Wrong Input/Format; Others; Not A Mistake";
function svlV02Defaults_() {
  var notes = [];
  var row = readTable_('Settings').rows.filter(function (r) { return String(r.key).trim() === 'mistake_types'; })[0];
  if (row && String(row.value).trim() === SVL_V01_MISTAKES_) {
    updateRow_('Settings', row._row, { value: SETTINGS_DEFAULTS_.mistake_types }); notes.push('mistake types: Verbal list');
  }
  var sh = ss_().getSheetByName(TIME_NORMS_TAB);
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
    var v01 = v.length === 33 && v.every(function (r) { return String(r[0]) === 'RW' && /^(R[ICXG]\.[A-C]|\*)$/.test(String(r[1])); });
    if (v01) {
      sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
      var rows = TIME_NORMS_DEFAULT_.slice(1).map(function (r) { return r.map(function (x, j) { return j >= 4 ? Number(x) : x; }); });
      sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
      _timeNorms = null; notes.push('time norms: 71 s for every skill');
    }
  }
  return notes.join(', ') || 'v0.2 defaults: nothing to change';
}
