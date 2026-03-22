import { useGameStore } from '../../store/gameStore'
import { useNavigate } from 'react-router-dom'
import ScoreGauge from '../ui/ScoreGauge'

export default function FinalScore() {
  const game = useGameStore((s) => s.game)
  const clearSession = useGameStore((s) => s.clearSession)
  const navigate = useNavigate()

  if (!game) return null

  const team1Wins = game.team_1_score > game.team_2_score
  const tie = game.team_1_score === game.team_2_score

  const winningScore = Math.max(game.team_1_score, game.team_2_score)
  // Use a reasonable max for the gauge (game ends at 10+, but scores can go higher in overtime)
  const maxPossible = Math.max(winningScore + 4, 20)

  const handlePlayAgain = () => {
    // Navigate back to the game lobby to start a new game
    clearSession()
    navigate('/')
  }

  const handleBackToLobby = () => {
    clearSession()
    navigate('/')
  }

  return (
    <div className="h-full w-full flex flex-col px-5 pt-3 pb-2">
      <p
        className="text-text-secondary text-sm uppercase tracking-wider text-center shrink-0"
        style={{ animation: 'fadeSlideUp 0.5s ease-out both' }}
      >
        Final Score
      </p>

      <p
        className="text-5xl font-bold text-center mt-1 shrink-0"
        style={{ animation: 'fadeSlideUp 0.5s ease-out 0.15s both' }}
      >
        {winningScore} points
      </p>

      <div
        className="flex-1 min-h-0 flex items-center"
        style={{ animation: 'fadeSlideUp 0.6s ease-out 0.3s both' }}
      >
        <ScoreGauge score={winningScore} maxScore={maxPossible} />
      </div>

      <div
        className="text-center shrink-0"
        style={{ animation: 'scorePopIn 0.6s ease-out 0.8s both' }}
      >
        <div className="flex items-center justify-center gap-3">
          <span
            className="text-5xl"
            style={{ animation: 'scorePopIn 0.5s ease-out 1.0s both' }}
          >
            {tie ? '\u{1F91D}' : '\u{1F3C6}'}
          </span>
          <div>
            {tie ? (
              <p className="text-2xl font-bold">It&apos;s a tie!</p>
            ) : (
              <p className="text-2xl font-bold">
                {team1Wins ? 'Team 1' : 'Team 2'} wins!
              </p>
            )}
          </div>
        </div>
      </div>

      <div
        className="flex gap-12 text-center justify-center shrink-0"
        style={{ animation: 'fadeSlideUp 0.5s ease-out 1.0s both' }}
      >
        <div className={team1Wins && !tie ? '' : 'opacity-60'}>
          <p className="text-text-secondary text-xs uppercase tracking-wider">Team 1</p>
          <p
            className="text-4xl font-bold"
            style={
              team1Wins && !tie
                ? {
                    textShadow: '0 0 20px rgba(0, 188, 212, 0.5), 0 0 40px rgba(0, 188, 212, 0.2)',
                  }
                : undefined
            }
          >
            {game.team_1_score}
          </p>
        </div>
        <div className={!team1Wins && !tie ? '' : 'opacity-60'}>
          <p className="text-text-secondary text-xs uppercase tracking-wider">Team 2</p>
          <p
            className="text-4xl font-bold"
            style={
              !team1Wins && !tie
                ? {
                    textShadow: '0 0 20px rgba(0, 188, 212, 0.5), 0 0 40px rgba(0, 188, 212, 0.2)',
                  }
                : undefined
            }
          >
            {game.team_2_score}
          </p>
        </div>
      </div>

      <div
        className="flex flex-col gap-3 w-full max-w-xs mt-2 mx-auto shrink-0"
        style={{ animation: 'fadeSlideUp 0.5s ease-out 1.2s both' }}
      >
        <button
          onClick={handlePlayAgain}
          className="w-full py-3 rounded-3xl bg-accent text-bg-primary font-black text-3xl uppercase tracking-wide transition-all"
        >
          Play Again
        </button>
        <button
          onClick={handleBackToLobby}
          className="w-full py-3 rounded-3xl bg-transparent text-accent font-black text-2xl uppercase tracking-wide transition-all"
          style={{ border: '1px solid rgba(255,255,255,0.15)' }}
        >
          Back to Lobby
        </button>
      </div>
    </div>
  )
}
