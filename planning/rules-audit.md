# Natelengths Rules Audit vs Official Wavelength

Date: 2026-03-21
Source of truth: `planning/wavelength-rules.md`

Audited implementation files:
- `src/lib/constants.ts`
- `src/lib/scoring.ts`
- `src/lib/types.ts`
- `src/components/dial/TargetWedge.tsx`
- `src/components/phases/GuessPhase.tsx`
- `src/components/phases/OpposingGuessPhase.tsx`
- `src/components/phases/RevealPhase.tsx`
- `src/components/phases/FinalScore.tsx`
- `src/components/phases/ClueGiverView.tsx`
- `src/components/screens/GameScreen.tsx`
- `src/components/screens/DevWalkthrough.tsx`
- `src/store/gameStore.ts`
- `supabase/migrations/20260320000002_create_rpcs.sql`

Supplemental schema checked for defaults referenced by RPC behavior:
- `supabase/migrations/20260320000001_create_tables.sql`

## Summary
- Primary rules checked (excluding duplicated “Key Differences” recap rows): **40**
- Matches: **18**
- Partials: **3**
- Mismatches: **19**
- Key Differences recap rows checked separately: **7** (5 mismatches, 2 matches)
- Actionable mismatch findings raised: **12**
  - **CORRECTNESS**: 8
  - **PRACTICAL RISK**: 3
  - **NICE-TO-HAVE**: 1
  - Gameplay impact across findings: 4 GAME-BREAKING, 6 IMPORTANT, 2 MINOR

## Rule-by-Rule Check

### Setup
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| SU-1 | Players divide into two teams of roughly equal size | **Mismatch** | `start_game` only checks both teams are non-empty, not roughly equal: `supabase/migrations/20260320000002_create_rpcs.sql:155-164` | P-03 |
| SU-2 | Select one player per team as Psychic for round one (role rotates) | **Partial** | Role rotation exists (`advance_round` rotates clue giver by team round count: `...00002_create_rpcs.sql:429-435`), but initial psychics are auto-assigned by join order, not selected (`...00002_create_rpcs.sql:166-168`) | P-03 |
| SU-3 | Starting team keeps their head at zero; other team starts at one point | **Mismatch** | Game starts with team scores left at defaults; `start_game` updates status/round/team only (`...00002_create_rpcs.sql:170-172`), defaults are `0/0` (`...00001_create_tables.sql:8-9`) | C-06 |

### Objective
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| OB-1 | Give a clue so teammates can predict target location on a spectrum | **Match** | Clue submission and team guess flow exist: `src/components/phases/ClueGiverView.tsx:14-21`, `src/components/phases/GuessPhase.tsx:68-115` | — |

### Phase 1: Psychic Phase
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| P1-1 | Psychic spins wheel to randomize target | **Partial** | Target is randomized, but by host client during round init, not psychic/server-authoritative: `src/components/screens/GameScreen.tsx:71-78`, `src/components/screens/GameScreen.tsx:80-86` | C-07, P-01 |
| P1-2 | Draws a spectrum card and reads it aloud | **Match** | Spectrum chosen per round and stored: `src/components/screens/GameScreen.tsx:74-75`, `...:80-84` | — |
| P1-3 | Psychic opens screen to see target with five scoring wedges | **Mismatch** | Clue giver sees target (`src/components/phases/ClueGiverView.tsx:35-45`) but wedge model is 4/3/2/1 (not 5 official wedges) (`src/components/dial/TargetWedge.tsx:10-15`); target angle is also loaded to all clients (`src/components/screens/GameScreen.tsx:45`, `...:129-133`) | C-01, P-01 |
| P1-4 | If 4-point wedge not completely visible, re-spin | **Mismatch** | No re-spin logic; target range is pre-clamped to 15..165 (`src/lib/constants.ts:11-12`, `src/components/screens/GameScreen.tsx:76-78`) | C-07 |
| P1-5 | Develops clue based on where target falls | **Match** | Clue giver sees revealed target and submits clue: `src/components/phases/ClueGiverView.tsx:35-45`, `...:58-64` | — |
| P1-6 | Gives clue aloud | **Match** | Clue submit transitions phase: `supabase/migrations/20260320000002_create_rpcs.sql:258` | — |
| P1-7 | Psychic cannot communicate at all until both teams submitted guesses | **Mismatch** | Emoji bar is shown in non-clue phases for everyone (`src/components/screens/GameScreen.tsx:211`, `...:190-194`), including clue giver during guess/opposing phases | C-08 |

