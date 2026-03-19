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
