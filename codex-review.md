# Plan Review

## CORRECTNESS

1. **`target_angle` is exposed to all players via `rounds` realtime subscription**
- Why this is a problem: The plan subscribes everyone to `rounds`, and `rounds` includes `target_angle`. Any player can inspect websocket payloads/devtools and see the answer during guess phase.
- Concrete fix: Split round data into `rounds_public` and `rounds_secret` (or a secure view + RPC). Keep `target_angle` only in `rounds_secret` with RLS allowing only clue giver (and server logic). On reveal, copy a reveal-safe value into public state.

2. **No explicit RLS/policy design for tables and realtime channels**
- Why this is a problem: Without strict RLS, clients can read/modify other games, spoof actions, or subscribe to data they should not see.
- Concrete fix: Define RLS in Phase 1 for `games`, `players`, `rounds_public`, `rounds_secret`, `ready_players`, plus Realtime authorization policies. Use authenticated/anonymous Supabase auth identity and enforce `game_id` membership checks in policies and RPCs.

3. **RPC transitions are vulnerable to race conditions**
- Why this is a problem: Multiple clients can call `start_game`, `submit_clue`, `lock_guess`, or `advance_round` at nearly the same time, causing double transitions or inconsistent rounds/scores.
- Concrete fix: In each RPC, run a single transaction with `SELECT ... FOR UPDATE` on game/round rows, validate current phase, then update atomically. Add idempotency guards (`WHERE phase = ...`) and return clear conflict errors.

4. **Action authorization is underspecified (who can do what, exactly when)**
- Why this is a problem: Current RPC list does not define strict role checks (host-only start, active clue giver-only clue submission, active team-only lock, opposing team-only left/right).
- Concrete fix: Add explicit authorization checks in every RPC using `session_token`/auth identity + current phase + team membership + clue giver id. Reject invalid actor/phase combinations server-side.

5. **`session_token` rejoin model is not idempotent and can create duplicate players**
- Why this is a problem: Refresh/retry can call `join_game` again and create duplicates or split identity across rows.
- Concrete fix: Add a dedicated `rejoin_game(room_code, session_token)` RPC, unique constraint on `(game_id, session_token)`, and `join_game` behavior that upserts existing player identity when token already exists.

6. **Scoring and opposing-guess edge rules are ambiguous**
- Why this is a problem: “within 5/15/25/35%” and “left/right of needle” are underspecified (percent of what angular span, inclusive boundaries, tie handling when equal).
- Concrete fix: Define exact degree math in one canonical server function: explicit thresholds, inclusive/exclusive boundaries, clamp behavior, and tie rule (e.g., exact equality gives no opposing bonus). Mirror this logic client-side only for display.

7. **No authoritative phase timer model**
- Why this is a problem: Client countdowns drift; backgrounded phones pause timers. Phase could stall forever if a required player disconnects.
- Concrete fix: Store `phase_started_at` and `phase_deadline_at` in DB; enforce timeout transitions server-side (RPC/cron/edge function). Clients render countdown from server timestamps only.

8. **Public state shape allows impossible state combinations**
- Why this is a problem: Current schema does not enforce invariants like one round per `(game_id, round_number)`, legal score ranges, angle bounds, and valid phase/status combinations.
- Concrete fix: Add DB constraints: unique `(game_id, round_number)`, `CHECK` constraints for enums/ranges (`target_angle`, `guess_angle`, scores), and foreign keys with explicit `ON DELETE` behavior.

## PRACTICAL RISK

1. **Supabase Realtime ordering/jitter pitfalls are not accounted for**
- Why this is a problem: Broadcast messages can arrive late/out of order after reconnect; stale angle packets can overwrite newer dial state.
- Concrete fix: Include `{ game_id, round_id, phase, seq, sent_at }` in dial payloads. Apply only if `(round_id, phase)` matches current state and `seq` is newer than last seen.

