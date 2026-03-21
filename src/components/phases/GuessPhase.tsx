import { useEffect, useRef } from 'react'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import { useDialChannel } from '../../hooks/useDialChannel'
import Dial from '../dial/Dial'

export default function GuessPhase() {
  const currentRound = useGameStore((s) => s.currentRound)
  const roomCode = useGameStore((s) => s.roomCode)
  const playerId = useGameStore((s) => s.playerId)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const readyPlayerIds = useGameStore((s) => s.readyPlayerIds)
  const players = useGameStore((s) => s.players)
  const isActive = useGameStore((s) => s.isActiveTeamMember())
  const isClueGiver = useGameStore((s) => s.isMyTurnToClue())
  const addReadyPlayerId = useGameStore((s) => s.addReadyPlayerId)
  const lockedRef = useRef(false)

  const { handleAngleChange, needleAngle } = useDialChannel(roomCode ?? undefined)

  const activeTeamPlayers = currentRound
    ? players.filter(
        (p) => p.team === currentRound.active_team && p.id !== currentRound.clue_giver_id
      )
    : []
  const readyCount = activeTeamPlayers.filter((p) => readyPlayerIds.includes(p.id)).length
  const totalGuessers = activeTeamPlayers.length
  const allReady = readyCount === totalGuessers && totalGuessers > 0

  // Auto-lock when all guessers are ready (exactly once)
  useEffect(() => {
    if (!allReady || !isActive || isClueGiver || lockedRef.current) return
    if (!currentRound || !sessionToken) return

    lockedRef.current = true
    supabase.rpc('lock_guess', {
      p_round_id: currentRound.id,
      p_angle: needleAngle,
      p_session_token: sessionToken,
    }).then(({ error }) => {
      if (error) {
        console.error('lock_guess failed:', error.message)
        lockedRef.current = false // Allow retry
      }
    })
  }, [allReady, isActive, isClueGiver, currentRound, sessionToken, needleAngle])

  // Reset lock flag when round changes
  useEffect(() => {
    lockedRef.current = false
  }, [currentRound?.id])

  if (!currentRound) return null

  const canDrag = isActive && !isClueGiver
  const isReady = playerId ? readyPlayerIds.includes(playerId) : false

  const handleReady = async () => {
    if (!currentRound || !playerId) return
    // Optimistic update so allReady triggers immediately
    addReadyPlayerId(playerId)
    await supabase.from('ready_players').upsert({
      round_id: currentRound.id,
      player_id: playerId,
    })
  }

  return (
    <div className="h-full w-full flex flex-col px-5 pt-2 pb-2">
      <div className="text-center shrink-0">
        <p className="text-text-secondary text-xs uppercase tracking-wider">
          {players.find((p) => p.id === currentRound.clue_giver_id)?.display_name}'s clue
        </p>
        <p className="text-[56px] font-black uppercase leading-none mt-1">{currentRound.clue}</p>
      </div>

      <div className="flex-1 min-h-0 flex items-center">
        <Dial
          className="w-full max-w-[390px] mx-auto"
          angle={needleAngle}
          targetAngle={currentRound.target_angle}
          onAngleChange={handleAngleChange}
          draggable={canDrag}
          revealed={false}
          spectrumLeft={currentRound.spectrum_left}
          spectrumRight={currentRound.spectrum_right}
        />
      </div>

      {canDrag && (
        <div className="shrink-0 flex flex-col items-center gap-2 w-full max-w-xs mx-auto">
          <p className="text-text-secondary text-sm text-center">
            {isReady
              ? "You're ready! Waiting for consensus..."
              : 'Drag the needle, then lock in'}
          </p>

          <div className="flex items-center gap-3 w-full">
            <span className="min-w-14 text-center px-3 py-2 rounded-full border border-white/30 text-white/90 text-lg font-bold">
              {readyCount}/{totalGuessers}
            </span>
            <button
              onClick={handleReady}
              disabled={isReady}
              className={`flex-1 py-3 rounded-3xl font-black text-2xl uppercase tracking-wide transition-all ${
                isReady
                  ? 'bg-bg-elevated text-text-secondary'
                  : 'bg-accent text-bg-primary'
              }`}
            >
              {isReady ? 'Ready' : "I'm Ready"}
            </button>
          </div>
        </div>
      )}

      {!isActive && (
        <p className="text-text-secondary text-sm text-center shrink-0">
          Watching the other team guess...
        </p>
      )}

      {isClueGiver && (
        <p className="text-text-secondary text-sm text-center shrink-0">
          Your team is guessing...
        </p>
      )}
    </div>
  )
}
