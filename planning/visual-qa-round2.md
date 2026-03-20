# Visual QA Round 2 (Brutally Honest)

Viewport audited: `390x844` (@2x).

Pair mapping used:
- `Snip20260319_18.png` -> `01-home.png`
- `Snip20260319_19.png` -> `02-lobby.png` (style baseline), `03-clue.png`, `04-guess.png`, `05-opposing.png`
- `Snip20260319_20.png` -> `06-reveal.png`
- `Snip20260319_21.png` + `Snip20260319_22.png` -> `07-final.png`

## 1) Home Pair (`Snip20260319_18` vs `01-home`)
1. WRONG: The screen has a giant dead zone at the top and another one at the bottom. It feels like content was center-aligned in a dev sandbox, not laid out for a game home screen.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:128-132`, render the phase header only when `phase !== 'home'` (remove the empty 28px bar on home). In `src/components/screens/DevWalkthrough.tsx:138`, change `justify-center` to `justify-start`. In `src/components/screens/DevWalkthrough.tsx:167`, change `mt-4` to `mt-auto` so the 3 buttons anchor toward the bottom like the reference.
   PRIORITY: HIGH
2. WRONG: Hero composition is too generic. Reference uses iconic layered head silhouettes; ours is a plain half-rainbow. It reads “prototype skin,” not “finished game identity.”
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:143-161`, increase hero footprint from `width: 320, height: 200` to `width: 356, height: 252`, and shift arc baseline from `y=180` to `y=206` in the path string. Keep rings but add at least one foreground silhouette path so title overlays artwork instead of floating in empty space.
   PRIORITY: HIGH
3. WRONG: Typography hierarchy is off. `NATELENGTHS` is visually heavy but not integrated with the hero the way Wavelength’s title sits over art.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:163`, change `text-5xl` to `text-[52px]` and change `mt-[-20px]` to `mt-[-36px]` so title overlaps the hero art instead of sitting below it.
   PRIORITY: MEDIUM

## 2) Lobby Pair (closest baseline: `Snip20260319_19` vs `02-lobby`)
1. WRONG: This does not look like a game screen; it looks like a debug roster. Two giant empty columns dominate the viewport.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:191`, remove `flex-1 min-h-0` from the grid container and use `mt-3` with `gap-3`. In `src/components/screens/DevWalkthrough.tsx:195`, replace `flex-1 min-h-0` with `min-h-[220px]` so cards stop ballooning into dead space.
   PRIORITY: HIGH
2. WRONG: CTA placement is cramped at the very bottom edge with almost no breathing room.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:185`, change `pb-4` to `pb-[max(16px,env(safe-area-inset-bottom))]`. In `src/components/screens/DevWalkthrough.tsx:212`, change `py-4` to `py-3` to recover vertical space.
   PRIORITY: MEDIUM

## 3) Clue Pair (`Snip20260319_19` baseline vs `03-clue`)
1. WRONG: Dial sits too low with wasted space above; the composition is vertically imbalanced.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:225`, change `items-center` to `items-start`. In `src/components/screens/DevWalkthrough.tsx:220`, change `px-5` to `px-3` so dial can breathe horizontally without forcing vertical compression.
   PRIORITY: HIGH
2. WRONG: Spectrum labels are too edge-hugging and wrap awkwardly, especially on the right side.
   EXACT TECHNICAL FIX: In `src/components/dial/Dial.tsx:102`, change `px-3 mt-1.5` to `px-5 mt-2`. In `src/components/dial/Dial.tsx:103` and `:109`, change `max-w-[45%]` to `w-[43%]`. In `src/components/dial/Dial.tsx:105` and `:111`, change `text-[17px]` to `text-[15px]` and keep `leading-tight`.
   PRIORITY: HIGH