2. **Realtime reconnect/resync flow is missing**
- Why this is a problem: Mobile browsers suspend sockets when backgrounded; presence and broadcast drift from DB truth.
- Concrete fix: On reconnect/subscribed, always fetch canonical game snapshot via RPC (`get_game_state`) and reset local store; treat broadcast as transient UI hints only.

3. **Broadcast/Presence channel access control is not defined**
- Why this is a problem: Room-code-only channel naming can enable unauthorized listeners/senders if channels are not private and policy-protected.
- Concrete fix: Use private channels and authorize channel join/send through RLS-backed Realtime policies requiring membership in that `game_id`.

4. **“Last-write-wins” simultaneous drag can conflict with lock timing**
- Why this is a problem: A late broadcast packet can visually move dial after `lock_guess`, causing perceived mismatch between displayed and scored angle.
- Concrete fix: Freeze dial input/render updates immediately when phase leaves `guess`, and have `lock_guess` return authoritative locked angle + timestamp for all clients.

5. **Host migration is listed but not designed**
- Why this is a problem: If host disconnects during critical actions, game can get stuck or split control.
- Concrete fix: Implement deterministic host election in server transaction (oldest online `joined_at` in game). Trigger on presence timeout or failed privileged RPC.

6. **Team composition and rotation edge cases are not fully defined**
- Why this is a problem: Start game with unbalanced/empty teams, clue giver disconnects, or team size 1 can break flow.
- Concrete fix: Enforce start preconditions (minimum players per team, minimum non-clue guesser on active team), define skip/auto-rotate rules when active clue giver disconnects.

7. **Spectrum deck lifecycle is underspecified**
- Why this is a problem: “~25 cards without replacement” can fail when rounds exceed deck size; reconnecting clients may diverge if shuffle only exists client-side.
- Concrete fix: Generate and store shuffled deck order server-side at game start (`deck_seed` + `deck_index` or explicit ordered IDs). Cap rounds to deck size or reshuffle with a documented rule.

8. **Verification plan is mostly manual and misses concurrency/load testing**
- Why this is a problem: Race conditions and realtime desync are unlikely to be caught with only two-device manual tests.
- Concrete fix: Add automated tests for scoring/phase transitions and a lightweight multi-client simulation test (6-10 clients, concurrent actions, reconnect storms).

9. **DB performance/indexing for realtime-heavy reads is not called out**
- Why this is a problem: As rows grow, round/player queries and presence-driven lookups can degrade.
- Concrete fix: Add indexes early: `players(game_id)`, `rounds(game_id, round_number DESC)`, `ready_players(round_id)`, and any frequent filter columns used by subscriptions/RPCs.

## NICE-TO-HAVE

1. **Global `user-scalable=no` is an accessibility tradeoff**
- Why this is a problem: It blocks pinch zoom for low-vision users and can be inconsistent across mobile browsers.
- Concrete fix: Keep zoom enabled globally; prevent gesture conflicts only on dial surface via `touch-action: none`, and ensure text inputs use >=16px to avoid iOS zoom-on-focus.

2. **Mobile viewport/safe-area behavior is only mentioned in testing, not implementation**
- Why this is a problem: iOS dynamic bars and notches can clip controls during gameplay.
- Concrete fix: Use `100dvh`/`svh` strategy plus `padding: env(safe-area-inset-*)` for critical UI containers and test both portrait/landscape.

3. **Keyboard and orientation transitions are not planned**
- Why this is a problem: Clue input on small screens can cause layout jumps and hidden CTA buttons.
- Concrete fix: Add explicit responsive states for keyboard-open and landscape; anchor primary CTAs away from keyboard/safe areas, and remeasure with `visualViewport` where needed.

4. **Operational observability is not included**
- Why this is a problem: During party usage, diagnosing stuck phases/reconnect bugs is hard without minimal telemetry.
- Concrete fix: Add lightweight event logging for phase transitions, RPC failures, reconnect counts, and channel subscribe status (console in dev, optional persisted logs in prod).

