import { useState } from 'react'
import Dial from './Dial'
import { calculateScore } from '../../lib/scoring'

/**
 * Standalone demo page for testing the dial component.
 * Accessible at /dial-demo route.
 */
export default function DialDemo() {
  const [angle, setAngle] = useState(90)
  const [targetAngle] = useState(() => Math.floor(Math.random() * 140) + 20)
  const [revealed, setRevealed] = useState(false)
  const [score, setScore] = useState<number | null>(null)

  const handleReveal = () => {
    setRevealed(true)
    setScore(calculateScore(targetAngle, angle))
  }

  const handleReset = () => {
    setRevealed(false)
    setScore(null)
    setAngle(90)
    // Target angle stays the same for now - would change per round in real game
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-6 bg-bg-primary">
      <h1 className="text-2xl font-bold uppercase tracking-wider">Dial Demo</h1>

      <Dial
        angle={angle}
        targetAngle={targetAngle}
        onAngleChange={setAngle}
        draggable={!revealed}
        revealed={revealed}
        spectrumLeft="Wizard"
        spectrumRight="Not a wizard"
      />

      <div className="text-text-secondary text-sm">
        Needle: {angle.toFixed(1)}&deg; | Target: {revealed ? `${targetAngle}&deg;` : '???'}
      </div>

      {score !== null && (
        <div className="text-4xl font-bold">
          {score === 4 && '🎯 '}
          {score} {score === 1 ? 'point' : 'points'}
          {score === 0 && ' 💀'}
        </div>
      )}

      <div className="flex gap-3">
        {!revealed && (
          <button
            onClick={handleReveal}
            className="px-8 py-3 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider"
          >
            Reveal
          </button>
        )}
        {revealed && (
          <button
            onClick={handleReset}
            className="px-8 py-3 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  )
}
