import { describe, expect, it } from 'vitest'
import { SCORING_BANDS } from './constants'
import * as scoring from './scoring'

type OfficialBandPoints = 4 | 3 | 2
type TeamId = 1 | 2

type GameRuleHelpers = {
  shouldGameEnd: (
    team1Score: number,
    team2Score: number,
    currentRound?: number,
    totalRounds?: number
  ) => boolean
  shouldCatchUp: (
    activeTeamRoundScore: number,
    activeTeamTotal: number,
    opposingTeamTotal: number
  ) => boolean
  getStartingScores: (startingTeam: TeamId) => { team1: number; team2: number }
}

function getBandThreshold(points: OfficialBandPoints): number {
  const band = SCORING_BANDS.find((candidate) => candidate.points === points)
  if (!band) {
    throw new Error(`Missing ${points}-point scoring band in SCORING_BANDS`)
  }

  return band.threshold
}

function angleAtOffset(targetAngle: number, normalizedDistance: number, side: 'left' | 'right'): number {
  const direction = side === 'right' ? 1 : -1
  return targetAngle + direction * normalizedDistance * 180
}

function scoreAtOffset(targetAngle: number, normalizedDistance: number, side: 'left' | 'right'): number {
  return scoring.calculateScore(targetAngle, angleAtOffset(targetAngle, normalizedDistance, side))
}

function requireHelper<K extends keyof GameRuleHelpers>(name: K): GameRuleHelpers[K] {
  const fn = (scoring as Partial<GameRuleHelpers>)[name]
  if (typeof fn !== 'function') {
    throw new Error(`Expected ./scoring to export ${String(name)}(...)`)
  }

  return fn as GameRuleHelpers[K]
}

describe('Wavelength constants: official scoring geometry', () => {
  it('uses exactly three scoring bands (4/3/2) for five total wedges', () => {
    expect(SCORING_BANDS).toHaveLength(3)
    expect(SCORING_BANDS.map((band) => band.points)).toEqual([4, 3, 2])
    expect(SCORING_BANDS.some((band) => band.points === 1)).toBe(false)
    expect(SCORING_BANDS.length * 2 - 1).toBe(5)
  })

  it('uses ascending thresholds with meaningful wedge widths', () => {
    const bullseye = getBandThreshold(4)
    const close = getBandThreshold(3)
    const good = getBandThreshold(2)

    expect(bullseye).toBeGreaterThan(0)
    expect(close).toBeGreaterThan(bullseye)
    expect(good).toBeGreaterThan(close)

    const bullseyeWidthDeg = bullseye * 360
    const closeWidthDeg = (close - bullseye) * 180
    const goodWidthDeg = (good - close) * 180

    expect(bullseyeWidthDeg).toBeGreaterThanOrEqual(4)
    expect(bullseyeWidthDeg).toBeLessThanOrEqual(20)
    expect(closeWidthDeg).toBeGreaterThanOrEqual(4)
    expect(closeWidthDeg).toBeLessThanOrEqual(20)
    expect(goodWidthDeg).toBeGreaterThanOrEqual(4)
    expect(goodWidthDeg).toBeLessThanOrEqual(20)
  })

  it('covers roughly 25-30% of the dial with scoring wedges', () => {
    const good = getBandThreshold(2)
    const coverage = good * 2

    expect(coverage).toBeGreaterThanOrEqual(0.25)
    expect(coverage).toBeLessThanOrEqual(0.30)
  })
})