# Visual QA Round 1 Review

Scope reviewed: all files under `src/`, both SQL migration files under `supabase/migrations/`, and visual references `planning/Snip20260319_18.png` through `_22.png` plus `planning/visual-qa-audit.md`.

Validation run:
- `npm run lint` (pass)
- `npm run build` (pass)

## CORRECTNESS

1. **Hidden target data is still exposed to every client during guessing.**
Evidence: `src/components/screens/GameScreen.tsx:46`, `src/components/screens/GameScreen.tsx:123`, `src/lib/types.ts:36`, `src/components/phases/GuessPhase.tsx:73`, `src/components/phases/OpposingGuessPhase.tsx:35`. `target_angle` is fetched and stored for all players, then passed into dial props even when unrevealed.
Concrete fix: move secret round fields (`target_angle`) into a server-only table/view with strict RLS; expose reveal-safe public round state to non-clue players only after phase transition to reveal.

2. **`advance_round` has no actor authorization or phase guard.**
Evidence: `supabase/migrations/002_create_rpcs.sql:348-403` does not validate `p_session_token` at all and does not require current phase `reveal`.
Concrete fix: require host session validation and current-phase validation inside a transaction (`SELECT ... FOR UPDATE`) before advancing.

3. **`init_round` can be called by any player and can overwrite target/spectrum mid-round.**
Evidence: `supabase/migrations/002_create_rpcs.sql:178-205` only checks caller belongs to game.
Concrete fix: restrict to host (or trusted server role), require new round in `clue` with empty fields, and guard with `WHERE id = ... AND spectrum_left = '' AND target_angle = 0`.

4. **Round transition RPCs are race-prone and non-transactional.**
Evidence: `start_game`, `lock_guess`, `submit_opposing_guess`, `advance_round` perform multi-step reads/writes without row locking (`supabase/migrations/002_create_rpcs.sql:117-175`, `235-264`, `267-345`, `348-403`).
Concrete fix: wrap each transition in a single transaction with `FOR UPDATE` on game/round rows and explicit phase/idempotency checks.

5. **Game invariants are not enforced at schema level.**
Evidence: no unique `(game_id, round_number)` and no angle range checks in `supabase/migrations/001_create_tables.sql:27-44`.
Concrete fix: add constraints: `UNIQUE (game_id, round_number)`, `CHECK (target_angle BETWEEN 0 AND 180)`, `CHECK (guess_angle IS NULL OR guess_angle BETWEEN 0 AND 180)`, and non-negative score checks.

6. **Dial needle geometry is not faithful to reference and harms reveal clarity.**
Evidence: `src/components/dial/Needle.tsx:10-46` renders the large draggable circle on the outer arc and only a tiny center dot (`r=6`). Reference screens show a large central red knob with a pointer arm.
Concrete fix: move the primary knob to dial center, render a pointer arm toward angle, keep a small tip marker at the arc endpoint.

7. **Final score gauge geometry is materially different from reference behavior.**
Evidence: `src/components/ui/ScoreGauge.tsx:188-215` animates a red dot moving on the arc (with score text inside), while reference shows a central pivot knob + radial pointer over zone wedges.
Concrete fix: redesign `ScoreGauge` to use a center pivot circle with a rotating indicator arm and segment labeling closer to screenshot proportions.

8. **Mobile interaction can become blocked by non-scrollable root + fixed bottom UI.**
Evidence: `src/index.css:38` forces global `overflow: hidden`; phase screens use `min-h-[100dvh]` (`src/components/phases/*.tsx`), while emoji bar is `position: fixed` (`src/components/screens/GameScreen.tsx:233-235`).
Concrete fix: allow vertical scroll for screen containers (`overflow-y-auto`) and reserve bottom padding equal to emoji bar height; keep only dial surface non-scrollable.

