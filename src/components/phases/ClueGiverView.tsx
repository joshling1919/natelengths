import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import Dial from '../dial/Dial'

export default function ClueGiverView() {
  const currentRound = useGameStore((s) => s.currentRound)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const [clue, setClue] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!currentRound) return null

  const handleSubmit = async () => {
    if (!clue.trim() || !currentRound || !sessionToken) return
    setSubmitting(true)
    await supabase.rpc('submit_clue', {
      p_round_id: currentRound.id,
      p_clue: clue.trim(),
      p_session_token: sessionToken,
    })
    setSubmitting(false)
  }

  return (
    <div className="h-full w-full flex flex-col px-5 pt-2 pb-3 gap-2">
      <p className="text-text-secondary text-sm uppercase tracking-wider text-center shrink-0">
        You're the clue giver
      </p>

      <p className="text-text-secondary text-xs text-center shrink-0">
        Give a clue that maps to the target zone
      </p>

      <div className="flex-1 min-h-0 flex items-center">
        <Dial
          className="w-full max-w-[390px] mx-auto"
          angle={90}
          targetAngle={currentRound.target_angle}
          onAngleChange={() => {}}
          draggable={false}
          revealed={true}
          spectrumLeft={currentRound.spectrum_left}
          spectrumRight={currentRound.spectrum_right}
        />
      </div>

      <input
        type="text"
        placeholder="Type your clue..."
        value={clue}
        onChange={(e) => setClue(e.target.value)}
        maxLength={50}
        className="w-full max-w-xs mx-auto shrink-0 px-4 py-3 rounded-2xl bg-bg-elevated text-text-primary text-center text-xl font-bold placeholder:text-text-secondary/50 placeholder:font-normal placeholder:text-lg outline-none focus:ring-2 focus:ring-accent"
        autoFocus
      />

      <button
        onClick={handleSubmit}
        disabled={!clue.trim() || submitting}
        className="w-full max-w-xs mx-auto shrink-0 py-3 rounded-3xl bg-accent text-bg-primary font-black text-3xl uppercase tracking-wide disabled:opacity-30 transition-all"
      >
        {submitting ? '...' : 'Submit Clue'}
      </button>
    </div>
  )
}