describe('calculateScore: official 4/3/2 scoring zones', () => {
  it('Bullseye (4): scores 4 inside the smallest center wedge', () => {
    const bullseye = getBandThreshold(4)
    const target = 90

    expect(scoring.calculateScore(target, target)).toBe(4)
    expect(scoreAtOffset(target, bullseye * 0.5, 'left')).toBe(4)
    expect(scoreAtOffset(target, bullseye * 0.5, 'right')).toBe(4)
  })

  it('Close (3): scores 3 in the next wedge on either side', () => {
    const bullseye = getBandThreshold(4)
    const close = getBandThreshold(3)
    const target = 90
    const closeMiddle = (bullseye + close) / 2

    expect(scoreAtOffset(target, closeMiddle, 'left')).toBe(3)
    expect(scoreAtOffset(target, closeMiddle, 'right')).toBe(3)
  })

  it('Good (2): scores 2 in the outermost scoring wedge', () => {
    const close = getBandThreshold(3)
    const good = getBandThreshold(2)
    const target = 90
    const goodMiddle = (close + good) / 2

    expect(scoreAtOffset(target, goodMiddle, 'left')).toBe(2)
    expect(scoreAtOffset(target, goodMiddle, 'right')).toBe(2)
  })

  it('Miss (0): scores 0 outside all wedges (no 1-point zone)', () => {
    const good = getBandThreshold(2)
    const target = 90
    const outside = good + 0.002

    expect(scoreAtOffset(target, outside, 'left')).toBe(0)
    expect(scoreAtOffset(target, outside, 'right')).toBe(0)
  })

  it('never returns a 1-point score anywhere on the dial', () => {
    const observedScores = new Set<number>()

    for (let guess = 0; guess <= 180; guess++) {
      observedScores.add(scoring.calculateScore(90, guess))
    }

    expect(observedScores.has(1)).toBe(false)
    expect([...observedScores].sort((a, b) => a - b)).toEqual([0, 2, 3, 4])
  })

  it('edge between wedges gives the higher score', () => {
    const bullseye = getBandThreshold(4)
    const close = getBandThreshold(3)
    const good = getBandThreshold(2)
    const target = 90

    expect(scoreAtOffset(target, bullseye, 'right')).toBe(4)
    expect(scoreAtOffset(target, close, 'right')).toBe(3)
    expect(scoreAtOffset(target, good, 'right')).toBe(2)
  })

  it('works across target positions, including near dial edges', () => {
    const bullseye = getBandThreshold(4)
    const close = getBandThreshold(3)
    const good = getBandThreshold(2)
    const goodMiddle = (close + good) / 2
    const outside = good + 0.002

    expect(scoreAtOffset(15, bullseye * 0.5, 'right')).toBe(4)
    expect(scoreAtOffset(165, bullseye * 0.5, 'left')).toBe(4)
    expect(scoreAtOffset(15, goodMiddle, 'right')).toBe(2)
    expect(scoreAtOffset(165, goodMiddle, 'left')).toBe(2)
    expect(scoreAtOffset(15, outside, 'right')).toBe(0)
    expect(scoreAtOffset(165, outside, 'left')).toBe(0)
  })

  it('total scoring area from calculateScore is roughly 25-30% of the dial', () => {
    const target = 90
    let scoringPositions = 0

    for (let guess = 0; guess <= 180; guess++) {
      if (scoring.calculateScore(target, guess) > 0) {
        scoringPositions++
      }
    }

    const coverage = scoringPositions / 181

    expect(coverage).toBeGreaterThanOrEqual(0.245)
    expect(coverage).toBeLessThanOrEqual(0.31)
  })
})

