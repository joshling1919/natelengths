export type GameStatus = 'lobby' | 'in_progress' | 'finished'
export type RoundPhase = 'clue' | 'guess' | 'opposing_guess' | 'reveal'
export type TeamNumber = 1 | 2
export type OpposingGuess = 'left' | 'right'

export interface Game {
  id: string
  room_code: string
  status: GameStatus
  current_round: number
  total_rounds: number
  team_1_score: number
  team_2_score: number
  active_team: TeamNumber
  created_at: string
  updated_at: string
}

export interface Player {
  id: string
  game_id: string
  display_name: string
  emoji: string
  team: TeamNumber | null
  is_host: boolean
  session_token: string
  joined_at: string
}

export interface Round {
  id: string
  game_id: string
  round_number: number
  spectrum_left: string
  spectrum_right: string
  target_angle: number
  clue_giver_id: string
  clue: string | null
  phase: RoundPhase
  guess_angle: number | null
  opposing_guess: OpposingGuess | null
  active_team_score: number
  opposing_team_bonus: number
  active_team: TeamNumber
  created_at: string
}

export interface Spectrum {
  left: string
  right: string
}