### Clue-Giving Rules (Mandatory)
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| CM-1 | Convey a single thought | **Mismatch** | No validation in client or RPC; any text accepted: `src/components/phases/ClueGiverView.tsx:48-55`, `supabase/migrations/20260320000002_create_rpcs.sql:258` | P-02 |
| CM-2 | Don’t make things up | **Mismatch** | No validation: `src/components/phases/ClueGiverView.tsx:48-55`, `...00002_create_rpcs.sql:258` | P-02 |
| CM-3 | Remain on topic | **Mismatch** | No validation: `src/components/phases/ClueGiverView.tsx:48-55`, `...00002_create_rpcs.sql:258` | P-02 |
| CM-4 | No card words / same family words | **Mismatch** | No token/family check against spectrum terms: `src/components/phases/ClueGiverView.tsx:48-55`, `...00002_create_rpcs.sql:258` | P-02 |
| CM-5 | No numbers / percentages / ratios in clues | **Mismatch** | No numeric-word or digit validation: `src/components/phases/ClueGiverView.tsx:48-55`, `...00002_create_rpcs.sql:258` | P-02 |

### Clue-Giving Rules (Recommended)
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| CR-1 | Use five or fewer words | **Mismatch (recommended only)** | Only character max length 50 exists: `src/components/phases/ClueGiverView.tsx:53` | N-01 |
| CR-2 | Avoid modifiers like “but/almost/slightly” | **Mismatch (recommended only)** | No guidance/warning checks: `src/components/phases/ClueGiverView.tsx:48-55` | N-01 |
| CR-3 | Use proper names when card suggests | **Mismatch (recommended only)** | No guidance tooling: `src/components/phases/ClueGiverView.tsx:48-55` | N-01 |

### Phase 2: Team Phase
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| TP-1 | Teammates discuss clue meaning | **Match** | App allows multi-player consensus timing; no restriction blocking discussion | — |
| TP-2 | Teammates can turn dial | **Match** | Active non-clue-giver members can drag: `src/components/phases/GuessPhase.tsx:55`, `...:78-84` | — |
| TP-3 | Discuss until consensus is reached | **Match** | Uses per-player ready state for consensus: `src/components/phases/GuessPhase.tsx:26-29`, `...:58-66` | — |
| TP-4 | Team announces done; dial is locked | **Match** | Auto-lock RPC when all ready: `src/components/phases/GuessPhase.tsx:30-46` | — |

### Phase 3: Left/Right Phase
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| LR-1 | Opposing team analyzes active team placement | **Match** | Opposing phase displays clue and guessed angle: `src/components/phases/OpposingGuessPhase.tsx:30-37` | — |
| LR-2 | Decide whether target center is LEFT or RIGHT of guess | **Match** | Left/right correctness uses target relative to guess: `src/lib/scoring.ts:31-32`, SQL mirror `...00002_create_rpcs.sql:339-340` | — |
| LR-3 | Place left/right guess marker | **Match** | Buttons submit `left` / `right`: `src/components/phases/OpposingGuessPhase.tsx:52-63` | — |
| LR-4 | Cannot score if dial is already on 4-point wedge | **Mismatch** | Bonus is blocked only when `targetAngle === guessAngle` (`src/lib/scoring.ts:30`, SQL `...00002_create_rpcs.sql:338`), not when guess lies anywhere in 4-point wedge | C-02 |

