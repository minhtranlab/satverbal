// SVL #4 (Brain 02/12): start with ≈71 s per question for every skill (the real test: 32 min / 27 questions), fast 0.5× / slow 1.5×.
// Per-skill norms later from the first weeks of data (tools/build_time_norms.py can still write the per-skill RW table from SML's
// reuse/taxonomy/sat_time_norms.csv). Default content of the Sheet tab Time_Norms; the tab (editable by Minh) is what the app reads.
var TIME_NORMS_DEFAULT_ = [["section", "skill", "difficulty", "qtype", "target_sec", "fast_below_sec", "slow_above_sec"], ["RW", "*", "E", "mcq", "71", "36", "107"], ["RW", "*", "M", "mcq", "71", "36", "107"], ["RW", "*", "H", "mcq", "71", "36", "107"]];
