import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'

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
    <div className="h-full w-full flex flex-col items-center justify-center px-6 pt-3 pb-4 gap-6">
      <p className="text-text-secondary text-sm uppercase tracking-wider text-center shrink-0">
        You&apos;re the clue giver
      </p>

      {/* Spectrum bar showing target position without the full dial */}
      <div className="w-full max-w-xs shrink-0">
        <div className="relative h-3 rounded-full bg-bg-elevated overflow-hidden">
          <div
            className="absolute top-0 left-0 h-full rounded-full"
            style={{
              background: 'linear-gradient(to right, #E63946, #F4A623, #FFD700, #F4A623, #E63946)',
              width: '100%',
              opacity: 0.4,
            }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-accent border-2 border-white shadow-lg"
            style={{ left: `${(currentRound.target_angle / 180) * 100}%`, transform: 'translate(-50%, -50%)' }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-text-secondary text-[11px] leading-snug">{currentRound.spectrum_left}</span>
          <span className="text-text-secondary text-[11px] leading-snug text-right">{currentRound.spectrum_right}</span>
        </div>
      </div>

      <p className="text-text-secondary text-sm text-center shrink-0">
        Give a clue that points your team to the target
      </p>

      <input
        type="text"
        placeholder="Type your clue..."
        value={clue}
        onChange={(e) => setClue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        maxLength={50}
        className="w-full max-w-xs mx-auto shrink-0 px-4 py-4 rounded-2xl bg-bg-elevated text-text-primary text-center text-2xl font-bold placeholder:text-text-secondary/50 placeholder:font-normal placeholder:text-lg outline-none focus:ring-2 focus:ring-accent"
        autoFocus
      />

      <button
        onClick={handleSubmit}
        disabled={!clue.trim() || submitting}
        className="w-full max-w-xs mx-auto shrink-0 py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider disabled:opacity-30 active:scale-95 transition-all"
      >
        {submitting ? '...' : 'Submit Clue'}
      </button>
    </div>
  )
}