### Phase 4: Scoring
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| SC-1 | Active team scores wedge number where dial lands | **Partial** | Distance-based wedge scoring exists (`src/lib/scoring.ts:8-17`, SQL `...00002_create_rpcs.sql:327-334`) but wedge model is wrong (includes 1-point zone) | C-01 |
| SC-2 | Wedges are 4/3/2 only (5 wedges total) | **Mismatch** | Client and SQL include 1-point `near` band: `src/lib/constants.ts:4-9`, `src/lib/scoring.ts:6`, SQL `...00002_create_rpcs.sql:332` | C-01 |
| SC-3 | Edge between wedges scores the higher value | **Match** | Descending `<= threshold` checks award higher tier at boundary: `src/lib/scoring.ts:11-13`, SQL `...00002_create_rpcs.sql:329-332` | — |
| SC-4 | Outside all wedges = 0 points | **Match** | `return 0`/`ELSE v_active_score := 0`: `src/lib/scoring.ts:17`, SQL `...00002_create_rpcs.sql:333` | — |
| SC-5 | Opposing team gets exactly 1 point if left/right correct | **Match** | Bonus is binary 0/1: SQL `...00002_create_rpcs.sql:337-343`; game score add uses that value `...:357`, `...:363` | — |
| SC-6 | Only 1 point available to opposing team | **Match** | No path for >1 bonus: SQL `...00002_create_rpcs.sql:337-343` | — |

### Scoring Zones
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| SZ-1 | 4 points bullseye center | **Match** | Bullseye tier exists: `src/lib/constants.ts:5`, `src/components/dial/TargetWedge.tsx:14` | — |
| SZ-2 | Two 3-point wedges | **Match** | 3-point tier exists symmetrically around center by distance: `src/lib/constants.ts:6`, `src/lib/scoring.ts:9-13` | — |
| SZ-3 | Two 2-point outer wedges | **Match** | 2-point tier exists symmetrically: `src/lib/constants.ts:7` | — |
| SZ-4 | Total arc is 5 wedges, not 4/3/2/1 | **Mismatch** | Extra 1-point wedge exists in client model, display, SQL scoring: `src/lib/constants.ts:8`, `src/components/dial/TargetWedge.tsx:11`, SQL `...00002_create_rpcs.sql:332` | C-01 |

### Catch-Up Rule
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| CU-1 | If active team scores 4 and is still behind, they take another immediate turn (new Psychic) | **Mismatch** | `advance_round` always alternates active team (`...00002_create_rpcs.sql:422-423`) and never checks “scored 4 while behind” | C-05 |

### Winning
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| WI-1 | First team to 10 or more points wins | **Mismatch** | Game ends by round count, not score threshold: SQL `...00002_create_rpcs.sql:416-419`; UI assumes fixed rounds `src/components/phases/RevealPhase.tsx:84`, `src/components/phases/FinalScore.tsx:16-17`, dev flow `src/components/screens/DevWalkthrough.tsx:133-136` | C-03 |
| WI-2 | If tied: each team plays one additional round; continue until one leads | **Mismatch** | Ties can end game directly (`FinalScore` shows tie text: `src/components/phases/FinalScore.tsx:65-67`) and SQL has no overtime branch (`...00002_create_rpcs.sql:416-419`) | C-04 |

### Key Differences (explicit section in rules doc)
| ID | Rule (as stated) | Status | Evidence | Finding |
|---|---|---|---|---|
| KD-1 | Scoring is 4/3/2, not 4/3/2/1 | **Mismatch** | Same evidence as SC-2/SZ-4 | C-01 |
| KD-2 | Win at 10, not after N rounds | **Mismatch** | Same evidence as WI-1 | C-03 |
| KD-3 | Catch-up rule exists | **Mismatch** | Same evidence as CU-1 | C-05 |
| KD-4 | Opposing team scores 1 for correct left/right | **Match** | Same evidence as SC-5/SC-6 | — |
| KD-5 | Psychic cannot communicate during guessing | **Mismatch** | Same evidence as P1-7 | C-08 |
| KD-6 | Edge tie gives higher score | **Match** | Same evidence as SC-3 | — |
| KD-7 | Second team starts with 1 point | **Mismatch** | Same evidence as SU-3 | C-06 |

