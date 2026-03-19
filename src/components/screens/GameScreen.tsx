import { useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useGameStore } from '../../store/gameStore'
import { supabase } from '../../lib/supabase'
import type { Game } from '../../lib/types'
import Lobby from '../lobby/Lobby'

export default function GameScreen() {
  const { roomCode } = useParams<{ roomCode: string }>()
  const navigate = useNavigate()
  const gameId = useGameStore((s) => s.gameId)
  const sessionToken = useGameStore((s) => s.sessionToken)
  const game = useGameStore((s) => s.game)
  const setGame = useGameStore((s) => s.setGame)
  const setPlayers = useGameStore((s) => s.setPlayers)
  const setCurrentRound = useGameStore((s) => s.setCurrentRound)
  const setReadyPlayerIds = useGameStore((s) => s.setReadyPlayerIds)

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
          if (data?.[0]) setCurrentRound(data[0])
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

  // TODO: Phase 4+ - render game phases
  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-4">
      <p className="text-text-secondary">Game in progress</p>
      <p className="text-2xl font-bold">
        Round {game.current_round} / {game.total_rounds}
      </p>
      <p className="text-lg">
        Team 1: {game.team_1_score} | Team 2: {game.team_2_score}
      </p>
    </div>
  )
}
