import { useGameStore } from '../../store/gameStore'
import { useNavigate } from 'react-router-dom'

export default function FinalScore() {
  const game = useGameStore((s) => s.game)
  const clearSession = useGameStore((s) => s.clearSession)
  const navigate = useNavigate()

  if (!game) return null

  const team1Wins = game.team_1_score > game.team_2_score
  const tie = game.team_1_score === game.team_2_score

  const handleBackToLobby = () => {
    clearSession()
    navigate('/')
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-6">
      <p className="text-text-secondary text-sm uppercase tracking-wider">Final Score</p>

      <div className="text-center">
        {tie ? (
          <p className="text-4xl font-bold">It's a tie!</p>
        ) : (
          <p className="text-4xl font-bold">
            {team1Wins ? 'Team 1' : 'Team 2'} wins!
          </p>
        )}
      </div>

      <div className="flex gap-12 text-center">
        <div className={team1Wins && !tie ? 'scale-125' : 'opacity-70'}>
          <p className="text-text-secondary text-sm uppercase">Team 1</p>
          <p className="text-5xl font-bold">{game.team_1_score}</p>
        </div>
        <div className={!team1Wins && !tie ? 'scale-125' : 'opacity-70'}>
          <p className="text-text-secondary text-sm uppercase">Team 2</p>
          <p className="text-5xl font-bold">{game.team_2_score}</p>
        </div>
      </div>

      <div className="text-6xl mt-4">
        {tie ? '🤝' : '🏆'}
      </div>

      <button
        onClick={handleBackToLobby}
        className="w-full max-w-xs py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider transition-all mt-4"
      >
        Back to Lobby
      </button>
    </div>
  )
}