9. **Clue entry can be inaccessible on iPhone keyboard open.**
Evidence: clue giver screen uses `autoFocus` input inside fixed-height layout (`src/components/phases/ClueGiverView.tsx:26-54`) with global overflow hidden.
Concrete fix: switch to `min-h-[100svh]` + `overflow-y-auto`, add keyboard-safe bottom padding, and avoid global overflow lock.

10. **Dial broadcast packets lack round/phase sequencing, enabling stale-angle application.**
Evidence: `src/hooks/useDialChannel.ts:70` sends only `{ angle, player_id }`, receiver blindly accepts (`:27-31`).
Concrete fix: include `game_id`, `round_id`, `phase`, `seq`, `sent_at`; discard packets not matching current round/phase or older sequence.

11. **`ready_players` realtime listener is unfiltered and can react to unrelated games.**
Evidence: `src/components/screens/GameScreen.tsx:145-147` subscribes to all `ready_players` changes globally.
Concrete fix: scope subscription to current round/game (e.g., filter by `round_id`) or denormalize `game_id` into `ready_players` and filter server-side.

12. **Pointer edge-case handling in dial drag is incomplete.**
Evidence: `src/hooks/useDial.ts:19` captures pointer on event target only, never releases capture explicitly; `pointToAngle` below-center clamp hard-snaps center-bottom touches to angle `0` (`src/components/dial/dialGeometry.ts:24-27`).
Concrete fix: capture/release on `currentTarget`, store active pointerId, release on up/cancel, and clamp below-center by nearest previous angle or nearest side with `dx` epsilon handling.

## PRACTICAL RISK

1. **No RLS/policy setup is present for production Supabase tables/realtime.**
Evidence: `supabase/migrations/001_create_tables.sql` and `002_create_rpcs.sql` define schema/RPCs but no `ENABLE ROW LEVEL SECURITY` or policies.
Concrete fix: enable RLS for all gameplay tables and write explicit membership/role policies; require RPCs to enforce actor + game membership.

2. **`set_team` allows team switching at any time.**
Evidence: `supabase/migrations/002_create_rpcs.sql:99-114` has no game status check.
Concrete fix: block team changes once game is `in_progress` unless implementing explicit late-join rules.

3. **`start_game` can create duplicate round-1 records under concurrent host calls.**
Evidence: `supabase/migrations/002_create_rpcs.sql:154-168` has no guard `WHERE status = 'lobby'` and no unique round constraint.
Concrete fix: atomic status transition with guard and unique `(game_id, round_number)` constraint.

4. **Deck/random target generation is client-host authoritative.**
Evidence: `src/components/screens/GameScreen.tsx:73-85` chooses spectrum + target on host client via `Math.random()`.
Concrete fix: generate deck order and target angle server-side in RPC (deterministic seed stored in DB).

5. **Auto-lock can race with consensus and lock a stale local needle angle.**
Evidence: in `GuessPhase`, all active guessers can trigger `lock_guess` when all ready (`src/components/phases/GuessPhase.tsx:29-40`), but each may have different local lerped angle.
Concrete fix: designate a single locker (host/first ready) or store authoritative team needle in DB/broadcast with monotonic seq and lock from that canonical value.

6. **Action RPC errors are mostly ignored in UI.**
Evidence: `ClueGiverView`, `OpposingGuessPhase`, `RevealPhase`, `Lobby` call RPCs without error handling (`src/components/phases/ClueGiverView.tsx:14-23`, `OpposingGuessPhase.tsx:14-22`, `RevealPhase.tsx:13-19`, `src/components/lobby/Lobby.tsx:13-28`).
Concrete fix: check `{ error }` for each call, surface user-visible failure states, and roll back optimistic flags (`submitted`, `submitting`).

7. **Phase timeout constants are defined but unused.**
Evidence: `src/lib/constants.ts:19-24` (`PHASE_TIMEOUTS`) has no consumers.
Concrete fix: implement server-enforced phase deadlines and client countdown based on server timestamps.