---

## Mismatch Findings and Fixes

### CORRECTNESS

#### C-01: Scoring model uses 4/3/2/1 instead of official 4/3/2 (5 wedges)
- Rule as stated:
  - “Wedges from center outward: 4, 3, 2 (five wedges total).”
  - “Total scoring arc = 5 wedges. NOT 4 zones like 4/3/2/1.”
- What code does instead:
  - Client scoring bands include a `1`-point `near` band: `src/lib/constants.ts:4-9`.
  - Score function explicitly documents and returns `4,3,2,1,0`: `src/lib/scoring.ts:6-17`.
  - Target wedge visual includes 4 colored bands, including `near`: `src/components/dial/TargetWedge.tsx:10-15`.
  - SQL scoring includes `ELSIF v_distance <= 0.12 THEN v_active_score := 1;`: `supabase/migrations/20260320000002_create_rpcs.sql:329-333`.
  - Reveal/dev labels include the extra “Near” tier: `src/components/phases/RevealPhase.tsx:21`, `src/components/screens/DevWalkthrough.tsx:153`.
- Severity: **CORRECTNESS**
- Gameplay impact: **GAME-BREAKING**
- Exact technical fix needed:
  1. Update `SCORING_BANDS` to only `4/3/2` thresholds in `src/lib/constants.ts` (remove `near`).
  2. Keep `calculateScore` loop logic, but after constants change it should only produce `4/3/2/0` in `src/lib/scoring.ts`.
  3. Remove the `<= 0.12 => 1` branch from SQL in `submit_opposing_guess`.
  4. Remove `near` band from `TargetWedge` visual zones so display matches scoring.
  5. Update reveal/dev labels/colors to remove user-facing 1-point tier.

#### C-02: Opposing team can score on bullseye unless guess equals target exactly
- Rule as stated:
  - “Cannot score if the dial is already on the 4-point wedge.”
- What code does instead:
  - Client opposing correctness blocks only exact center equality: `if (targetAngle === guessAngle) return false` (`src/lib/scoring.ts:30`).
  - SQL mirrors same exact-equality guard: `IF v_target_angle != v_guess_angle THEN ...` (`supabase/migrations/20260320000002_create_rpcs.sql:338-343`).
- Severity: **CORRECTNESS**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. In SQL `submit_opposing_guess`, after active score calculation, set opposing bonus to 0 whenever `v_active_score = 4`.
  2. In client helper `isOpposingGuessCorrect`, block when guess is in bullseye band (best done by reusing `calculateScore(...) === 4`).
  3. Add tests for “within bullseye but not exact angle” cases.

#### C-03: Game ends by fixed round count instead of first to 10+
- Rule as stated:
  - “First team to 10 or more points wins.”
- What code does instead:
  - SQL ends game when `current_round + 1 > total_rounds`: `supabase/migrations/20260320000002_create_rpcs.sql:414-419`.
  - UI also assumes finite rounds: `src/components/phases/RevealPhase.tsx:84`, `src/components/phases/FinalScore.tsx:16-17`, `src/components/screens/DevWalkthrough.tsx:133-136`.
  - Schema default enforces round-count model (`total_rounds default 10`): `supabase/migrations/20260320000001_create_tables.sql:7`.
- Severity: **CORRECTNESS**
- Gameplay impact: **GAME-BREAKING**
- Exact technical fix needed:
  1. In `advance_round`, replace round-limit finish check with score-threshold check:
     - finish when `GREATEST(team_1_score, team_2_score) >= 10` and not tied (plus overtime rules below).
  2. Remove round-count based “Final Score” decisions from `RevealPhase` and dev walkthrough flow.
  3. Treat `total_rounds` as deprecated (or remove from schema/types in follow-up migration).