3. WRONG: Input + submit stack is oversized for a small mobile viewport and will choke on short-height phones.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:249`, change `text-xl` to `text-lg` and `py-3` to `py-2.5`. In `src/components/screens/DevWalkthrough.tsx:256`, change button `py-4` to `py-3`.
   PRIORITY: MEDIUM

## 4) Guess Pair (`Snip20260319_19` vs `04-guess`)
1. WRONG: Center hub is basically missing. Reference has a big red hub; ours is a tiny clipped nub, which makes the dial feel unfinished.
   EXACT TECHNICAL FIX: In `src/components/dial/Dial.tsx:82-88`, move `<Needle .../>` outside the clipped `<g>` (`src/components/dial/Dial.tsx:69-88`) so center geometry is not clip-cut at the baseline. In `src/components/dial/Needle.tsx:40-46`, replace center dot `r={6}` with `r={26}`, add `stroke="#A40F2E"` and `strokeWidth={2}`.
   PRIORITY: HIGH
2. WRONG: No teammate marker dots/avatars on the dial. This is a major gameplay readability cue in the reference.
   EXACT TECHNICAL FIX: In `src/components/dial/Dial.tsx:10-21`, add `guessMarkers?: Array<{ angle: number; emoji: string }>` prop. Render marker chips at radius `DIAL_RADIUS - 30` between `DialArc` and `Needle` (same file). Pass markers from `src/components/screens/DevWalkthrough.tsx:273` (for demo state) so the guess phase visually shows team consensus positions.
   PRIORITY: HIGH
3. WRONG: Clue word sizing is hardcoded and non-responsive (`text-[56px]`), which will break on smaller phones.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:269`, replace `text-[56px]` with `text-[clamp(38px,11vw,56px)]`.
   PRIORITY: MEDIUM

## 5) Opposing Pair (`Snip20260319_19` baseline vs `05-opposing`)
1. WRONG: Same dial composition issue as guess: too low, weak center hub silhouette.
   EXACT TECHNICAL FIX: Apply the same fixes as guess for `src/components/screens/DevWalkthrough.tsx:316` (`items-start`) and the hub fix in `src/components/dial/Dial.tsx:82-88` + `src/components/dial/Needle.tsx:40-46`.
   PRIORITY: HIGH
2. WRONG: LEFT/RIGHT controls are oversized and shouty (`text-3xl`), reading like temporary debug controls.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:333`, change `max-w-xs` to `max-w-sm`. In `src/components/screens/DevWalkthrough.tsx:336` and `:342`, change `text-3xl` to `text-2xl` and `py-3` to `py-2.5`.
   PRIORITY: MEDIUM

## 6) Reveal Pair (`Snip20260319_20` vs `06-reveal`)
1. WRONG: Reveal lacks celebration energy. Reference has emoji clutter/fun; ours is sterile except for the static emoji bar.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:52-59`, add a phase-triggered burst when `phase === 'reveal'` that calls `sendEmoji(...)` 8-12 times with staggered `setTimeout` (e.g., every `70ms`). Keep `EmojiOverlay` already present at `src/components/screens/DevWalkthrough.tsx:134`.
   PRIORITY: HIGH
2. WRONG: Score block and CTA are too large for the remaining vertical space and push the screen toward crowding.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:373`, change `text-5xl` to `text-4xl`. In `src/components/screens/DevWalkthrough.tsx:382`, change `text-4xl` to `text-3xl`. In `src/components/screens/DevWalkthrough.tsx:407`, change button `text-3xl` to `text-2xl`.
   PRIORITY: MEDIUM

## 7) Final Pair (`Snip20260319_21` + `Snip20260319_22` vs `07-final`)
1. WRONG: Gauge zone labels are clipped (`YIKES` -> `IKES`, `GREAT` -> `GREA`). This is a direct visual bug.
   EXACT TECHNICAL FIX: In `src/components/ui/ScoreGauge.tsx:101`, change label radius from `OUTER_R - 16` to `OUTER_R - 32`. In `src/components/ui/ScoreGauge.tsx:110`, change `fontSize="16"` to `fontSize="13"`.
   PRIORITY: HIGH
2. WRONG: Final screen is vertically overpacked; the emoji bar crowds the bottom action area and cheapens the finish.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:50`, change `showEmojiBar` from `['guess', 'opposing', 'reveal', 'final']` to `['guess', 'opposing', 'reveal']`. In `src/components/screens/DevWalkthrough.tsx:444`, reduce `gap-3` to `gap-2`; in `:447`, change `text-3xl` to `text-2xl`; in `:453`, change `text-2xl` to `text-xl`.
   PRIORITY: HIGH
