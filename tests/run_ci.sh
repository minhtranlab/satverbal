#!/usr/bin/env bash
# SAT Verbal Lib: every suite that runs on made-up Verbal fixtures (= what the GitHub Action runs before deploying). Stops at the first failure.
set -euo pipefail
cd "$(dirname "$0")"
bash setup.sh
run() { echo "::group::$*"; env "$@"; echo "::endgroup::"; }
run node no_leak_test.js      # repo holds no question data / keys / secrets
run node speed4_test.js       # SVL #4 B: Math Gym speed layer (getDataRange, REF Students/Classes, patched copy, per-question cache)
run node verbal4_test.js      # SVL #4: CB explanations teacher only, hidden 0-live skills, v0.2 defaults, payload whitelist
run node verbal3_test.js      # SVL #3: R skills + profile, MCQ only, passage left / question right, no Math tools, English only
run node set_test.js          # Sheet update, library loader, login, home, set, whitelist, figures, submit, result, review, teacher
run node practice_test.js     # adaptive selection + Levels, fix tries, Review, Ask teacher, short codes
run node teacher_test.js      # teacher page: students + codes, classes, assignments, What to go over order, tags → Review, asks, profile
run node mixed_test.js        # Mixed Practice, new students start Easy, codes teacher-only
run node profile_test.js      # Skill_Profile: no-Easy / no-Hard skills, rare skills (5 only), Mixed weights over 1,000 items, builder notes
run node sync_test.js         # a rebuilt batch reaches the Sheet (fixed key, version B, dropped item); Minh's own edits stay
run node e2e_test.js          # browser: sign in → home → start 5 → answer → submit → result → review; wrong code; no key in payloads
run node e2e_teacher_test.js  # browser: teacher page from sign-in to profile
run node site_test.js         # GitHub Pages wrapper: only the app link, noindex; laptop + phone student and teacher sign-in
run node speed_test.js        # speed: tab snapshots (write / hand edit / race), write queue (order, retry, rollback, no loss), < 0.3 s clicks, archive
run node nav_test.js          # Back / Backspace / Exit, home order, placement one key at a time + instant next, Fix instant, result 2×2, assign from profile
run node fix47_test.js        # Reference sheet in every set kind + viewer; default 5; unfinished set → Continue / "Start a new set instead" (abandoned)
run node pace48_test.js       # time to the final answer (revisit / change / blank), pace + placement bands from it; leave-window log (practice silent, placement note, ⚠)
run node goover50_test.js    # #50 go over on the test screen (key only on Show answer), level boxes → Item_Overrides read everywhere, Undo, iPad
run node goover62_test.js    # #62 teacher tools: Notes pad (MathQuill, copy rich + plain), pen on the question (4 colours, gone on the next question), instant Show answer
run node goover66_test.js    # #66 the time next to every R / S badge (Result, Sets, What to go over, Grid, Details), go-over data in memory
run node goover68_test.js    # #68 mistake type in the go-over top bar (one student / class popover, keys 1–7), a tag resolves the Ask, Notes open in math
run node myskills70_test.js  # My skills v3 (#68 D, #69, #70): position + Placement baseline, gains, focus, lists, Practise, top bar, History, teacher view, masked codes
run node clean70_test.js     # #70 no narrator text, light only, set time = Σ (time − away) with a 20-min cap
run node minor71_test.js     # #71 sign-in, equal map blocks, Recommended = Focus, Assignment tab (edit / cancel / delete), Ask backfill
run node logo73_test.js      # #73 the new logo: site favicons, web app favicon, header marks, sign-in mark
run node refresh97_test.js    # #97 teacher Refresh (student + class view, fresh read, tab/scroll kept) + logo = home, no "Classes" link
run node ipad107_test.js     # #107 iPad: Apple Pencil draws at once (no selection / toolbar), a finger scrolls; "✋ Finger draws" switch (kept per device); divider: 32 px finger target, 25–75 %
run node pen108_test.js      # #108 pen over both panes (stroke = its pane, scrolls with it, stays on divider drag, eraser / Undo) + Select: loop, drag inside the pane, Delete, Undo (mouse, Pencil, finger with the switch)
run node pen109_test.js      # #109 pen bar: 4 pens + 3 highlighters at the right end, tools left, ≥ 32 px, highlighters see-through + under the ink, default Blue
run node asks109_test.js     # #109 Asked: filter by class / student (client side), top bar keeps the total, Resolve / Go over, kept for the session
run node site57_test.js      # SVL #57: job "site" publishes site/ → gh-pages only when it changed (scratch bare repo), check_site sha-256 (local server), README
run node site109_test.js     # #109 Pages wrapper: manifest (standalone, white, icons), Apple tags, safe areas
run node go111_test.js       # #111 empty level boxes, Finger draws off by default, blank paper in Go over, Resolve in the go-over bar + Undo, Asked row stays + Undo, Gone over group (+ back up, 30 days)
run node pwt110_test.js      # #110 Practise with teacher: start / end, scope + level, Practice rule, Assign next, Live on Refresh (cache), keys, e2e teacher + student
run node pwt112_test.js      # #112 right before Next, no MCQ lock, first-try-only credit, Up next edit / Swap
run node pwt114_test.js      # #114 (+#115 Skipped line, no Fix in the summary) folds (remembered), no student polling (0 calls idle), Show answer teacher-only, Skip key problem (Asked, no credit), encoded key back (instant Check), End → summary at the next action
run node pwt117_test.js      # #117 Live race fix: Refresh never writes (the #116 race), cell-level writes, flush before every lock release, stale Check/Next told + current question, Details never covers the strip, "Q<n> · updated" + red error line, e2e 8 questions with Refresh after every step
run node pwt118_test.js      # #118 Present (shared screen: no key before Show answer, the student's view, ink kept on a same-question Refresh) + Control (phone: status, key, Up next, level boxes, Skip, End, Open Present after sign-in), each Refresh on its own and read-only; LOW teacher writes under the lock
run node progress120_test.js  # #120 My progress: one thin line per level across an empty week, big dots with a white ring (side by side when equal), grid / labels / tooltips kept, same chart on the teacher's student page
run node pen124_test.js      # SVL #31 B (SML #124): pen bar = icons (set A), one Pen button on ⇄ off, colour / width / Eraser / Select turn it on, Redo, same bar in Go over / Present / student session
run node pwt123_test.js      # SVL #31 C (SML #123): Practise with teacher seamless Next — the peek (content, no key, read-only, same plan as Next), Next at once, the server confirms (same = encoded key only) or wins
run node pwt126_test.js      # SVL #31 C (SML #126): Present key + explanation preloaded hidden (Show answer instant), teacher prefetch + slim Refresh (have), Present zoom A− / A+
run node zoom31_test.js       # SVL #31 D zoom on every screen: students More → Zoom (Home sets, Practise with teacher, review) remembered on the device, passage + choices + figures together; teacher A− · % · A+ visible on go-over, Present, Control (own memory each)
run node save31_test.js       # SVL #31 A (Math Gym #77) fixed chunk keys, one cache write per save, a written tab read from the Sheet, Google storage errors retried, numbered tries saved once, quiet in-order retries on the page
run node status22_test.js     # SVL #22 old-app batches: only status keep is served (stored / candidate get rows, never reach a student), the next sync follows the file, Minh's hold kept, student payload whitelist
run node levels20_test.js     # SVL #20 (check only) every item level 2 (E2 / M2 / H2): E1 and H3 students get full sensible sets in every skill × 5/10/20, Mixed, Home, My skills; teacher H2 → H3 saved (Item_Overrides) and picked first, Undo
run node home18_test.js      # SVL #18 Focus now cached per student (rebuilt on their answers / Fix / batch live / hand edit / Refresh / flush, not on other students), figures in small calls, opened question + next 2 first, never asked twice
run node fig14_test.js       # SVL #14 CB tables / graphs above the passage (before_passage), printed size (pt × 4/3), never below 83 % (box scrolls), alt, tap → full size; desktop, iPad both ways, phone, go-over, Control data
run node myskills121_test.js  # #121 (SML v0.22.0/0.22.1 port): home Focus now (+ Practise 5); My skills order progress → gains → why → mistakes pie → map; teacher page progress + pie side by side; phone no sideways scroll
run node hl38_test.js       # SVL #38 part 1 (SML #128): highlighter = one even stroke (crossing / back and forth one colour, a 2nd stroke darker, ink on top, Undo / Redo; go-over + student session); the student's pick for the teacher kept in cache + script properties, newer wins, End deletes both
run node snap38_test.js     # SVL #38 part 2 (SML #127 + #128): Snapshot on go-over, Present, the student's Practise with teacher, Practice and Fix (not Review / home); html2canvas on first use; the WHOLE passage + question + ink even when the panes scroll (side by side and phone one column); no key before Show answer; zoom kept
run node ctl38_test.js      # SVL #38 part 3: (SML #125) the student's ABC cross-out on every try in Practise with teacher (tried choices stay marked, own cross-outs kept), Present shows them; (SML #128) Control two columns ≥ 900 px (question + passage left, open), one column on iPad portrait / phone
run node figz38_test.js     # SVL #38 part 4 (SML #127): new figure zoom — icon on the corner (above the pen layer), full screen as big as fits, double-tap / wheel / drag, × / Esc; pen on: Pencil draws, icon opens; in a choice the tap picks the choice; readable size kept; a wide (PDF-size) table at full screen on iPad / phone
run node pen43_test.js      # SVL #43 A (SML #129): pen on a zoomed split pane lands under the pointer at 150 / 200 % (both panes), sharp canvas, ink still follows the zoom by its block; "Practice" spelling
run node pen48_test.js      # SVL #48 (SML #132): iPad pen lag after the highlighter — one repaint per frame (stroke area only), cached base layer, highlighter rebuilds its own pane once, canvas ≤ 16 M px
run node penbar53_test.js   # SVL #53 (Math Gym v0.22.1 #96 check): the open pen bar never covers the first line (both panes) — go-over, Present, student Practice with teacher on iPad / phone / laptop
run node deploy55_test.js    # SVL #55 (Math Gym #97): ?build=1 names the build; ?update=1 / ?flush=1 name it first (tools/after_deploy.sh waits for its own commit)
run node module55_test.js    # SVL #55 Real-test module (🧭 #54 blueprint): builder, pool rule, substitutions, score, full test M1 → M2 at 16 / 27, views
run node placement55_test.js # SVL #55 Placement test: routing = routing.py (353 paths), schedule, bands per domain, forms A / B, report + retake
run node e2e_module55_test.js   # SVL #55 browser: assign Full module → Module 1 (32:00, review page) → Module 2 by itself → score + report; phone timeout auto-submit
run node e2e_placement55_test.js # SVL #55 browser: assign Placement → one question at a time → Strong / Medium / Weak → teacher report + go-over
run node marks43_test.js    # SVL #43 B (SML #129): every open Ask in What to go over (older assignment, later answer), "A" badge on result grids, ONE Checked ✓ per question per student (rows, go-over, Details; Ask resolved; Undo; newer answer unchecked), dates newest first
run node pres43_test.js     # SVL #43 C (SML #130 §1–2 + old #39): Present auto-refresh Manual/1/3/5 min (current question, tab visible, not doubled), Back / Forward / Current via read-only pwtLiveAt (no key / code / level), ink kept per question, students no Back; Control "Crossed out: B, D"
run node time43_test.js     # SVL #43 D (SML #129 §2 + #130 §3): time = all on-screen visits − away inside them (time_rule 2, old rows kept), Practice with teacher right first try > 2 × norm → SLOW_HELP not counted ("Right (slow — not counted)"); normal practice unchanged
echo "ALL SUITES PASSED"
