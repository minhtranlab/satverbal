# Test harness
Runs the real `src/` server code in an in-memory Apps Script + Sheet mock (`gas.js`), and the real client in Chromium (`h.js`, `server.js`).
Library = `fixtures/library` (made-up SAT Verbal batches FX1–FX5: invented passages, MCQ only, R skills; regenerate with `python3 make_fixtures.py`). `bash run_ci.sh` = everything CI runs.
