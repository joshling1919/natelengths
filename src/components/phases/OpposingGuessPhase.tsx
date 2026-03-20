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
    <div className="h-full w-full flex flex-col px-5 pt-2 pb-2">
      <div className="text-center shrink-0">
        <p className="text-text-secondary text-sm uppercase tracking-wider">
          Clue:
        </p>
        <span className="text-text-primary font-black text-5xl uppercase leading-none block mt-1">{currentRound.clue}</span>
      </div>

      <div className="flex-1 min-h-0 flex items-center">
        <Dial
          className="w-full max-w-[390px] mx-auto"
          angle={currentRound.guess_angle ?? 90}
          targetAngle={currentRound.target_angle}
          onAngleChange={() => {}}
          draggable={false}
          revealed={false}
          spectrumLeft={currentRound.spectrum_left}
          spectrumRight={currentRound.spectrum_right}
        />
      </div>

      {isOpposing && !submitted && (
        <div className="shrink-0 flex flex-col items-center gap-3 w-full max-w-xs mx-auto">
          <p className="text-text-secondary text-sm text-center">
            Is the target to the LEFT or RIGHT of their guess?
          </p>
          <div className="flex gap-3 w-full">
            <button
              onClick={() => handleGuess('left')}
              className="flex-1 py-3 rounded-3xl bg-bg-elevated text-text-primary font-bold text-3xl uppercase tracking-wider border border-white/10 hover:brightness-125 transition-all"
            >
              &larr; Left
            </button>
            <button
              onClick={() => handleGuess('right')}
              className="flex-1 py-3 rounded-3xl bg-bg-elevated text-text-primary font-bold text-3xl uppercase tracking-wider border border-white/10 hover:brightness-125 transition-all"
            >
              Right &rarr;
            </button>
          </div>
        </div>
      )}

      {isOpposing && submitted && (
        <p className="text-text-secondary text-sm shrink-0 text-center">Waiting for reveal...</p>
      )}

      {!isOpposing && (
        <p className="text-text-secondary text-sm text-center shrink-0">
          The other team is guessing left or right...
        </p>
      )}
    </div>
  )
}
