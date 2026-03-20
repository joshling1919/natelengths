import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import type { TeamNumber } from '../../lib/types'

export default function Lobby() {
  const { game, players, playerId, sessionToken, roomCode } = useGameStore()
  const myPlayer = useGameStore((s) => s.getMyPlayer())

  const team1Players = players.filter((p) => p.team === 1)
  const team2Players = players.filter((p) => p.team === 2)
  const unassigned = players.filter((p) => p.team === null)

  const handleJoinTeam = async (team: TeamNumber) => {
    if (!playerId || !sessionToken) return
    await supabase.rpc('set_team', {
      p_player_id: playerId,
      p_team: team,
      p_session_token: sessionToken,
    })
  }

  const handleStart = async () => {
    if (!game?.id || !sessionToken) return
    await supabase.rpc('start_game', {
      p_game_id: game.id,
      p_session_token: sessionToken,
    })
  }

  const canStart =
    myPlayer?.is_host &&
    team1Players.length >= 1 &&
    team2Players.length >= 1

  return (
    <div className="h-[var(--viewport-h)] max-h-[var(--viewport-h)] overflow-hidden flex flex-col items-center px-6 py-5 gap-4">
      <div className="text-center">
        <p className="text-text-secondary text-sm uppercase tracking-wider mb-1">Room Code</p>
        <p className="text-5xl font-bold tracking-[0.3em]">{roomCode}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-sm flex-1 min-h-0">
        {/* Team 1 */}
        <div className="flex flex-col gap-2">
          <h3 className="text-center font-bold text-accent uppercase text-sm tracking-wider">Team 1</h3>
          <div className="flex flex-col gap-2 min-h-[120px] bg-bg-surface rounded-2xl p-3">
            {team1Players.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <span className="text-xl">{p.emoji}</span>
                <span className="text-sm truncate">{p.display_name}</span>
                {p.is_host && <span className="text-xs text-accent">HOST</span>}
              </div>
            ))}
            {myPlayer?.team !== 1 && (
              <button
                onClick={() => handleJoinTeam(1)}
                className="mt-auto text-sm text-accent py-2 rounded-xl border border-accent/30 hover:bg-accent/10 transition-all"
              >
                Join
              </button>
            )}
          </div>
        </div>

        {/* Team 2 */}
        <div className="flex flex-col gap-2">
          <h3 className="text-center font-bold text-accent uppercase text-sm tracking-wider">Team 2</h3>
          <div className="flex flex-col gap-2 min-h-[120px] bg-bg-surface rounded-2xl p-3">
            {team2Players.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <span className="text-xl">{p.emoji}</span>
                <span className="text-sm truncate">{p.display_name}</span>
                {p.is_host && <span className="text-xs text-accent">HOST</span>}
              </div>
            ))}
            {myPlayer?.team !== 2 && (
              <button
                onClick={() => handleJoinTeam(2)}
                className="mt-auto text-sm text-accent py-2 rounded-xl border border-accent/30 hover:bg-accent/10 transition-all"
              >
                Join
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unassigned players */}
      {unassigned.length > 0 && (
        <div className="w-full max-w-sm shrink-0">
          <p className="text-text-secondary text-xs uppercase tracking-wider mb-2 text-center">Waiting to pick a team</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {unassigned.map((p) => (
              <span key={p.id} className="text-xl" title={p.display_name}>{p.emoji}</span>
            ))}
          </div>
        </div>
      )}

      {/* Start button (host only) */}
      {myPlayer?.is_host && (
        <button
          onClick={handleStart}
          disabled={!canStart}
          className="w-full max-w-xs py-3 rounded-3xl bg-accent text-bg-primary font-black text-2xl uppercase tracking-wide disabled:opacity-30 transition-all shrink-0"
        >
          Start Game
        </button>
      )}

      {!myPlayer?.is_host && (
        <p className="text-text-secondary text-sm">Waiting for host to start...</p>
      )}
    </div>
  )
}
