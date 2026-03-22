import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import { shouldGameEnd } from '../../lib/scoring'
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

  const scoreLabels = ['NOPE', 'N/A', 'Good', 'Close!', 'BULLSEYE!']
  const scoreColors = ['#E63946', '#E63946', '#E8532F', '#FF8C00', '#FFD700']

  return (
    <div className="h-full w-full flex flex-col px-5 pt-2 pb-2">
      <div className="text-center shrink-0">
        <p className="text-text-secondary text-xs uppercase tracking-wider">
          Clue: <span className="text-text-primary font-bold">{currentRound.clue}</span>
        </p>
      </div>

      <div className="flex-1 min-h-0 flex items-center">
        <Dial
          className="w-full max-w-[390px] mx-auto"
          angle={currentRound.guess_angle ?? 90}
          targetAngle={currentRound.target_angle}
          onAngleChange={() => {}}
          draggable={false}
          revealed={true}
          spectrumLeft={currentRound.spectrum_left}
          spectrumRight={currentRound.spectrum_right}
        />
      </div>

      <div className="text-center shrink-0">
        <p
          className="text-5xl font-black"
          style={{
            color: scoreColors[currentRound.active_team_score],
            animation: 'scorePopIn 0.5s ease-out 0.8s both',
          }}
        >
          {scoreLabels[currentRound.active_team_score]}
        </p>
        <p
          className="text-4xl font-bold mt-1"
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

      <div className="flex gap-8 text-center justify-center shrink-0">
        <div>
          <p className="text-text-secondary text-xs uppercase">Team 1</p>
          <p className="text-3xl font-bold">{game.team_1_score}</p>
        </div>
        <div>
          <p className="text-text-secondary text-xs uppercase">Team 2</p>
          <p className="text-3xl font-bold">{game.team_2_score}</p>
        </div>
      </div>

      {myPlayer?.is_host && (
        <button
          onClick={handleNextRound}
          className="w-full max-w-xs mx-auto py-3 rounded-3xl bg-accent text-bg-primary font-black text-3xl uppercase tracking-wide transition-all shrink-0"
        >
          {shouldGameEnd(game.team_1_score, game.team_2_score) ? 'Final Score' : 'Next Round'}
        </button>
      )}

      {!myPlayer?.is_host && (
        <p className="text-text-secondary text-sm text-center shrink-0">Waiting for host...</p>
      )}
    </div>
  )
}
