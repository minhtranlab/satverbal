#!/usr/bin/env python3
"""SAT Reading and Writing time per question (SC FINAL 2026-11-10, public pacing sources, no question data) → src/TimeNorms.gs =
the default content of the Sheet tab Time_Norms. College Board RW skill codes → SVL R codes; one '*' row per difficulty (mean).
   python3 tools/build_time_norms.py "<SML project folder>/reuse/taxonomy/sat_time_norms.csv"
At runtime the Time_Norms tab (Minh can edit it) wins; this file is the fallback and the content written when the tab is created."""
import csv, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
# Command of Evidence is ONE skill in SVL (RI.B): it takes the textual row (quantitative items are slower: per-sub-skill norms later)
CB2R = {'INI.CID': 'RI.A', 'INI.COE-T': 'RI.B', 'INI.INF': 'RI.C', 'CAS.WIC': 'RC.A', 'CAS.TSP': 'RC.B', 'CAS.CTC': 'RC.C',
        'EOI.SYN': 'RX.A', 'EOI.TRA': 'RX.B', 'SEC.BOU': 'RG.A', 'SEC.FSS': 'RG.B'}
rows = list(csv.reader(open(sys.argv[1], encoding='utf-8')))
head = ['section', 'skill', 'difficulty', 'qtype', 'target_sec', 'fast_below_sec', 'slow_above_sec']
assert rows[0] == head, rows[0]
out, by = [head], {}
for r in rows[1:]:
    if r[0] != 'RW' or r[1] not in CB2R: continue
    out.append(['RW', CB2R[r[1]]] + r[2:]); by.setdefault(r[2], []).append(r)
for d in 'EMH':
    xs = by[d]; t = round(sum(int(x[4]) for x in xs) / len(xs))
    out.append(['RW', '*', d, 'mcq', str(t), str(round(t / 2)), str(round(t * 1.5))])
src = ('// GENERATED from SML reuse/taxonomy/sat_time_norms.csv (RW rows; SC, FINAL 2026-11-10) by tools/build_time_norms.py.\n'
       '// Default content of the Sheet tab Time_Norms; the tab (editable by Minh) is what the app reads.\n'
       'var TIME_NORMS_DEFAULT_ = ' + json.dumps(out) + ';\n')
open(os.path.join(HERE, '..', 'src', 'TimeNorms.gs'), 'w', encoding='utf-8').write(src)
print('TimeNorms.gs: %d rows' % (len(out) - 1))
