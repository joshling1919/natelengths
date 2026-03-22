-- Generate a random room code (4 uppercase letters, excluding O/I/L)
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ';
  code TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..4 LOOP
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Create a new game
CREATE OR REPLACE FUNCTION create_game(
  p_host_name TEXT,
  p_host_emoji TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_game_id UUID;
  v_room_code TEXT;
  v_player_id UUID;
  v_session_token TEXT;
  v_attempts INTEGER := 0;
BEGIN
  v_session_token := gen_random_uuid()::TEXT;

  -- Generate unique room code with retry
  LOOP
    v_room_code := generate_room_code();
    BEGIN
      INSERT INTO games (room_code) VALUES (v_room_code) RETURNING id INTO v_game_id;
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      v_attempts := v_attempts + 1;
      IF v_attempts > 10 THEN
        RAISE EXCEPTION 'Could not generate unique room code';
      END IF;
    END;
  END LOOP;

  -- Create host player
  INSERT INTO players (game_id, display_name, emoji, is_host, session_token)
  VALUES (v_game_id, p_host_name, p_host_emoji, true, v_session_token)
  RETURNING id INTO v_player_id;

  RETURN jsonb_build_object(
    'game_id', v_game_id,
    'room_code', v_room_code,
    'player_id', v_player_id,
    'session_token', v_session_token
  );
END;
$$ LANGUAGE plpgsql;

-- Join an existing game
CREATE OR REPLACE FUNCTION join_game(
  p_room_code TEXT,
  p_display_name TEXT,
  p_emoji TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_game_id UUID;
  v_game_status TEXT;
  v_player_id UUID;
  v_session_token TEXT;
BEGIN
  SELECT id, status INTO v_game_id, v_game_status
  FROM games WHERE room_code = upper(p_room_code);

  IF v_game_id IS NULL THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game_status != 'lobby' THEN
    RAISE EXCEPTION 'Game already in progress';
  END IF;

  v_session_token := gen_random_uuid()::TEXT;

  INSERT INTO players (game_id, display_name, emoji, session_token)
  VALUES (v_game_id, p_display_name, p_emoji, v_session_token)
  RETURNING id INTO v_player_id;

  RETURN jsonb_build_object(
    'game_id', v_game_id,
    'room_code', upper(p_room_code),
    'player_id', v_player_id,
    'session_token', v_session_token
  );
END;
$$ LANGUAGE plpgsql;

-- Set a player's team
CREATE OR REPLACE FUNCTION set_team(
  p_player_id UUID,
  p_team INTEGER,
  p_session_token TEXT
)
RETURNS VOID AS $$
DECLARE
  v_game_status TEXT;
BEGIN
  -- Verify game is still in lobby
  SELECT g.status INTO v_game_status
  FROM players p
  JOIN games g ON g.id = p.game_id
  WHERE p.id = p_player_id AND p.session_token = p_session_token;

  IF v_game_status IS NULL THEN
    RAISE EXCEPTION 'Player not found or invalid session';
  END IF;

  IF v_game_status != 'lobby' THEN
    RAISE EXCEPTION 'Cannot change teams while game is in progress';
  END IF;

  UPDATE players
  SET team = p_team
  WHERE id = p_player_id AND session_token = p_session_token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found or invalid session';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Start the game (host only)
CREATE OR REPLACE FUNCTION start_game(
  p_game_id UUID,
  p_session_token TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_host_id UUID;
  v_team1_players UUID[];
  v_team2_players UUID[];
  v_clue_giver_id UUID;
  v_round_id UUID;
  v_spectrum RECORD;
BEGIN
  -- Verify host
  SELECT id INTO v_host_id
  FROM players
  WHERE game_id = p_game_id AND session_token = p_session_token AND is_host = true;

  IF v_host_id IS NULL THEN
    RAISE EXCEPTION 'Only the host can start the game';
  END IF;

  -- Verify both teams have players
  SELECT array_agg(id ORDER BY joined_at) INTO v_team1_players
  FROM players WHERE game_id = p_game_id AND team = 1;

  SELECT array_agg(id ORDER BY joined_at) INTO v_team2_players
  FROM players WHERE game_id = p_game_id AND team = 2;

  IF v_team1_players IS NULL OR v_team2_players IS NULL THEN
    RAISE EXCEPTION 'Both teams need at least one player';
  END IF;

  -- First clue giver is first player on team 1
  v_clue_giver_id := v_team1_players[1];

  -- Update game status
  UPDATE games
  SET status = 'in_progress', current_round = 1, active_team = 1, team_2_score = 1, updated_at = now()
  WHERE id = p_game_id;

  -- Create first round (spectrum selection will be done client-side, passed in later)
  -- For now, use placeholder - the actual spectrum is set via a separate call
  INSERT INTO rounds (game_id, round_number, spectrum_left, spectrum_right, target_angle, clue_giver_id, active_team)
  VALUES (
    p_game_id, 1,
    '', '', -- Will be set by client
    0, -- Will be set by client
    v_clue_giver_id,
    1
  )
  RETURNING id INTO v_round_id;

  RETURN jsonb_build_object(
    'round_id', v_round_id,
    'clue_giver_id', v_clue_giver_id
  );
END;
$$ LANGUAGE plpgsql;

-- Initialize a round with spectrum and target (called right after start_game or advance_round)
CREATE OR REPLACE FUNCTION init_round(
  p_round_id UUID,
  p_spectrum_left TEXT,
  p_spectrum_right TEXT,
  p_target_angle FLOAT,
  p_session_token TEXT
)
RETURNS VOID AS $$
DECLARE
  v_game_id UUID;
  v_is_host BOOLEAN;
  v_updated INTEGER;
BEGIN
  -- Verify caller is the host
  SELECT r.game_id, p.is_host INTO v_game_id, v_is_host
  FROM rounds r
  JOIN players p ON p.game_id = r.game_id
  WHERE r.id = p_round_id AND p.session_token = p_session_token;

  IF v_game_id IS NULL THEN
    RAISE EXCEPTION 'Round not found or invalid session';
  END IF;

  IF NOT v_is_host THEN
    RAISE EXCEPTION 'Only the host can initialize a round';
  END IF;

  -- Only update if spectrum is still empty (prevent overwriting mid-round)
  UPDATE rounds
  SET spectrum_left = p_spectrum_left,
      spectrum_right = p_spectrum_right,
      target_angle = p_target_angle
  WHERE id = p_round_id AND spectrum_left = '';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN
    RAISE EXCEPTION 'Round already initialized';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Submit a clue (clue giver only, must be in clue phase)
CREATE OR REPLACE FUNCTION submit_clue(
  p_round_id UUID,
  p_clue TEXT,
  p_session_token TEXT
)
RETURNS VOID AS $$
DECLARE
  v_clue_giver_id UUID;
  v_phase TEXT;
  v_player_id UUID;
BEGIN
  SELECT clue_giver_id, phase INTO v_clue_giver_id, v_phase FROM rounds WHERE id = p_round_id;
  SELECT id INTO v_player_id FROM players WHERE session_token = p_session_token;

  IF v_player_id IS NULL OR v_player_id != v_clue_giver_id THEN
    RAISE EXCEPTION 'Only the clue giver can submit a clue';
  END IF;

  IF v_phase != 'clue' THEN
    RETURN; -- Idempotent: already past clue phase
  END IF;

  UPDATE rounds SET clue = p_clue, phase = 'guess' WHERE id = p_round_id AND phase = 'clue';
END;
$$ LANGUAGE plpgsql;

-- Lock in the team's guess (must be in guess phase)
CREATE OR REPLACE FUNCTION lock_guess(
  p_round_id UUID,
  p_angle FLOAT,
  p_session_token TEXT
)
RETURNS VOID AS $$
DECLARE
  v_game_id UUID;
  v_active_team INTEGER;
  v_phase TEXT;
  v_player_team INTEGER;
BEGIN
  SELECT r.game_id, r.active_team, r.phase INTO v_game_id, v_active_team, v_phase
  FROM rounds r WHERE r.id = p_round_id;

  IF v_phase != 'guess' THEN
    RETURN; -- Idempotent: already past guess phase
  END IF;

  SELECT team INTO v_player_team
  FROM players WHERE session_token = p_session_token AND game_id = v_game_id;

  IF v_player_team != v_active_team THEN
    RAISE EXCEPTION 'Only the active team can lock in a guess';
  END IF;

  UPDATE rounds SET guess_angle = p_angle, phase = 'opposing_guess'
  WHERE id = p_round_id AND phase = 'guess';
END;
$$ LANGUAGE plpgsql;

-- Submit opposing team's left/right guess (must be in opposing_guess phase)
CREATE OR REPLACE FUNCTION submit_opposing_guess(
  p_round_id UUID,
  p_direction TEXT,
  p_session_token TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_game_id UUID;
  v_active_team INTEGER;
  v_phase TEXT;
  v_player_team INTEGER;
  v_target_angle FLOAT;
  v_guess_angle FLOAT;
  v_active_score INTEGER;
  v_opposing_bonus INTEGER;
  v_distance FLOAT;
BEGIN
  SELECT r.game_id, r.active_team, r.target_angle, r.guess_angle, r.phase
  INTO v_game_id, v_active_team, v_target_angle, v_guess_angle, v_phase
  FROM rounds r WHERE r.id = p_round_id;

  IF v_phase != 'opposing_guess' THEN
    RETURN jsonb_build_object('already_processed', true);
  END IF;

  SELECT team INTO v_player_team
  FROM players WHERE session_token = p_session_token AND game_id = v_game_id;

  IF v_player_team = v_active_team THEN
    RAISE EXCEPTION 'Only the opposing team can guess left/right';
  END IF;

  -- Calculate active team score (thresholds must match client SCORING_BANDS)
  v_distance := abs(v_target_angle - v_guess_angle) / 180.0;
  IF v_distance <= 0.035 THEN v_active_score := 4;
  ELSIF v_distance <= 0.075 THEN v_active_score := 3;
  ELSIF v_distance <= 0.14 THEN v_active_score := 2;
  ELSE v_active_score := 0;
  END IF;

  -- Calculate opposing bonus (no bonus when active team hits bullseye)
  v_opposing_bonus := 0;
  IF v_active_score != 4 AND v_target_angle != v_guess_angle THEN
    IF (p_direction = 'left' AND v_target_angle < v_guess_angle) OR
       (p_direction = 'right' AND v_target_angle > v_guess_angle) THEN
      v_opposing_bonus := 1;
    END IF;
  END IF;

  -- Update round (with phase guard for idempotency)
  UPDATE rounds
  SET opposing_guess = p_direction,
      active_team_score = v_active_score,
      opposing_team_bonus = v_opposing_bonus,
      phase = 'reveal'
  WHERE id = p_round_id AND phase = 'opposing_guess';

  -- Update game scores
  IF v_active_team = 1 THEN
    UPDATE games
    SET team_1_score = team_1_score + v_active_score,
        team_2_score = team_2_score + v_opposing_bonus,
        updated_at = now()
    WHERE id = v_game_id;
  ELSE
    UPDATE games
    SET team_2_score = team_2_score + v_active_score,
        team_1_score = team_1_score + v_opposing_bonus,
        updated_at = now()
    WHERE id = v_game_id;
  END IF;

  RETURN jsonb_build_object(
    'active_team_score', v_active_score,
    'opposing_team_bonus', v_opposing_bonus
  );
END;
$$ LANGUAGE plpgsql;

-- Advance to next round
CREATE OR REPLACE FUNCTION advance_round(
  p_game_id UUID,
  p_session_token TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_game RECORD;
  v_caller_id UUID;
  v_current_phase TEXT;
  v_next_round INTEGER;
  v_next_team INTEGER;
  v_team_players UUID[];
  v_round_count INTEGER;
  v_clue_giver_idx INTEGER;
  v_clue_giver_id UUID;
  v_round_id UUID;
  v_prev_score INTEGER;
  v_prev_team INTEGER;
BEGIN
  -- Verify caller belongs to this game
  SELECT id INTO v_caller_id
  FROM players
  WHERE game_id = p_game_id AND session_token = p_session_token;

  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Player not found or invalid session';
  END IF;

  -- Verify the current round is in reveal phase
  SELECT r.phase INTO v_current_phase
  FROM rounds r
  WHERE r.game_id = p_game_id
  ORDER BY r.round_number DESC
  LIMIT 1;

  IF v_current_phase IS NULL OR v_current_phase != 'reveal' THEN
    RAISE EXCEPTION 'Can only advance from reveal phase';
  END IF;

  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  v_next_round := v_game.current_round + 1;

  -- Score-based game end: either team has 10+ and is strictly ahead
  IF GREATEST(v_game.team_1_score, v_game.team_2_score) >= 10
     AND v_game.team_1_score != v_game.team_2_score THEN
    -- Game over
    UPDATE games SET status = 'finished', updated_at = now() WHERE id = p_game_id;
    RETURN jsonb_build_object('finished', true);
  END IF;

  -- Fetch previous round info for catch-up check
  SELECT active_team_score, active_team INTO v_prev_score, v_prev_team
  FROM rounds WHERE game_id = p_game_id ORDER BY round_number DESC LIMIT 1;

  -- Check catch-up rule: bullseye (4) AND still behind
  IF v_prev_score = 4 THEN
    IF v_prev_team = 1 AND v_game.team_1_score < v_game.team_2_score THEN
      v_next_team := 1;
    ELSIF v_prev_team = 2 AND v_game.team_2_score < v_game.team_1_score THEN
      v_next_team := 2;
    ELSE
      v_next_team := CASE WHEN v_game.active_team = 1 THEN 2 ELSE 1 END;
    END IF;
  ELSE
    v_next_team := CASE WHEN v_game.active_team = 1 THEN 2 ELSE 1 END;
  END IF;

  -- Get team players sorted by join order
  SELECT array_agg(id ORDER BY joined_at) INTO v_team_players
  FROM players WHERE game_id = p_game_id AND team = v_next_team;

  -- Rotate clue giver within the team
  -- Count how many rounds this team has played
  SELECT count(*) INTO v_round_count
  FROM rounds WHERE game_id = p_game_id AND active_team = v_next_team;

  v_clue_giver_idx := (v_round_count % array_length(v_team_players, 1)) + 1;
  v_clue_giver_id := v_team_players[v_clue_giver_idx];

  -- Update game
  UPDATE games
  SET current_round = v_next_round, active_team = v_next_team, updated_at = now()
  WHERE id = p_game_id;

  -- Create new round (spectrum/target set by client via init_round)
  INSERT INTO rounds (game_id, round_number, spectrum_left, spectrum_right, target_angle, clue_giver_id, active_team)
  VALUES (p_game_id, v_next_round, '', '', 0, v_clue_giver_id, v_next_team)
  RETURNING id INTO v_round_id;

  RETURN jsonb_build_object(
    'round_id', v_round_id,
    'clue_giver_id', v_clue_giver_id,
    'finished', false
  );
END;
$$ LANGUAGE plpgsql;
