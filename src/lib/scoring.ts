import { SCORING_BANDS } from './constants'

/**
 * Calculate score based on distance between guess and target.
 * Both angles are in degrees (0-180).
 * Returns points: 4, 3, 2, 1, or 0.
 */
export function calculateScore(targetAngle: number, guessAngle: number): number {
  const distance = Math.abs(targetAngle - guessAngle) / 180

  for (const band of SCORING_BANDS) {
    if (distance <= band.threshold) {
      return band.points
    }
  }

  return 0
}

/**
 * Check if the opposing team's left/right guess is correct.
 * "left" means they think the target is to the left (lower angle) of the guess.
 * "right" means they think the target is to the right (higher angle).
 */
export function isOpposingGuessCorrect(
  targetAngle: number,
  guessAngle: number,
  direction: 'left' | 'right'
): boolean {
  if (targetAngle === guessAngle) return false
  const targetIsLeft = targetAngle < guessAngle
  return direction === 'left' ? targetIsLeft : !targetIsLeft
}
