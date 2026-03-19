export const ROOM_CODE_LENGTH = 4
export const ROOM_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ' // no O, I, L

export const SCORING_BANDS = [
  { name: 'bullseye', points: 4, threshold: 0.05 },
  { name: 'close', points: 3, threshold: 0.15 },
  { name: 'good', points: 2, threshold: 0.25 },
  { name: 'near', points: 1, threshold: 0.35 },
] as const

export const TARGET_ANGLE_MIN = 15
export const TARGET_ANGLE_MAX = 165

export const NEEDLE_BROADCAST_THROTTLE_MS = 66
export const LERP_FACTOR = 0.25

export const DEFAULT_TOTAL_ROUNDS = 10

export const PHASE_TIMEOUTS = {
  clue: 90_000,
  guess: 60_000,
  opposing_guess: 30_000,
  reveal: 8_000,
} as const

export const MAX_FLOATING_EMOJIS = 30

export const REACTION_EMOJIS = [
  '🔥', '💩', '😂', '🎯', '💀', '👑',
  '🤯', '👀', '😤', '🙌', '💪', '🤡',
] as const
