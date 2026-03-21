-- Games table
CREATE TABLE games (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'in_progress', 'finished')),
  current_round INTEGER NOT NULL DEFAULT 0,
  total_rounds INTEGER NOT NULL DEFAULT 10,
  team_1_score INTEGER NOT NULL DEFAULT 0,
  team_2_score INTEGER NOT NULL DEFAULT 0,
  active_team INTEGER NOT NULL DEFAULT 1 CHECK (active_team IN (1, 2)),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Players table
CREATE TABLE players (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES games(id) ON DELETE CASCADE NOT NULL,
  display_name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  team INTEGER CHECK (team IS NULL OR team IN (1, 2)),
  is_host BOOLEAN DEFAULT false,
  session_token TEXT UNIQUE NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT now()
);

-- Rounds table
CREATE TABLE rounds (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES games(id) ON DELETE CASCADE NOT NULL,
  round_number INTEGER NOT NULL,
  spectrum_left TEXT NOT NULL,
  spectrum_right TEXT NOT NULL,
  target_angle FLOAT NOT NULL,
  clue_giver_id UUID REFERENCES players(id) NOT NULL,
  clue TEXT,
  phase TEXT NOT NULL DEFAULT 'clue' CHECK (phase IN ('clue', 'guess', 'opposing_guess', 'reveal')),
  guess_angle FLOAT,
  opposing_guess TEXT CHECK (opposing_guess IS NULL OR opposing_guess IN ('left', 'right')),
  active_team_score INTEGER DEFAULT 0,
  opposing_team_bonus INTEGER DEFAULT 0,
  active_team INTEGER NOT NULL CHECK (active_team IN (1, 2)),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Ready players table (tracks who hit "I'M READY")
CREATE TABLE ready_players (
  round_id UUID REFERENCES rounds(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  PRIMARY KEY (round_id, player_id)
);

-- Indexes
CREATE INDEX idx_players_game_id ON players(game_id);
CREATE INDEX idx_players_session_token ON players(session_token);
CREATE INDEX idx_rounds_game_id ON rounds(game_id);
CREATE INDEX idx_games_room_code ON games(room_code);

-- Enable realtime on all tables
ALTER PUBLICATION supabase_realtime ADD TABLE games;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE rounds;
ALTER PUBLICATION supabase_realtime ADD TABLE ready_players;
