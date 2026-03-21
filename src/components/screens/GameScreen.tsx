import { useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import { shuffleSpectrums } from '../../lib/spectrums'
import { TARGET_ANGLE_MIN, TARGET_ANGLE_MAX } from '../../lib/constants'
import type { Game } from '../../lib/types'
import Lobby from '../lobby/Lobby'
import ClueGiverView from '../phases/ClueGiverView'
import ClueWaitingView from '../phases/ClueWaitingView'
import GuessPhase from '../phases/GuessPhase'
import OpposingGuessPhase from '../phases/OpposingGuessPhase'
import RevealPhase from '../phases/RevealPhase'
import FinalScore from '../phases/FinalScore'
import EmojiOverlay from '../emoji/EmojiOverlay'
import EmojiBar from '../emoji/EmojiBar'
import { useFloatingEmojis } from '../../hooks/useFloatingEmojis'

// Shuffle spectrums once per session
const sessionSpectrums = shuffleSpectrums()

export default function GameScreen() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const navigate = useNavigate()
  const gameId = useGameStore((s) => s.gameId)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const game = useGameStore((s) => s.game)
  const currentRound = useGameStore((s) => s.currentRound)
  const setGame = useGameStore((s) => s.setGame)
  const setPlayers = useGameStore((s) => s.setPlayers)
  const setCurrentRound = useGameStore((s) => s.setCurrentRound)
  const setReadyPlayerIds = useGameStore((s) => s.setReadyPlayerIds)
  const setNeedleAngle = useGameStore((s) => s.setNeedleAngle)
  const playerId = useGameStore((s) => s.playerId)
  const isMyTurnToClue = useGameStore((s) => s.isMyTurnToClue())
  const { emojis, removeEmoji, sendEmoji } = useFloatingEmojis(roomCode, playerId)

  const loadState = useCallback(async () => {
    if (!gameId) return

    const [gameRes, playersRes, roundRes] = await Promise.all([
      supabase.from('games').select('*').eq('id', gameId).single(),
      supabase.from('players').select('*').eq('game_id', gameId).order('joined_at'),
      supabase.from('rounds').select('*').eq('game_id', gameId).order('round_number', { ascending: false }).limit(1),
    ])

    if (gameRes.data) setGame(gameRes.data as Game)
    if (playersRes.data) setPlayers(playersRes.data)
    if (roundRes.data?.[0]) {
      setCurrentRound(roundRes.data[0])
      const readyRes = await supabase
        .from('ready_players')
        .select('player_id')
        .eq('round_id', roundRes.data[0].id)
      if (readyRes.data) {
        setReadyPlayerIds(readyRes.data.map((r) => r.player_id))
      }
    }
  }, [gameId, setGame, setPlayers, setCurrentRound, setReadyPlayerIds])

  useEffect(() => {
    if (!gameId || !roomCode) return
    loadState()
  }, [gameId, roomCode, loadState])

  // Initialize round with spectrum + target when a new round is created with empty spectrum
  const players = useGameStore((s) => s.players)
  const isHost = players.find((p) => p.id === playerId)?.is_host ?? false
  useEffect(() => {
    if (!currentRound || !sessionToken || !isHost) return
    if (currentRound.spectrum_left !== '') return // Already initialized

    const spectrumIndex = (currentRound.round_number - 1) % sessionSpectrums.length
    const spectrum = sessionSpectrums[spectrumIndex]
    const targetAngle = Math.floor(
      Math.random() * (TARGET_ANGLE_MAX - TARGET_ANGLE_MIN) + TARGET_ANGLE_MIN
    )

    supabase.rpc('init_round', {
      p_round_id: currentRound.id,
      p_spectrum_left: spectrum.left,
      p_spectrum_right: spectrum.right,
      p_target_angle: targetAngle,
      p_session_token: sessionToken,
    }).then(({ error }) => {
      if (error) console.error('init_round failed:', error.message)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRound?.id, currentRound?.spectrum_left, sessionToken, isHost])

  // Reset needle angle when a new round starts
  useEffect(() => {
    if (currentRound?.phase === 'clue' || currentRound?.phase === 'guess') {
      setNeedleAngle(90)
    }
  }, [currentRound?.id, currentRound?.phase, setNeedleAngle])

  // Subscribe to realtime changes
  useEffect(() => {
    if (!gameId) return

    const channel = supabase
      .channel(`game:${roomCode}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
        (payload) => {
          if (payload.new) setGame(payload.new as Game)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
        async () => {
          const { data } = await supabase
            .from('players')
            .select('*')
            .eq('game_id', gameId)
            .order('joined_at')
          if (data) setPlayers(data)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rounds', filter: `game_id=eq.${gameId}` },
        async () => {
          const { data } = await supabase
            .from('rounds')
            .select('*')
            .eq('game_id', gameId)
            .order('round_number', { ascending: false })
            .limit(1)
          if (data?.[0]) {
            setCurrentRound(data[0])
            // Also refresh ready players
            const readyRes = await supabase
              .from('ready_players')
              .select('player_id')
              .eq('round_id', data[0].id)
            if (readyRes.data) {
              setReadyPlayerIds(readyRes.data.map((r) => r.player_id))
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ready_players' },
        async () => {
          const round = useGameStore.getState().currentRound
          if (!round) return
          const { data } = await supabase
            .from('ready_players')
            .select('player_id')
            .eq('round_id', round.id)
          if (data) setReadyPlayerIds(data.map((r) => r.player_id))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [gameId, roomCode, setGame, setPlayers, setCurrentRound, setReadyPlayerIds])

  // Redirect if no session
  useEffect(() => {
    if (!sessionToken || !gameId) {
      navigate('/')
    }
  }, [sessionToken, gameId, navigate])

  if (!game) {
    return (
      <div className="flex items-center justify-center min-h-[100dvh]">
        <div className="text-text-secondary text-lg">Loading...</div>
      </div>
    )
  }

  if (game.status === 'lobby') {
    return <Lobby />
  }

  const renderShell = (content: ReactNode, showEmojiBar: boolean) => (
    <div className="relative z-10 h-[var(--viewport-h)] max-h-[var(--viewport-h)] overflow-hidden flex flex-col max-w-[430px] mx-auto w-full">
      <EmojiOverlay emojis={emojis} onRemove={removeEmoji} />
      <div className="flex-1 min-h-0 overflow-hidden">{content}</div>
      {showEmojiBar && (
        <div className="shrink-0 h-[var(--emoji-bar-h)] pb-2 pt-0.5 z-40">
          <EmojiBar onSend={sendEmoji} />
        </div>
      )}
    </div>
  )

  if (game.status === 'finished') {
    return renderShell(<FinalScore />, true)
  }

  // Game in progress - render based on current phase
  if (!currentRound || currentRound.spectrum_left === '') {
    return (
      <div className="flex items-center justify-center min-h-[100dvh]">
        <div className="text-text-secondary text-lg">Setting up round...</div>
      </div>
    )
  }

  const showEmojiBar = currentRound.phase !== 'clue'

  let phaseView: ReactNode
  switch (currentRound.phase) {
    case 'clue':
      phaseView = isMyTurnToClue ? <ClueGiverView /> : <ClueWaitingView />
      break
    case 'guess':
      phaseView = <GuessPhase />
      break
    case 'opposing_guess':
      phaseView = <OpposingGuessPhase />
      break
    case 'reveal':
      phaseView = <RevealPhase />
      break
    default:
      phaseView = (
        <div className="h-full w-full flex items-center justify-center">
          <div className="text-text-secondary">Unknown phase: {currentRound.phase}</div>
        </div>
      )
  }

  return renderShell(phaseView, showEmojiBar)
}