describe('isOpposingGuessCorrect: left/right plus bullseye lockout', () => {
  it('returns true for a correct left guess when target is left of needle', () => {
    expect(scoring.isOpposingGuessCorrect(60, 90, 'left')).toBe(true)
  })

  it('returns true for a correct right guess when target is right of needle', () => {
    expect(scoring.isOpposingGuessCorrect(120, 90, 'right')).toBe(true)
  })

  it('returns false for the wrong direction', () => {
    expect(scoring.isOpposingGuessCorrect(120, 90, 'left')).toBe(false)
    expect(scoring.isOpposingGuessCorrect(60, 90, 'right')).toBe(false)
  })

  it('returns false for exact match (no left/right possible)', () => {
    expect(scoring.isOpposingGuessCorrect(90, 90, 'left')).toBe(false)
    expect(scoring.isOpposingGuessCorrect(90, 90, 'right')).toBe(false)
  })

  it('returns false when active team is in bullseye, even if left/right is directionally correct', () => {
    const bullseye = getBandThreshold(4)
    const target = 90
    const offset = bullseye * 0.5

    expect(offset).toBeGreaterThan(0)

    const guessOnRightBullseye = angleAtOffset(target, offset, 'right')
    const guessOnLeftBullseye = angleAtOffset(target, offset, 'left')

    expect(scoring.calculateScore(target, guessOnRightBullseye)).toBe(4)
    expect(scoring.calculateScore(target, guessOnLeftBullseye)).toBe(4)
    expect(scoring.isOpposingGuessCorrect(target, guessOnRightBullseye, 'left')).toBe(false)
    expect(scoring.isOpposingGuessCorrect(target, guessOnLeftBullseye, 'right')).toBe(false)
  })
})

describe('shouldGameEnd: first to 10+ with overtime ties', () => {
  it('ends when one team reaches 10 or more and is ahead', () => {
    const shouldGameEnd = requireHelper('shouldGameEnd')

    expect(shouldGameEnd(10, 9)).toBe(true)
    expect(shouldGameEnd(9, 10)).toBe(true)
    expect(shouldGameEnd(14, 12)).toBe(true)
  })

  it('does not end below 10 even if a fixed round count is exhausted', () => {
    const shouldGameEnd = requireHelper('shouldGameEnd')

    expect(shouldGameEnd(9, 8, 10, 10)).toBe(false)
    expect(shouldGameEnd(8, 9, 50, 10)).toBe(false)
  })

  it('does not end on ties at 10+ (overtime continues)', () => {
    const shouldGameEnd = requireHelper('shouldGameEnd')

    expect(shouldGameEnd(10, 10)).toBe(false)
    expect(shouldGameEnd(12, 12)).toBe(false)
  })
})

describe('shouldCatchUp: bonus turn when trailing team hits bullseye', () => {
  it('returns true if active team scores 4 and is still behind', () => {
    const shouldCatchUp = requireHelper('shouldCatchUp')

    expect(shouldCatchUp(4, 7, 8)).toBe(true)
    expect(shouldCatchUp(4, 9, 10)).toBe(true)
  })

  it('returns false if active team scores 4 but is tied or ahead', () => {
    const shouldCatchUp = requireHelper('shouldCatchUp')

    expect(shouldCatchUp(4, 8, 8)).toBe(false)
    expect(shouldCatchUp(4, 9, 8)).toBe(false)
  })

  it('returns false whenever active team scores less than 4', () => {
    const shouldCatchUp = requireHelper('shouldCatchUp')

    expect(shouldCatchUp(3, 7, 8)).toBe(false)
    expect(shouldCatchUp(2, 2, 8)).toBe(false)
    expect(shouldCatchUp(0, 9, 10)).toBe(false)
  })
})

describe('getStartingScores: second team starts with one-point handicap', () => {
  it('when team 1 goes first, team 2 starts at 1', () => {
    const getStartingScores = requireHelper('getStartingScores')

    expect(getStartingScores(1)).toEqual({ team1: 0, team2: 1 })
  })

  it('when team 2 goes first, team 1 starts at 1', () => {
    const getStartingScores = requireHelper('getStartingScores')

    expect(getStartingScores(2)).toEqual({ team1: 1, team2: 0 })
  })

  it('always applies exactly one handicap point total', () => {
    const getStartingScores = requireHelper('getStartingScores')

    const startWithTeam1 = getStartingScores(1)
    const startWithTeam2 = getStartingScores(2)

    expect(startWithTeam1.team1 + startWithTeam1.team2).toBe(1)
    expect(startWithTeam2.team1 + startWithTeam2.team2).toBe(1)
  })
})
