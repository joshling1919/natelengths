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
  // Max possible score: 4 points per round * total_rounds
  const maxPossible = game.total_rounds * 4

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
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-4">
      {/* Header */}
      <p
        className="text-text-secondary text-sm uppercase tracking-wider"
        style={{ animation: 'fadeSlideUp 0.5s ease-out both' }}
      >
        Final Score
      </p>

      {/* Total points */}
      <p
        className="text-3xl font-bold"
        style={{ animation: 'fadeSlideUp 0.5s ease-out 0.15s both' }}
      >
        {winningScore} points
      </p>

      {/* Score Gauge */}
      <div
        className="w-full"
        style={{ animation: 'fadeSlideUp 0.6s ease-out 0.3s both' }}
      >
        <ScoreGauge score={winningScore} maxScore={maxPossible} />
      </div>

      {/* Winner declaration + trophy */}
      <div
        className="text-center"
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

      {/* Team scores side by side */}
      <div
        className="flex gap-12 text-center"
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

      {/* Action buttons */}
      <div
        className="flex flex-col gap-3 w-full max-w-xs mt-2"
        style={{ animation: 'fadeSlideUp 0.5s ease-out 1.2s both' }}
      >
        <button
          onClick={handlePlayAgain}
          className="w-full py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider transition-all"
        >
          Play Again
        </button>
        <button
          onClick={handleBackToLobby}
          className="w-full py-3 rounded-3xl bg-transparent text-text-secondary font-bold text-sm uppercase tracking-wider transition-all"
          style={{ border: '1px solid rgba(255,255,255,0.15)' }}
        >
          Back to Lobby
        </button>
      </div>
    </div>
  )
}
