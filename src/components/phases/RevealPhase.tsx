import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import Dial from '../dial/Dial'

export default function RevealPhase() {
  const currentRound = useGameStore((s) => s.currentRound)
  const game = useGameStore((s) => s.game)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const myPlayer = useGameStore((s) => s.getMyPlayer())

  if (!currentRound || !game) return null

  const handleNextRound = async () => {
    if (!game || !sessionToken) return
    await supabase.rpc('advance_round', {
      p_game_id: game.id,
      p_session_token: sessionToken,
    })
  }

  const scoreLabels = ['NOPE', 'Near', 'Good', 'Close!', 'BULLSEYE!']
  const scoreColors = ['#E63946', '#C0392B', '#E8532F', '#FF8C00', '#FFD700']

  return (
    <div className="flex flex-col items-center min-h-[100dvh] px-6 py-8 gap-4">
      <div className="text-center">
        <p className="text-text-secondary text-xs uppercase tracking-wider">
          Clue: <span className="text-text-primary font-bold">{currentRound.clue}</span>
        </p>
      </div>

      {/* Dial with reveal */}
      <Dial
        angle={currentRound.guess_angle ?? 90}
        targetAngle={currentRound.target_angle}
        onAngleChange={() => {}}
        draggable={false}
        revealed={true}
        spectrumLeft={currentRound.spectrum_left}
        spectrumRight={currentRound.spectrum_right}
      />

      {/* Score display */}
      <div className="text-center">
        <p
          className="text-4xl font-bold"
          style={{
            color: scoreColors[currentRound.active_team_score],
            animation: 'scorePopIn 0.5s ease-out 0.8s both',
          }}
        >
          {scoreLabels[currentRound.active_team_score]}
        </p>
        <p
          className="text-2xl font-bold mt-1"
          style={{ animation: 'scorePopIn 0.5s ease-out 1.0s both' }}
        >
          +{currentRound.active_team_score} points
        </p>
        {currentRound.opposing_team_bonus > 0 && (
          <p className="text-text-secondary text-sm mt-1">
            Opposing team gets +1 bonus (guessed {currentRound.opposing_guess} correctly)
          </p>
        )}
      </div>

      {/* Running score */}
      <div className="flex gap-8 text-center">
        <div>
          <p className="text-text-secondary text-xs uppercase">Team 1</p>
          <p className="text-2xl font-bold">{game.team_1_score}</p>
        </div>
        <div>
          <p className="text-text-secondary text-xs uppercase">Team 2</p>
          <p className="text-2xl font-bold">{game.team_2_score}</p>
        </div>
      </div>

      {/* Next round button (host only) */}
      {myPlayer?.is_host && (
        <button
          onClick={handleNextRound}
          className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider transition-all"
        >
          {game.current_round >= game.total_rounds ? 'Final Score' : 'Next Round'}
        </button>
      )}

      {!myPlayer?.is_host && (
        <p className="text-text-secondary text-sm">Waiting for host...</p>
      )}
    </div>
  )
}