8. **Session clearing leaves some ephemeral state dirty.**
Evidence: `src/store/gameStore.ts:84-97` does not reset `isDragging` or `onlinePlayerIds`.
Concrete fix: include full ephemeral reset in `clearSession`.

9. **Shared SVG IDs can collide when multiple dials/gauges are mounted.**
Evidence: fixed IDs `dialClip` and `arcGradient` in `src/components/dial/Dial.tsx:57`, `src/components/dial/DialArc.tsx:17`.
Concrete fix: generate unique IDs per component instance (`useId`) and reference them locally.

10. **Lobby does not scale to larger player counts without clipping.**
Evidence: `src/components/lobby/Lobby.tsx:36-86` uses fixed two-column cards inside non-scroll root; card content has no internal scroll.
Concrete fix: make lobby body scrollable and add max-height + internal scroll for team rosters.

11. **`advance_round` can fail when next team has no players.**
Evidence: `supabase/migrations/002_create_rpcs.sql:376-385` assumes `v_team_players` is non-null for modulo/indexing.
Concrete fix: validate team roster before rotation and either prevent transition or auto-handle forfeits.

12. **Realtime fetch model is chatty and vulnerable to stale async overwrites.**
Evidence: each DB event triggers full-table refetches (`src/components/screens/GameScreen.tsx:112-154`).
Concrete fix: apply payload deltas where possible, or serialize refetches with abort/cancel logic and version checks.

## NICE-TO-HAVE

1. **Home hero is still stylistically far from screenshot composition.**
Evidence: `src/components/screens/HomeScreen.tsx:13-44` draws simple semicircle bands, but reference uses layered head silhouettes with deeper shape language.
Concrete fix: replace with custom SVG silhouette layers (non-copied but compositionally similar) and texture blend.

2. **Guess/reveal dial still reads smaller than reference in vertical dominance.**
Evidence: phase layouts place dial within generic stacked flow (`src/components/phases/GuessPhase.tsx:61-80`, `RevealPhase.tsx:25-42`).
Concrete fix: allocate dial a larger dedicated area (`flex-1`, reduced top spacing, larger viewbox rendering footprint).

3. **Missing teammate position markers around dial in guess phase.**
Evidence: no component or render path for teammate guess indicators in `GuessPhase`/`Dial`.
Concrete fix: render small emoji markers at last-known teammate angles (excluding clue giver) with subtle fade/stack handling.

4. **Spectrum label resilience could be improved for long strings.**
Evidence: labels use `max-w-[45%]` with no explicit `break-words` in `src/components/dial/Dial.tsx:95-100`.
Concrete fix: add `break-words`/`text-pretty` and ensure bottom padding so multi-line labels never collide with CTA/footer.

5. **No reduced-motion accommodation for high-motion effects.**
Evidence: global animations in `src/styles/animations.css` and repeated emoji motion have no `prefers-reduced-motion` handling.
Concrete fix: add a reduced-motion media query to disable/shorten non-essential animation.

6. **Screen-to-screen phase swaps are hard cuts.**
Evidence: phase rendering in `src/components/screens/GameScreen.tsx:206-226` swaps components instantly.
Concrete fix: wrap phase view in a keyed transition container (150-250ms fade/slide).

7. **Final score wording/button behavior is not true "play again".**
Evidence: `FinalScore` buttons both clear session and route home (`src/components/phases/FinalScore.tsx:19-28`).
Concrete fix: implement a real `restart_game` RPC (same room/players) for `Play Again`; keep `Back to Lobby` as room return.

8. **Dead/unused state and demo logic should be cleaned before ship.**
Evidence: `onlinePlayerIds` / `isDragging` store fields unused (`src/store/gameStore.ts:19-33`), `revealed` state in walkthrough only affects button text (`src/components/screens/DevWalkthrough.tsx:49`, `257-261`).
Concrete fix: remove unused fields or wire them to real features; simplify dev-only artifacts.

