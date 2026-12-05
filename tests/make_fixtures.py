#!/usr/bin/env python3
"""Made-up fixture library for tests + the live smoke test (SAT Verbal Lib). Own invented passages, no real SAT question,
no item from the old SAT Vocab App. Same batch / qid / difficulty layout as the SAT Math Lib fixtures, so the engine suites
keep their meaning; every item is multiple choice with a passage (layout 'split'), skills are the SVL R codes.
   python3 tests/make_fixtures.py   →  tests/fixtures/library/questions/FX1…FX6.json + figures/FX1/*.png"""
import json, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, 'fixtures', 'library')
os.makedirs(os.path.join(LIB, 'questions'), exist_ok=True)
os.makedirs(os.path.join(LIB, 'figures', 'FX1'), exist_ok=True)

def fig_bars(path):
    """A made-up bar graph: visitors (thousands) to an invented museum, 2019–2022."""
    W, H = 640, 400
    im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im)
    ox, oy = 80, 340
    for j in range(0, 6): d.line([(ox, oy - j * 50), (ox + 500, oy - j * 50)], fill=225)
    d.line([(ox, 20), (ox, oy)], fill=0, width=2); d.line([(ox, oy), (ox + 520, oy)], fill=0, width=2)
    for i, v in enumerate([2, 3, 5, 4]):
        x = ox + 40 + i * 120; d.rectangle([x, oy - v * 50, x + 70, oy], fill=90)
        d.text((x + 18, oy + 8), str(2019 + i), fill=0)
    d.text((ox - 60, 14), 'visitors', fill=0)
    im.save(path, optimize=True)

def fig_table(path):
    """SVL #14: a made-up wide table (CB-style crop, 200 dpi): rainfall (mm) in invented towns."""
    W, H = 1100, 300
    im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im)
    d.text((380, 8), 'Made-up Rainfall in Four Invented Towns (mm)', fill=0)
    for r in range(5): d.line([(20, 40 + r * 60), (W - 20, 40 + r * 60)], fill=0, width=2)
    for c in range(5): d.line([(20 + c * 265, 40), (20 + c * 265, 280)], fill=0, width=2)
    for r, row in enumerate([['Town', '2019', '2020', '2021'], ['Larkfield', '410', '388', '402'], ['Corrow', '512', '530', '498'], ['Querrin', '275', '301', '290']]):
        for c, v in enumerate(row): d.text((40 + c * 265, 62 + r * 60), v, fill=0)
    im.save(path, optimize=True)

PLACES = ['Larkfield', 'Brennmoor', 'Oskaville', 'Tamsin Bay', 'Corrow', 'Hallet Point', 'Minsk Hollow', 'Querrin']
THINGS = ['a seed library', 'a tide clock', 'a glass orchard', 'a paper bridge', 'a reed choir', 'a salt road', 'a lantern market', 'a moss garden']
PEOPLE = ['Ada Venn', 'Rui Talmadge', 'Ines Okoro', 'Tomas Ewer', 'Lena Marsh', 'Kofi Brandt', 'Mira Sol', 'Paul Ostrow']

