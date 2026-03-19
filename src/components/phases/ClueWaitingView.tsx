import { useGameStore } from '../../store/gameStore'

export default function ClueWaitingView() {
  const currentRound = useGameStore((s) => s.currentRound)
  const players = useGameStore((s) => s.players)

  const clueGiver = players.find((p) => p.id === currentRound?.clue_giver_id)

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-6">
      <div className="text-6xl animate-pulse">🤔</div>
      <p className="text-text-secondary text-lg text-center">
        <span className="text-text-primary font-bold">{clueGiver?.display_name}</span>
        {' '}is thinking of a clue...
      </p>
      <div className="flex gap-2">
        <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}
