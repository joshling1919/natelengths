import { SCORING_BANDS } from './constants'

/**
 * Calculate score based on distance between guess and target.
 * Both angles are in degrees (0-180).
 * Returns points: 4, 3, 2, or 0.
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
 * Returns false when the active team scored a bullseye (4 points).
 */
export function isOpposingGuessCorrect(
  targetAngle: number,
  guessAngle: number,
  direction: 'left' | 'right'
): boolean {
  if (targetAngle === guessAngle) return false
  if (calculateScore(targetAngle, guessAngle) === 4) return false
  const targetIsLeft = targetAngle < guessAngle
  return direction === 'left' ? targetIsLeft : !targetIsLeft
}

/**
 * Determine if the game should end.
 * The game ends when either team has 10+ points AND is strictly ahead.
 * Ties at 10+ go to overtime. The currentRound/totalRounds params are ignored
 * (game is score-based, not round-based).
 */
export function shouldGameEnd(
  team1Score: number,
  team2Score: number
): boolean {
  const maxScore = Math.max(team1Score, team2Score)
  if (maxScore < 10) return false
  return team1Score !== team2Score
}

/**
 * Determine if the active team gets a catch-up (bonus) turn.
 * Returns true when the active team scored a bullseye (4) AND is still behind.
 */
export function shouldCatchUp(
  activeTeamRoundScore: number,
  activeTeamTotal: number,
  opposingTeamTotal: number
): boolean {
  if (activeTeamRoundScore !== 4) return false
  return activeTeamTotal < opposingTeamTotal
}

/**
 * Get starting scores with handicap for the team that goes second.
 * The team that does NOT go first gets 1 point.
 */
export function getStartingScores(startingTeam: 1 | 2): { team1: number; team2: number } {
  return {
    team1: startingTeam === 1 ? 0 : 1,
    team2: startingTeam === 1 ? 1 : 0,
  }
}
