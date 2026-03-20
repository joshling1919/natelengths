import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import Dial from '../dial/Dial'

export default function OpposingGuessPhase() {
  const currentRound = useGameStore((s) => s.currentRound)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const isOpposing = useGameStore((s) => s.isOpposingTeamMember())
  const [submitted, setSubmitted] = useState(false)

  if (!currentRound) return null

  const handleGuess = async (direction: 'left' | 'right') => {
    if (!currentRound || !sessionToken) return
    setSubmitted(true)
    await supabase.rpc('submit_opposing_guess', {
      p_round_id: currentRound.id,
      p_direction: direction,
      p_session_token: sessionToken,
    })
  }

  return (
    <div className="flex flex-col items-center min-h-[100dvh] px-6 py-8 gap-4">
      <div className="text-center">
        <p className="text-text-secondary text-sm uppercase tracking-wider">
          Clue: <span className="text-text-primary font-bold text-4xl block mt-1">{currentRound.clue}</span>
        </p>
      </div>

      {/* Dial with locked-in needle, not draggable */}
      <Dial
        angle={currentRound.guess_angle ?? 90}
        targetAngle={currentRound.target_angle}
        onAngleChange={() => {}}
        draggable={false}
        revealed={false}
        spectrumLeft={currentRound.spectrum_left}
        spectrumRight={currentRound.spectrum_right}
      />

      {isOpposing && !submitted && (
        <div className="flex flex-col items-center gap-3 w-full max-w-xs">
          <p className="text-text-secondary text-sm text-center">
            Is the target to the LEFT or RIGHT of their guess?
          </p>
          <div className="flex gap-3 w-full">
            <button
              onClick={() => handleGuess('left')}
              className="flex-1 py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider hover:brightness-125 transition-all"
            >
              &larr; Left
            </button>
            <button
              onClick={() => handleGuess('right')}
              className="flex-1 py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider hover:brightness-125 transition-all"
            >
              Right &rarr;
            </button>
          </div>
        </div>
      )}

      {isOpposing && submitted && (
        <p className="text-text-secondary text-sm">Waiting for reveal...</p>
      )}

      {!isOpposing && (
        <p className="text-text-secondary text-sm text-center">
          The other team is guessing left or right...
        </p>
      )}
    </div>
  )
}