9. **Visual hierarchy in lobby remains light compared to game screens.**
Evidence: team rows are text-only with minimal weight (`src/components/lobby/Lobby.tsx:46-75`).
Concrete fix: use player chips/cards with stronger contrast and larger emoji sizing.

10. **Animation timing consistency can be standardized.**
Evidence: repeated inline animation strings across components (`RevealPhase`, `FinalScore`, `DevWalkthrough`).
Concrete fix: centralize motion tokens (`--duration-fast`, `--duration-med`, `--ease-pop`) and reuse via utility classes.

# Rules Fix Review

Date: 2026-03-21
Scope reviewed:
- `planning/wavelength-rules.md`
- `planning/rules-audit.md`
- `src/lib/scoring.ts`
- `src/lib/scoring.test.ts`
- `src/lib/constants.ts`
- `src/components/dial/TargetWedge.tsx`
- `src/components/phases/ClueGiverView.tsx`
- `src/components/screens/DevWalkthrough.tsx`
- `src/components/phases/RevealPhase.tsx`
- `supabase/migrations/20260320000002_create_rpcs.sql`

## Quick Checks

1. Scoring thresholds parity (`constants.ts` vs SQL RPC): **PASS**
- Client: `0.035 / 0.075 / 0.14` in `src/lib/constants.ts:5-7`.
- SQL: same thresholds in `supabase/migrations/20260320000002_create_rpcs.sql:329-332`.

2. `TargetWedge` visual vs scoring math: **PASS (current values match)**
- Visual half-widths are `6.3 / 13.5 / 25.2` in `src/components/dial/TargetWedge.tsx:11-13`.
- These exactly equal `threshold * 180` from `src/lib/constants.ts:5-7`.

3. Catch-up rule implemented in client and server: **FAIL**
- Client walkthrough always alternates teams: `src/components/screens/DevWalkthrough.tsx:138`.
- Server `advance_round` always alternates teams: `supabase/migrations/20260320000002_create_rpcs.sql:423-424`.

4. Starting handicap implemented in `start_game` SQL: **FAIL**
- `start_game` does not set initial handicap score; it only sets status/current round/active team in `supabase/migrations/20260320000002_create_rpcs.sql:170-172`.

5. Remaining mismatches from previous audit: **YES** (listed below by severity).

6. Edge cases in new helpers:
- `shouldCatchUp` and `getStartingScores` are logically fine for expected inputs, but currently unused in runtime flow (only used in tests).
- `shouldGameEnd` cannot encode “both teams get an overtime turn cycle” from official tie rule by itself.

## CORRECTNESS

1. **Catch-up bonus-turn rule is still not implemented in gameplay flow.**
- Evidence:
  - `DevWalkthrough` does not use `shouldCatchUp` and always flips active team (`src/components/screens/DevWalkthrough.tsx:138`).
  - Server `advance_round` unconditionally alternates active team (`supabase/migrations/20260320000002_create_rpcs.sql:423-424`).
- Concrete fix:
  1. In `advance_round`, read prior round score/team and compute catch-up condition (`active_team_score = 4` and still behind after score update); keep same team when true.
  2. In `DevWalkthrough`, compute next team with `shouldCatchUp(...)` instead of always toggling.
  3. Add server and client tests for catch-up true/false branches.

2. **Starting handicap (+1 to non-starting team) is still missing in `start_game`.**
- Evidence:
  - No score initialization in `start_game` update (`supabase/migrations/20260320000002_create_rpcs.sql:170-172`).
  - Existing helper `getStartingScores` exists (`src/lib/scoring.ts:69-73`) but is not wired into SQL/client flow.
