import type { Spectrum } from './types'

export const SPECTRUMS: Spectrum[] = [
  // Personality and habits
  { left: 'Would do it sober', right: 'Only doing that drunk' },
  { left: 'Nathan is better at this than he thinks', right: 'Nathan is worse at this than he thinks' },
  { left: "Nathan's comfort zone", right: "Nathan's panic zone" },
  { left: 'Guilty pleasure', right: 'Will defend it publicly' },
  { left: 'Peak Nathan', right: 'Rock bottom Nathan' },
  { left: 'Nathan at a job interview', right: 'Nathan at 2am' },

  // Relationship and wedding
  { left: 'Acceptable best man speech topic', right: 'Getting the mic cut' },
  { left: 'Good reason to miss the wedding', right: 'Unforgivable reason to miss the wedding' },
  { left: 'Easy to explain to grandma', right: 'Never let grandma find out' },
  { left: 'First date behavior', right: 'Been together five years behavior' },

  // Friend group and debates
  { left: 'Would bail Nathan out for this', right: 'Leaving him in there' },
  { left: 'Overrated', right: 'Underrated' },
  { left: 'Everyone knows this about Nathan', right: 'Nobody knows this about Nathan' },
  { left: 'Normal amount', right: 'Concerning amount' },
  { left: 'Flex', right: 'Not the flex he thinks it is' },
  { left: 'Main character energy', right: 'Background extra energy' },
  { left: 'Round one energy', right: 'Last call energy' },
  { left: 'Hot take', right: 'Coldest take imaginable' },
  { left: "Would survive Nathan's bachelor party", right: 'Eliminated round one' },

  // Broader
  { left: 'Acceptable to Google', right: 'FBI watchlist search' },
  { left: 'Would do for $100', right: "Wouldn't do for $1 million" },
  { left: 'Impressive on a resume', right: 'Leave that off the resume' },
  { left: 'Cool in high school', right: 'Cool as an adult' },
  { left: 'Worth the calories', right: 'Not worth the calories' },
]

export function shuffleSpectrums(): Spectrum[] {
  const shuffled = [...SPECTRUMS]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}