3. WRONG: Reference final with emojis (`Snip20260319_22`) is chaotic and celebratory; ours has no automatic emoji storm.
   EXACT TECHNICAL FIX: Add the same burst logic used for reveal when `phase === 'final'` in `src/components/screens/DevWalkthrough.tsx` (same effect block near `:52-59`), with a larger burst (e.g., 16+ emojis across ~1.2s).
   PRIORITY: MEDIUM

## Cross-Screen Responsiveness Verdict
1. WRONG: Current layout relies on fixed vertical allocations (`overflow-hidden` + large fixed typography + fixed phase/emoji heights). It will degrade on short phones.
   EXACT TECHNICAL FIX: In `src/index.css:54-56`, make safe-area-aware vars:
   - `--safe-top: env(safe-area-inset-top, 0px);`
   - `--safe-bottom: env(safe-area-inset-bottom, 0px);`
   - `--phase-header-h: calc(22px + var(--safe-top));`
   - `--emoji-bar-h: calc(44px + var(--safe-bottom));`
   Keep `--viewport-h` but avoid oversized type in tight phases via clamp values noted above.
   PRIORITY: CRITICAL
2. WRONG: Dial phase layout is repeated with `items-center` and hard max widths, causing too much dead top space and inconsistent fit.
   EXACT TECHNICAL FIX: In `src/components/screens/DevWalkthrough.tsx:225`, `:272`, `:316`, and `:358`, change `items-center` to `items-start`. In `:227`, `:274`, `:318`, and `:360`, change `max-w-[390px]` to `max-w-[430px]` so the dial fills mobile width better once side padding is reduced.
   PRIORITY: HIGH

## Overall Grade
This currently reads as a competent dev walkthrough, not a polished mobile game. The functional flow is there, but visual hierarchy, spacing discipline, and dial fidelity are still materially behind the Wavelength reference.

## Round 3 Re-Audit

Viewport re-audited: `390x844` (@2x).

### Round 2 Status Check (Fixed vs Still Broken)
1. Home dead-zone spacing (`#1`) -> STILL BROKEN (top is better, bottom half is still visibly empty)
2. Home hero identity (`#2`) -> STILL BROKEN
3. Home title integration (`#3`) -> PARTIAL (improved overlap, still not integrated with character art)
4. Lobby debug/empty composition (`#2.1`) -> STILL BROKEN
5. Lobby CTA edge-cramp (`#2.2`) -> FIXED (no longer edge-cramped)
6. Clue dial vertical balance (`#3.1`) -> FIXED
7. Clue spectrum label wrapping/fit (`#3.2`) -> STILL BROKEN
8. Clue input+submit oversized (`#3.3`) -> STILL BROKEN
9. Guess center hub missing (`#4.1`) -> FIXED
10. Guess teammate markers missing (`#4.2`) -> STILL BROKEN
11. Guess clue sizing responsiveness (`#4.3`) -> FIXED
12. Opposing dial hub/layout (`#5.1`) -> FIXED
13. Opposing LEFT/RIGHT sizing (`#5.2`) -> FIXED
14. Reveal celebration energy (`#6.1`) -> FIXED
15. Reveal score/CTA sizing (`#6.2`) -> FIXED
16. Final gauge label clipping (`#7.1`) -> STILL BROKEN (`YIKES` still clipped)
17. Final emoji bar crowding (`#7.2`) -> FIXED
18. Final auto emoji storm (`#7.3`) -> FIXED (but now over-obscures gauge readability)
19. Cross-screen safe-area vars (`Cross-Screen #1`) -> FIXED
20. Cross-screen dial top alignment/max width (`Cross-Screen #2`) -> FIXED