#### C-04: Tie handling does not run overtime rounds
- Rule as stated:
  - “If tied: each team plays one additional round; most points wins. Continue until one team leads.”
- What code does instead:
  - No overtime branch in SQL; game ends only by round count: `supabase/migrations/20260320000002_create_rpcs.sql:416-419`.
  - Final score UI supports terminal ties (`It’s a tie!`): `src/components/phases/FinalScore.tsx:65-67`.
- Severity: **CORRECTNESS**
- Gameplay impact: **GAME-BREAKING**
- Exact technical fix needed:
  1. Add overtime state in `games` (e.g., `is_overtime`, `overtime_start_round`) or equivalent logic in `advance_round`.
  2. When tied at or above 10, continue creating rounds; do not set `status='finished'`.
  3. Only finish when one team leads after a valid overtime completion point (both teams have had the required additional turn cycle).

#### C-05: Catch-up bonus turn rule is missing
- Rule as stated:
  - “If the active team scores 4 points and is still behind, they get another turn immediately. A new Psychic is selected.”
- What code does instead:
  - `advance_round` unconditionally alternates teams with `CASE WHEN active_team = 1 THEN 2 ELSE 1`: `supabase/migrations/20260320000002_create_rpcs.sql:422-423`.
  - No check for prior round score + scoreboard deficit.
- Severity: **CORRECTNESS**
- Gameplay impact: **GAME-BREAKING**
- Exact technical fix needed:
  1. In `advance_round`, fetch previous round’s `active_team` and `active_team_score`.
  2. Compute whether active team is still behind after scoring.
  3. If condition holds (`active_team_score=4` and still behind), set `v_next_team` to the same team; otherwise alternate.
  4. Keep clue-giver rotation logic so same team gets a different psychic on bonus turn.

#### C-06: Starting handicap (+1 for non-starting team) is missing
- Rule as stated:
  - “Starting team keeps head at zero; other team moves to one point space.”
- What code does instead:
  - Game scores remain at defaults and are not adjusted on start: `supabase/migrations/20260320000002_create_rpcs.sql:170-172`; defaults `0/0`: `supabase/migrations/20260320000001_create_tables.sql:8-9`.
- Severity: **CORRECTNESS**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. In `start_game`, explicitly set starting scores with handicap (if active team = 1, set `team_2_score=1`; else `team_1_score=1`).
  2. Ensure lobby/start UI displays this initial score immediately after game start.

#### C-07: Re-spin rule replaced by a much narrower target range (15..165)
- Rule as stated:
  - “If the 4-point wedge is not completely visible, re-spin.”
- What code does instead:
  - No re-spin; targets are generated only in 15..165: `src/lib/constants.ts:11-12`, `src/components/screens/GameScreen.tsx:76-78`, `src/components/screens/DevWalkthrough.tsx:23-25`.
  - This materially reduces edge targets versus official behavior.
- Severity: **CORRECTNESS**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. Move target generation server-side.
  2. Sample full dial range and re-roll only when 4-point wedge would be clipped (equivalently clamp valid range to `bullseyeHalfWidth..(180-bullseyeHalfWidth)`, where `bullseyeHalfWidth = threshold*180`).
  3. Align constants to scoring model so geometry/scoring cannot drift.

#### C-08: Psychic communication lock is not enforced
- Rule as stated:
  - “The Psychic cannot communicate AT ALL until BOTH teams have submitted their guess.”
- What code does instead:
  - Emoji reactions are enabled in all non-clue phases globally: `src/components/screens/GameScreen.tsx:211`, `...:190-194`.
  - No role-based mute for current clue giver during `guess` and `opposing_guess`.