- Concrete fix:
  1. In `start_game`, set initial scores with handicap when activating the game.
  2. Mirror this in walkthrough/demo state initialization so dev flow matches production.
  3. Add an RPC-level test/verification query for initial score state immediately after start.

3. **Overtime tie rule remains only partially implemented and can end too early.**
- Evidence:
  - Official rule requires each team to play additional rounds when tied (`planning/wavelength-rules.md:71`).
  - End condition is currently “10+ and not tied” (`src/lib/scoring.ts:47-49`, `supabase/migrations/20260320000002_create_rpcs.sql:415-418`), with no overtime-cycle tracking.
- Concrete fix:
  1. Track overtime cycle state in DB (e.g., overtime start round or turns-since-tie).
  2. Only finalize once the required post-tie team-cycle rule has been satisfied.
  3. Keep `shouldGameEnd` as a basic helper, but move authoritative overtime completion logic to server state.

4. **Re-spin/target-generation rule is still not addressed.**
- Evidence:
  - Target generation remains host-client random in fixed `15..165` range (`src/components/screens/GameScreen.tsx:76-78`, `src/lib/constants.ts:10-11`).
  - Official rules call for re-spin behavior when visibility condition fails (`planning/wavelength-rules.md:18`).
- Concrete fix:
  1. Move target generation to server RPC.
  2. Implement re-roll or equivalent visibility-safe rule derived from bullseye width.
  3. Remove hard dependency on host-side `Math.random()` for authoritative targets.

## PRACTICAL RISK

1. **`target_angle` is still exposed to all clients (secret leakage).**
- Evidence:
  - Client fetches full `rounds` row via `select('*')` (`src/components/screens/GameScreen.tsx:45`, `src/components/screens/GameScreen.tsx:129-133`).
  - `Round` type includes `target_angle` for everyone (`src/lib/types.ts:36`).
- Concrete fix:
  1. Split round data into public vs secret payloads (RPC/view).
  2. Gate secret field access to clue giver/server.
  3. Reveal target to all only in reveal phase.

2. **Psychic communication lockout still not enforced.**
- Evidence:
  - Emoji bar is shown in all non-clue phases (`src/components/screens/GameScreen.tsx:211`), without clue-giver exclusion during `guess`/`opposing_guess`.
- Concrete fix:
  1. Hide/disable emoji for clue giver during `guess` and `opposing_guess`.
  2. Optionally enforce this server-side by rejecting clue-giver reactions in locked phases.

3. **Mandatory clue rules remain unvalidated.**
- Evidence:
  - Client only checks non-empty + max length (`src/components/phases/ClueGiverView.tsx:14`, `src/components/phases/ClueGiverView.tsx:62`).
  - SQL `submit_clue` stores clue directly (`supabase/migrations/20260320000002_create_rpcs.sql:258`).
- Concrete fix:
  1. Add server-side clue lint/rejection for enforceable constraints (numbers/card words).
  2. Return structured validation errors from RPC and surface them in UI.

4. **Team-balance and first-psychic setup rules are still not implemented.**
- Evidence:
  - Start checks only “both teams non-empty” (`supabase/migrations/20260320000002_create_rpcs.sql:155-164`).
  - First clue giver still auto-selects first team-1 joiner (`supabase/migrations/20260320000002_create_rpcs.sql:166-167`).
- Concrete fix:
  1. Enforce team-size delta threshold (e.g., `<= 1`) before start.
  2. Add explicit round-one psychic selection in lobby flow.

## NICE-TO-HAVE

1. **`TargetWedge` duplicates scoring geometry as hardcoded numbers.**
- Evidence:
  - Hardcoded half-widths in `src/components/dial/TargetWedge.tsx:11-13`.
  - Canonical thresholds live separately in `src/lib/constants.ts:5-7`.
- Concrete fix:
  1. Derive `halfWidth` directly from `SCORING_BANDS` (`threshold * 180`) in one shared mapping utility.
  2. Add a small unit test asserting wedge geometry generation from constants.