### Remaining Issues (Round 3)
1. WHAT'S STILL WRONG: Home still reads like a generic rainbow splash, not Wavelength identity; the lower half is mostly dead space and the CTAs sit too high.
   EXACT FILE + LINE + CHANGE:
   - `src/components/screens/DevWalkthrough.tsx:170` -> split home into top content + bottom CTA blocks (or use `justify-between` on the container) so CTAs live in the lower third.
   - `src/components/screens/DevWalkthrough.tsx:175-193` -> replace rainbow-only SVG with layered profile silhouette paths; increase art footprint to roughly `356x252` and move arc baseline down (`y=206`) so title sits on art.
   - `src/components/screens/DevWalkthrough.tsx:195` -> increase overlap (`mt-[-48px]`) so title is integrated with hero artwork, not floating below it.
   PRIORITY: HIGH

2. WHAT'S STILL WRONG: Lobby still looks like a debug roster with oversized empty team panels and a giant unused lower viewport.
   EXACT FILE + LINE + CHANGE:
   - `src/components/screens/DevWalkthrough.tsx:227` -> reduce roster card floor from `min-h-[220px]` to `min-h-[168px]`.
   - `src/components/screens/DevWalkthrough.tsx:244` -> change CTA spacing from `mt-4` to `mt-auto` so button anchors lower and uses the screen height intentionally.
   PRIORITY: HIGH

3. WHAT'S STILL WRONG: Spectrum endpoint labels are still awkward and clipped/truncated on long phrases (especially right side), hurting readability.
   EXACT FILE + LINE + CHANGE:
   - `src/components/dial/Dial.tsx:102` -> change `px-5` to `px-4`.
   - `src/components/dial/Dial.tsx:103` and `src/components/dial/Dial.tsx:109` -> change `w-[43%]` to `w-[47%]`.
   - `src/components/dial/Dial.tsx:105` and `src/components/dial/Dial.tsx:111` -> change `text-[15px]` to `text-[13px] leading-snug`.
   PRIORITY: HIGH

4. WHAT'S STILL WRONG: Clue-phase input stack is still oversized for mobile height and steals too much vertical budget.
   EXACT FILE + LINE + CHANGE:
   - `src/components/screens/DevWalkthrough.tsx:281` -> `text-xl` -> `text-lg`, `py-3` -> `py-2.5`.
   - `src/components/screens/DevWalkthrough.tsx:288` -> `py-4` -> `py-3`.
   PRIORITY: MEDIUM

5. WHAT'S STILL WRONG: Guess/opposing still miss teammate marker chips on the dial, so consensus readability is materially behind the reference.
   EXACT FILE + LINE + CHANGE:
   - `src/components/dial/Dial.tsx:10-21` -> add `guessMarkers?: Array<{ angle: number; emoji: string }>` prop.
   - `src/components/dial/Dial.tsx:82-89` -> render marker chips at radius `DIAL_RADIUS - 30` before needle render.
   - `src/components/screens/DevWalkthrough.tsx:305-314` and `src/components/screens/DevWalkthrough.tsx:349-358` -> pass demo marker data in guess/opposing phases.
   PRIORITY: HIGH

6. WHAT'S STILL WRONG: Final gauge zone text is still clipping on edge labels (`YIKES` not fully visible).
   EXACT FILE + LINE + CHANGE:
   - `src/components/ui/ScoreGauge.tsx:101` -> move labels further inward: `OUTER_R - 48` -> `OUTER_R - 62`.
   - `src/components/ui/ScoreGauge.tsx:110` -> reduce label font from `13` to `11.5`.
   PRIORITY: HIGH

7. WHAT'S STILL WRONG: New regression: final emoji burst now obscures score and gauge labels too aggressively, hurting legibility.
   EXACT FILE + LINE + CHANGE:
   - `src/components/screens/DevWalkthrough.tsx:80` -> reduce final burst count from `16` to `8`.
   - `src/components/screens/DevWalkthrough.tsx:85` -> widen stagger from `75`ms to `110`ms.
   - `src/components/emoji/FloatingEmoji.tsx:11` -> reduce emoji size from `text-4xl` to `text-3xl`.
   PRIORITY: HIGH

### Verdict
FAIL.

This is much better than Round 2, but it still does not pass a Wavelength-faithful visual QA gate: home identity, lobby composition, dial readability cues (markers + label fit), and final gauge legibility are still off.
