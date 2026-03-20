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
    <div className="flex flex-col items-center min-h-[100svh] overflow-y-auto px-6 py-8 gap-4">
      <p className="text-text-secondary text-sm uppercase tracking-wider">
        You're the clue giver
      </p>

      <p className="text-text-secondary text-xs">
        Give a clue that maps to the target zone
      </p>

      {/* Dial showing the target */}
      <Dial
        angle={90}
        targetAngle={currentRound.target_angle}
        onAngleChange={() => {}}
        draggable={false}
        revealed={true}
        spectrumLeft={currentRound.spectrum_left}
        spectrumRight={currentRound.spectrum_right}
      />

      <input
        type="text"
        placeholder="Type your clue..."
        value={clue}
        onChange={(e) => setClue(e.target.value)}
        maxLength={50}
        className="w-full max-w-xs px-4 py-3 rounded-2xl bg-bg-elevated text-text-primary text-center text-xl font-bold placeholder:text-text-secondary/50 placeholder:font-normal placeholder:text-lg outline-none focus:ring-2 focus:ring-accent"
        autoFocus
      />

      <button
        onClick={handleSubmit}
        disabled={!clue.trim() || submitting}
        className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider disabled:opacity-30 transition-all"
      >
        {submitting ? '...' : 'Submit Clue'}
      </button>
    </div>
  )
}
