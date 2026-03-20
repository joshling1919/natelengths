import { describe, it, expect } from 'vitest'
import { calculateScore, isOpposingGuessCorrect } from './scoring'

describe('calculateScore', () => {
  // Target at 90 degrees (center of dial)
  const target = 90

  it('returns 4 for bullseye (within 2% = 3.6 degrees)', () => {
    expect(calculateScore(target, 90)).toBe(4)     // exact hit
    expect(calculateScore(target, 93)).toBe(4)      // 3 degrees off (1.67%)
    expect(calculateScore(target, 87)).toBe(4)      // 3 degrees off
  })

  it('returns 3 for close (within 5% = 9 degrees)', () => {
    expect(calculateScore(target, 95)).toBe(3)      // 5 degrees off (2.78%)
    expect(calculateScore(target, 82)).toBe(3)      // 8 degrees off (4.44%)
  })

  it('returns 2 for good (within 8% = 14.4 degrees)', () => {
    expect(calculateScore(target, 100)).toBe(2)     // 10 degrees off (5.56%)
    expect(calculateScore(target, 77)).toBe(2)      // 13 degrees off (7.22%)
  })

  it('returns 1 for near (within 12% = 21.6 degrees)', () => {
    expect(calculateScore(target, 110)).toBe(1)     // 20 degrees off (11.1%)
    expect(calculateScore(target, 70)).toBe(1)      // 20 degrees off
  })

  it('returns 0 for miss (beyond 12%)', () => {
    expect(calculateScore(target, 115)).toBe(0)     // 25 degrees off (13.9%)
    expect(calculateScore(target, 0)).toBe(0)       // 90 degrees off (50%)
    expect(calculateScore(target, 180)).toBe(0)     // 90 degrees off (50%)
    expect(calculateScore(target, 45)).toBe(0)      // 45 degrees off (25%)
  })

  it('scoring zone coverage is ~24% of the dial (not 70%)', () => {
    // Count how many positions out of 181 (0-180) score points
    let scoring = 0
    for (let guess = 0; guess <= 180; guess++) {
      if (calculateScore(target, guess) > 0) scoring++
    }
    const coverage = scoring / 181
    // Should be roughly 24% (12% each side = ~43.2 degrees out of 180)
    expect(coverage).toBeGreaterThan(0.20)
    expect(coverage).toBeLessThan(0.28)
  })

  it('works with target near edges', () => {
    expect(calculateScore(10, 10)).toBe(4)          // exact hit at edge
    expect(calculateScore(10, 15)).toBe(3)          // close
    expect(calculateScore(170, 170)).toBe(4)        // exact hit at other edge
    expect(calculateScore(170, 160)).toBe(2)        // good
  })
})

describe('isOpposingGuessCorrect', () => {
  it('returns true for correct left guess', () => {
    expect(isOpposingGuessCorrect(60, 90, 'left')).toBe(true)    // target IS left of guess
  })

  it('returns true for correct right guess', () => {
    expect(isOpposingGuessCorrect(120, 90, 'right')).toBe(true)  // target IS right of guess
  })

  it('returns false for wrong left guess', () => {
    expect(isOpposingGuessCorrect(120, 90, 'left')).toBe(false)  // target is right, not left
  })

  it('returns false for exact match', () => {
    expect(isOpposingGuessCorrect(90, 90, 'left')).toBe(false)
    expect(isOpposingGuessCorrect(90, 90, 'right')).toBe(false)
  })
})
