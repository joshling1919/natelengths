import { create } from 'zustand'
import type { Game, Player, Round, TeamNumber } from '../lib/types'

interface GameState {
  // Session
  sessionToken: string | null
  playerId: string | null
  gameId: string | null
  roomCode: string | null

  // Game state (from Postgres via Realtime)
  game: Game | null
  players: Player[]
  currentRound: Round | null
  readyPlayerIds: string[]

  // Ephemeral (from Broadcast)
  needleAngle: number
  isDragging: boolean
  onlinePlayerIds: Set<string>

  // Actions
  setSession: (data: { sessionToken: string; playerId: string; gameId: string; roomCode: string }) => void
  clearSession: () => void
  setGame: (game: Game | null) => void
  setPlayers: (players: Player[]) => void
  setCurrentRound: (round: Round | null) => void
  setReadyPlayerIds: (ids: string[]) => void
  addReadyPlayerId: (id: string) => void
  setNeedleAngle: (angle: number) => void
  setIsDragging: (dragging: boolean) => void
  setOnlinePlayerIds: (ids: Set<string>) => void

  // Derived helpers
  getMyPlayer: () => Player | undefined
  getMyTeam: () => TeamNumber | null
  isMyTurnToClue: () => boolean
  isActiveTeamMember: () => boolean
  isOpposingTeamMember: () => boolean
}

const STORAGE_KEY = 'natelengths_session'

function loadSession() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return JSON.parse(stored)
  } catch {
    // localStorage may be unavailable
  }
  return null
}

function saveSession(data: { sessionToken: string; playerId: string; gameId: string; roomCode: string }) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function clearStoredSession() {
  localStorage.removeItem(STORAGE_KEY)
}

const storedSession = loadSession()

export const useGameStore = create<GameState>((set, get) => ({
  sessionToken: storedSession?.sessionToken ?? null,
  playerId: storedSession?.playerId ?? null,
  gameId: storedSession?.gameId ?? null,
  roomCode: storedSession?.roomCode ?? null,

  game: null,
  players: [],
  currentRound: null,
  readyPlayerIds: [],

  needleAngle: 90,
  isDragging: false,
  onlinePlayerIds: new Set(),

  setSession: (data) => {
    saveSession(data)
    set(data)
  },

  clearSession: () => {
    clearStoredSession()
    set({
      sessionToken: null,
      playerId: null,
      gameId: null,
      roomCode: null,
      game: null,
      players: [],
      currentRound: null,
      readyPlayerIds: [],
      needleAngle: 90,
      isDragging: false,
      onlinePlayerIds: new Set(),
    })
  },

  setGame: (game) => set({ game }),
  setPlayers: (players) => set({ players }),
  setCurrentRound: (round) => set({ currentRound: round }),
  setReadyPlayerIds: (ids) => set({ readyPlayerIds: ids }),
  addReadyPlayerId: (id) => set((s) => ({
    readyPlayerIds: s.readyPlayerIds.includes(id) ? s.readyPlayerIds : [...s.readyPlayerIds, id],
  })),
  setNeedleAngle: (angle) => set({ needleAngle: angle }),
  setIsDragging: (dragging) => set({ isDragging: dragging }),
  setOnlinePlayerIds: (ids) => set({ onlinePlayerIds: ids }),

  getMyPlayer: () => {
    const { players, playerId } = get()
    return players.find((p) => p.id === playerId)
  },

  getMyTeam: () => {
    const player = get().getMyPlayer()
    return player?.team ?? null
  },

  isMyTurnToClue: () => {
    const { currentRound, playerId } = get()
    return currentRound?.clue_giver_id === playerId
  },

  isActiveTeamMember: () => {
    const { currentRound } = get()
    const myTeam = get().getMyTeam()
    return myTeam === currentRound?.active_team
  },

  isOpposingTeamMember: () => {
    const { currentRound } = get()
    const myTeam = get().getMyTeam()
    return myTeam !== null && myTeam !== currentRound?.active_team
  },
}))