def passage(n, sk):
    p, t, w = PLACES[n % 8], THINGS[(n // 2) % 8], PEOPLE[(n // 3) % 8]
    if sk == 'RC.C':
        return ('<p><b>Text 1</b></p><p>Made-up text %d. Some historians of %s argue that %s was built mainly for visitors, '
                'because its first guidebooks were printed for travelers.</p><p><b>Text 2</b></p><p>The researcher %s disagrees: '
                'town records show that residents used %s every week long before any guidebook appeared.</p>') % (n, p, t, w, t)
    if sk == 'RX.A':
        return ('<p>While researching a topic, a student has taken the following notes (made-up item %d):</p><ul>'
                '<li>%s is a small town.</li><li>In 1921, its residents built %s.</li><li>%s studied it in 2019.</li>'
                '<li>%s found that it was used every week.</li></ul>') % (n, p, t, w, w.split()[0])
    if sk == 'RX.B':
        return ('<p>Made-up text %d. The residents of %s built %s in 1921. ______ visitors began to arrive only decades later, '
                'after a newspaper described it.</p>') % (n, p, t)
    if sk in ('RG.A', 'RG.B'):
        return ('<p>Made-up text %d. In 1921, the residents of %s built %s ______ it is still used every week by '
                'people who live nearby.</p>') % (n, p, t)
    return ('<p>Made-up text %d. In 1921, the residents of %s built %s. For many years it was known only to the people who lived '
            'nearby. In 2019, the researcher %s studied the town records and found that it had been used every week.</p>') % (n, p, t, w)

STEMS = {
  'RI.A': 'Which choice best states the main idea of the text?',
  'RI.B': 'Which choice most effectively uses data from the graph to complete the statement?',
  'RI.C': 'Which choice most logically completes the text?',
  'RC.A': 'As used in the text, what does the word “known” most nearly mean?',
  'RC.B': 'Which choice best states the main purpose of the text?',
  'RC.C': 'Based on the texts, how would the author of Text 2 most likely respond to the historians in Text 1?',
  'RX.A': 'The student wants to emphasize when the town built it. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
  'RX.B': 'Which choice completes the text with the most logical transition?',
  'RG.A': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'RG.B': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
}
CHOICES = {
  'RI.A': ['The town was famous from the start.', 'The town kept no records at all.', 'The researcher found that it was a busy place.', 'Visitors built it in 1921.'],
  'RI.B': ['fell from 2019 to 2020.', 'stayed the same every year.', 'was highest in 2021.', 'was lowest in 2022.'],
  'RI.C': ['it was never used.', 'it was used by the people nearby.', 'it was built by visitors.', 'it was moved in 2019.'],
  'RC.A': ['remembered', 'measured', 'familiar', 'hidden'],
  'RC.B': ['To praise a famous traveler', 'To describe how a local place was used', 'To argue that records are useless', 'To list the town’s buildings'],
  'RC.C': ['By agreeing that it was built for visitors', 'By noting that residents used it before the guidebooks', 'By saying the guidebooks were never printed', 'By claiming that no one used it'],
  'RX.A': ['It was studied in 2019.', 'It was built in 1921.', 'It is a small town.', 'It was used every week.'],
  'RX.B': ['Similarly,', 'However,', 'For example,', 'In addition,'],
  'RG.A': ['1921, and', '1921 and,', '1921, and,', '1921 and'],
  'RG.B': ['is', 'are', 'were', 'have been'],
}

LONG = ''.join('<p>Made-up paragraph %d. The records describe the weather, the harvest, the names of the families who '
               'kept the place clean, and the small repairs made each spring; none of this changes the answer, but it makes '
               'the passage long enough to scroll inside its own pane, like a long SAT passage.</p>' % i for i in range(1, 9))
def mcq(no, sk, ss, diff, lvl, key, figs=None, batch='FX1'):
    return {'qid': '%s-%03d' % (batch, no), 'batch': batch, 'source': {'set': batch, 'page': no}, 'type': 'mcq',
            'stem_html': '<p>%s</p>' % STEMS[sk], 'passage_html': passage(no + 100 * int(batch[2:]), sk) + (LONG if batch == 'FX1' and no in (1, 2, 4) else ''),
            'figures': figs or [], 'choices': [{'label': l, 'html': h} for l, h in zip('ABCD', CHOICES[sk])], 'key_source': key, 'key': key, 'accepted': [],
            'tags': {'domain': sk.split('.')[0], 'skill': sk, 'subskill': ss, 'subskill2': '', 'difficulty': diff, 'level': lvl, 'tag_status': 'est'},
            'twin_group': None, 'flags': [], 'status': 'keep', 'version': 'A', 'version_of': None, 'transcription_notes': 'made-up fixture'}

FIG = [{'file': 'figures/FX1/FX1-003_f1.png', 'alt': 'A bar graph of visitors to a made-up museum from 2019 to 2022.', 'position': 'before_stem',
        'width': 320, 'caption': '', 'method': 'redraw', 'drive_id': 'DRV:figures/FX1/FX1-003_f1.png'}]
# SVL #14: a CB-style table above the passage (position before_passage, crop width in pt → shown at 4/3 = 528 px)
FIG_T = [{'file': 'figures/FX1/FX1-007_f1.png', 'alt': 'Table titled "Made-up Rainfall in Four Invented Towns (mm)". All values are in the image.', 'position': 'before_passage',
          'width': 396, 'caption': '', 'kind': 'table', 'method': 'crop', 'crop': {'page': 1, 'box': [100, 100, 496, 208], 'unit': 'pt', 'dpi': 200}, 'clean': 'none',
          'drive_id': 'DRV:figures/FX1/FX1-007_f1.png'}]
# FX1 (8 items): Transitions RX.B.1–5 (one with a figure) + Command of Evidence RI.B.4–5
Q = [
  mcq(1, 'RX.B', 'RX.B.1', 'E', 1, 'C'),
  mcq(2, 'RX.B', 'RX.B.2', 'M', 1, 'B'),
  mcq(3, 'RX.B', 'RX.B.3', 'M', 2, 'B', FIG),
  mcq(4, 'RX.B', 'RX.B.4', 'H', 1, 'A'),
  mcq(5, 'RX.B', 'RX.B.3', 'H', 2, 'D'),
  mcq(6, 'RX.B', 'RX.B.5', 'H', 3, 'C'),
  mcq(7, 'RI.B', 'RI.B.4', 'E', 1, 'C', FIG_T),
  mcq(8, 'RI.B', 'RI.B.5', 'M', 1, 'A'),
]
for q in Q: q['code'] = 'R%s%d' % (q['tags']['difficulty'], 9100 + int(q['qid'][-3:]))   # made-up short codes (RE9101 …)
# FX2: a bigger made-up batch for the adaptive selection (Transitions only): every sub-skill × E/M/H, short codes,
# one twin pair and one version-B candidate (never served in practice).
def fx2():
    out, n, codes = [], 0, {'E': 9000, 'M': 9000, 'H': 9000}
    plan = [('E', 1, 2), ('M', 1, 2), ('H', 1, 1), ('H', 2, 1), ('H', 3, 1)]
    for sub in ['RX.B.1', 'RX.B.2', 'RX.B.3', 'RX.B.4', 'RX.B.5']:
        for diff, lvl, k in plan:
            for _ in range(k):
                n += 1
                q = mcq(n, 'RX.B', sub, diff, lvl, 'B', batch='FX2')
                codes[diff] += 1; q['code'] = 'R%s%d' % (diff, codes[diff])
                out.append(q)
    out[0]['twin_group'] = 'TW-FX01'; out[1]['twin_group'] = 'TW-FX01'
    vb = json.loads(json.dumps(out[0])); vb.update({'qid': 'FX2-B01', 'version': 'B', 'version_of': out[0]['qid'], 'status': 'candidate', 'code': out[0]['code'] + 'B'})
    out.append(vb)
    return out
# FX3: a few made-up items in 5 more skills (4 domains) for Mixed Practice
def fx3():
    out, n, codes = [], 0, {'E': 9500, 'M': 9500, 'H': 9500}
    for sk, sub in [('RI.A', 'RI.A.1'), ('RC.A', 'RC.A.1'), ('RX.A', 'RX.A.2'), ('RG.A', 'RG.A.1'), ('RC.C', 'RC.C.1')]:
        for diff in ['E', 'E', 'M', 'M', 'H', 'H']:
            n += 1
            q = mcq(n, sk, sub, diff, 1, 'B', batch='FX3')
            codes[diff] += 1; q['code'] = 'R%s%d' % (diff, codes[diff]); out.append(q)
    return out
# FX4: a broad made-up batch over all 10 skills (82 items: E1–E3, M1–M4, H1–H3 per slot pattern) for Mixed Practice weights
SKILLS = ['RI.A', 'RI.B', 'RI.C', 'RC.A', 'RC.B', 'RC.C', 'RX.A', 'RX.B', 'RG.A', 'RG.B']
def fx4():
    out, n, codes = [], 0, {'E': 9600, 'M': 9600, 'H': 9600}
    for rnd in range(2):
        for si, sk in enumerate(SKILLS):
            slots = ['E1', 'M1', 'M2', 'H1'] if sk != 'RC.C' else ['M1', 'M2', 'M3', 'H1']
            if rnd == 1 and si < 1: slots = slots + ['H2']
            for slot in slots:
                n += 1; diff = slot[0]
                q = mcq(n, sk, sk + '.1', diff, int(slot[1]) if slot[1] in '123' else 1, 'B', batch='FX4')
                codes[diff] += 1; q['code'] = 'R%s%d' % (diff, codes[diff]); out.append(q)
    return out
# FX5: made-up items for the Skill_Profile checks: Cross-Text (no Easy on the SAT), Form/Structure/Sense and Text Structure
# (the profile test makes one "no Hard" and one "rare" in the Sheet, like Minh editing the tab)
def fx5():
    out, n = [], 0
    plan = [('RC.C', 'E', 1, 3), ('RC.C', 'M', 1, 6), ('RC.C', 'M', 2, 4), ('RC.C', 'H', 2, 4),
            ('RG.B', 'E', 1, 5), ('RG.B', 'M', 1, 3), ('RG.B', 'M', 2, 5), ('RG.B', 'H', 2, 2),
            ('RC.B', 'E', 1, 3), ('RC.B', 'M', 1, 3), ('RC.B', 'H', 2, 3)]
    for sk, diff, lvl, k in plan:
        for j in range(k):
            n += 1
            q = mcq(n, sk, sk + '.%d' % (3 if (sk == 'RC.C' and diff == 'H') else 1 + j % 2), diff, lvl, 'A', batch='FX5')
            q['code'] = 'R%s%d' % (diff, 9700 + n)
            out.append(q)
    return out
# FX6 (SVL #55): a made-up pool for the Real-test module + Placement tests — every skill × E / M / H (Cross-Text: M / H only),
# 8 each, sub-skills rotating; a few twins and doubt / book flags for the pool rules. Not live unless a test switches it on.
SUBS = {'RC.A': 2, 'RC.B': 3, 'RC.C': 3, 'RI.A': 3, 'RI.B': 6, 'RI.C': 1, 'RG.A': 6, 'RG.B': 6, 'RX.A': 5, 'RX.B': 6}
def fx6():
    out, n, codes = [], 0, {'E': 9900, 'M': 9900, 'H': 9900}
    for sk in SKILLS:
        for diff in 'EMH':
            if sk == 'RC.C' and diff == 'E': continue
            for j in range(8):
                n += 1
                q = mcq(n, sk, '%s.%d' % (sk, 1 + j % SUBS[sk]), diff, 2, 'ABCD'[n % 4], batch='FX6')
                codes[diff] += 1; q['code'] = 'R%s%d' % (diff, codes[diff]); out.append(q)
    out[0]['twin_group'] = 'TW-FX6A'; out[1]['twin_group'] = 'TW-FX6A'            # RC.A E twins
    out[2]['flags'] = ['key_doubt']; out[3]['flags'] = ['book_item']               # never in a module
    return out
for b, title, qs in [('FX6', 'Fixture 6 (made-up, module + placement pool)', fx6()), ('FX2', 'Fixture 2 (made-up, adaptive)', fx2()), ('FX3', 'Fixture 3 (made-up, mixed)', fx3()),
                     ('FX4', 'Fixture 4 (made-up, all skills)', fx4()), ('FX5', 'Fixture 5 (made-up, skill profiles)', fx5()),
                     ('FX1', 'Fixture (made-up)', Q)]:
    json.dump({'batch': b, 'title': title, 'source_type': 'fixture', 'schema': 1, 'questions': qs},
              open(os.path.join(LIB, 'questions', b + '.json'), 'w'), indent=1, ensure_ascii=False)
    print('%s: %d made-up questions' % (b, len(qs)))
fig_bars(os.path.join(LIB, 'figures', 'FX1', 'FX1-003_f1.png'))
fig_table(os.path.join(LIB, 'figures', 'FX1', 'FX1-007_f1.png'))
# SVL #4: made-up teacher-only explanations (the real ones: rationales/<BATCH>.json on the private Drive, never here)
os.makedirs(os.path.join(LIB, 'rationales'), exist_ok=True)
json.dump({'batch': 'FX1', 'private': 'TEACHER ONLY (made-up fixture)',
           'items': {q['qid']: {'rationale_html': '<p>Made-up explanation %s: choice %s fits the text.</p>' % (q['qid'], q['key'])} for q in Q}},
          open(os.path.join(LIB, 'rationales', 'FX1.json'), 'w'), indent=1)
