# SAT Verbal Lib (SVL)

SAT Reading and Writing practice library for Minh's students: a student signs in with a code, picks one College Board skill
and 5 / 10 / 20 questions, works with no timer (time per question is recorded), submits, sees **First Try** / **Best Score**
and the questions by skill. Every question = a passage on the left, the question and 4 choices on the right (Bluebook look:
highlight + note toolbar, ABC eliminator, Mark for Review). Correct answers are never shown to students.

Engine and look copied from [minhtranlab/satmath](https://github.com/minhtranlab/satmath) (SAT Math Lib) @ `97a6a83`
(v0.21.2), which came from Test Zone v1.13 — copy, then cut; no shared code link. Math-only parts are dropped (grid-in,
Desmos, reference sheet, MathJax / MathQuill, placement test, real-test module, book homework, QK level imports).

**This repo is PUBLIC: code only.** Question text, passages, figures, answer keys, explanations, student data, codes and
tokens never go in here (CI `tests/no_leak_test.js` checks every file). Tests use the made-up fixture batches `FX1`–`FX5` only.

## Where things are
| What | Where |
|---|---|
| Web app | Google Apps Script BOUND to the Sheet "SAT Verbal Lib – Data" (`SHEET_ID` in `src/Code.gs`; empty until the Sheet exists). Script id in `.clasp.json`, web-app deployment id in `.deployment` → `https://script.google.com/macros/s/<.deployment>/exec` |
| Nice link | `https://minhtranlab.github.io/satverbal/` = `site/` (iframe of the web app, `noindex`), published to `gh-pages` by the GitHub Action (job `site`, see How to ship) or by hand with `bash tools/publish_site.sh` |
| Question library (private) | Drive folder "SAT Verbal Lib - Library" (`LIBRARY_FOLDER_ID` in `src/Code.gs`): `questions/<BATCH>.json` + `figures/<BATCH>/*.png` |
| Project folder (private) | Minh's Mac `~/Desktop/01 - Tutoring/Project SAT Verbal Library/` (Brain, tickets, taxonomy, data, QA) |
| Code | `src/` — `Code.gs` (web app, sign-in, sets, grading MCQ only, result, teacher) · `Library.gs` · `Select.gs` · `Report.gs` · `Teacher.gs` + `TeacherPage.html` · `WithTeacher.gs` (Practise with teacher: Present + Control) · `MySkills.gs` · `Profile.gs` · `TimeNorm.gs` · `Setup.gs` · `SheetText.gs` · `Update.gs` · `Perf.gs` · `Skills.gs` + `TimeNorms.gs` (generated) · `Index/Client/Styles.html` |
| Tests | `tests/run_ci.sh` (what CI runs): server suites on the Apps Script mock + Chromium suites; `verbal3_test.js` = the SVL checks |
| Tools | `tools/build_skills.py` (SVL taxonomy → `Skills.gs`) · `tools/build_time_norms.py` (RW norms → `TimeNorms.gs`) · `tools/build_library.py` · `tools/upload_library.mjs` · `tools/clasp_login.mjs` · `tools/publish_site.sh` + `tools/check_site.sh` (Pages) |

## Skills (R codes)
4 domains `RI` Information and Ideas · `RC` Craft and Structure · `RX` Expression of Ideas · `RG` Standard English Conventions;
10 skills named like the College Board website (`RI.A` … `RG.B`), 40 short English sub-skills (`RI.A.1` …). Rebuild:
`python3 tools/build_skills.py "<SVL>/taxonomy/svl_skills.csv" "<SVL>/taxonomy/skill_profile.csv"`.
Short question codes: `RE12`, `RM7`, `RH3` (teacher only).

## How to ship
Push to `main` → GitHub Action: tests → `clasp push --force` → new version of the same web-app deployment (`.deployment`)
→ `<web app>?update=1` runs the Sheet update once for this commit. `.deployment` empty or secret `CLASPRC_JSON` missing = tests
only, nothing deployed. `git pull --rebase` before every push.

The same push to `main` also runs job `site` (SVL #57; after the tests, `no_leak` again): `tools/publish_site.sh` copies `site/`
(+ `.nojekyll`, nothing else; any other file in `site/` stops it) to the `gh-pages` branch and commits only when it differs —
so the nice link follows `site/` by itself — then `tools/check_site.sh` waits (≤ 10 min, back-off 10 → 60 s) until
`https://minhtranlab.github.io/satverbal/` serves every file of `site/` with the same sha-256 and fails the job, naming the
files, if not. Only this job may write (`contents: write`, for `gh-pages`); the rest of the workflow stays read-only.
By hand (e.g. the Action is off): `bash tools/publish_site.sh && bash tools/check_site.sh` from the repo root.

The bound script is made with the Apps Script API `projects.create` + `parentId` = the Sheet id (clasp 3.4.1 `create` ignores
`--parentId`). Minh does himself: clasp login (`node tools/clasp_login.mjs start` → Allow → `finish '<address>'`) and the repo secret
`CLASPRC_JSON`, authorize the web app once (`updateAfterNewVersion` in the editor → Allow), type `teacher_code` in Settings,
turn on GitHub Pages (`gh-pages`).

## Version
v0.1.0 (2026-12-02): first SVL — the SML v0.21.2 engine (incl. #117 Live race fix, #118/#119 Present + Control, #120 My progress
line chart), Verbal look, R skills, MCQ only, made-up fixtures.
v0.6.2 (2026-12-07, SVL #57): the GitHub Action publishes `site/` to `gh-pages` by itself when it changes and checks the live files
(job `site`); before, `gh-pages` was only published by hand and had stayed at #3 until #56.