- Severity: **CORRECTNESS**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. In `GameScreen`, hide/disable emoji bar for the clue giver while phase is `guess` or `opposing_guess`.
  2. Re-enable in `reveal`.
  3. If strict enforcement is required, validate/suppress clue-giver chat/emojis server-side during locked phases.

### PRACTICAL RISK

#### P-01: Target secrecy is not enforced (all clients receive `target_angle`)
- Rule as stated:
  - Psychic-only visibility is implied in “The Psychic opens the screen to see the target position.”
- What code does instead:
  - All clients load full round rows (`select('*')`) including `target_angle`: `src/components/screens/GameScreen.tsx:45`, `...:129-133`.
  - `Round` type always includes `target_angle`: `src/lib/types.ts:36`.
- Severity: **PRACTICAL RISK**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. Stop selecting `target_angle` for non-clue-giver clients before reveal (use role-aware RPC/view).
  2. Split hidden data into a protected path (e.g., separate table or secure RPC only for clue giver/host logic).
  3. Reveal target to everyone only when round phase enters `reveal`.

#### P-02: Mandatory clue rules are completely unvalidated
- Rule as stated:
  - Mandatory clue rules CM-1..CM-5 (single thought, no made-up items, on-topic, no card words, no numbers).
- What code does instead:
  - Client accepts any non-empty clue text (up to 50 chars): `src/components/phases/ClueGiverView.tsx:48-55`.
  - Server persists clue without validation: `supabase/migrations/20260320000002_create_rpcs.sql:258`.
- Severity: **PRACTICAL RISK**
- Gameplay impact: **IMPORTANT**
- Exact technical fix needed:
  1. Add server-side clue validation function called by `submit_clue` for enforceable rules:
     - reject clues containing digits/number words;
     - reject clues containing spectrum words or stemmed variants.
  2. Add client-side pre-submit warnings for softer rules (single thought/on-topic/made-up entities), with optional “table override” mode if desired.
  3. Return structured validation errors from RPC so UI can display exact failure reasons.

#### P-03: Team sizing and first-psychic selection are not implemented per setup rules
- Rule as stated:
  - “Teams of roughly equal size.”
  - “Select one player per team as Psychic for round one.”
- What code does instead:
  - `start_game` only enforces at least one player per team: `supabase/migrations/20260320000002_create_rpcs.sql:155-164`.
  - First clue giver is auto-picked as first team-1 joiner: `...00002_create_rpcs.sql:166-168`.
- Severity: **PRACTICAL RISK**
- Gameplay impact: **MINOR**
- Exact technical fix needed:
  1. Enforce `abs(team1_count - team2_count) <= 1` (or a configured tolerance) in `start_game`.
  2. Add explicit psychic-selection state in lobby and persist selected round-one clue givers.
  3. Keep current rotation algorithm for subsequent turns.

### NICE-TO-HAVE

#### N-01: Recommended clue guidance is absent
- Rule as stated:
  - Recommended rules CR-1..CR-3 (<=5 words, avoid modifiers, use proper names when fitting).
- What code does instead:
  - No guidance beyond `maxLength=50`: `src/components/phases/ClueGiverView.tsx:53`.
- Severity: **NICE-TO-HAVE**
- Gameplay impact: **MINOR**
- Exact technical fix needed:
  1. Add non-blocking UI hints near clue input.
  2. Add optional lint-style warnings (word count, flagged modifiers list).
  3. Keep these advisory, not hard-blocking.

## Additional Notes
- `DevWalkthrough` intentionally mirrors the same mismatches (4/3/2/1 scoring, fixed 10-round flow): `src/components/screens/DevWalkthrough.tsx:118-121`, `...:133-136`, `...:153-154`, `...:161`.
- `RoundPhase`/store wiring in `src/lib/types.ts` and `src/store/gameStore.ts` are structurally consistent with the implemented 4-phase loop, but game-end and scoring semantics are currently the main divergence from official rules.
