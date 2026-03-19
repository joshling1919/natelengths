import { useEffect, useRef, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useGameStore } from '../store/gameStore'
import { NEEDLE_BROADCAST_THROTTLE_MS, LERP_FACTOR } from '../lib/constants'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Hook for real-time dial sync via Supabase Broadcast.
 * Handles throttled sending and lerp-smoothed receiving.
 */
export function useDialChannel(roomCode: string | undefined) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const lastSendTime = useRef(0)
  const animFrameRef = useRef<number>(0)
  const remoteAngle = useRef<number | null>(null)

  const playerId = useGameStore((s) => s.playerId)
  const setNeedleAngle = useGameStore((s) => s.setNeedleAngle)
  const needleAngle = useGameStore((s) => s.needleAngle)

  // Set up broadcast channel
  useEffect(() => {
    if (!roomCode) return

    const channel = supabase.channel(`dial:${roomCode}`)

    channel.on('broadcast', { event: 'needle_move' }, (payload) => {
      const data = payload.payload
      if (data.player_id !== playerId) {
        remoteAngle.current = data.angle
      }
    })

    channel.subscribe()
    channelRef.current = channel

    // Lerp animation loop for smooth remote updates
    const lerp = () => {
      if (remoteAngle.current !== null) {
        const current = useGameStore.getState().needleAngle
        const diff = remoteAngle.current - current
        if (Math.abs(diff) > 0.1) {
          setNeedleAngle(current + diff * LERP_FACTOR)
        } else {
          setNeedleAngle(remoteAngle.current)
          remoteAngle.current = null
        }
      }
      animFrameRef.current = requestAnimationFrame(lerp)
    }
    animFrameRef.current = requestAnimationFrame(lerp)

    return () => {
      cancelAnimationFrame(animFrameRef.current)
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [roomCode, playerId, setNeedleAngle])

  // Throttled broadcast sender
  const broadcastAngle = useCallback(
    (angle: number) => {
      const now = Date.now()
      if (now - lastSendTime.current < NEEDLE_BROADCAST_THROTTLE_MS) return
      lastSendTime.current = now

      channelRef.current?.send({
        type: 'broadcast',
        event: 'needle_move',
        payload: { angle, player_id: playerId },
      })
    },
    [playerId]
  )

  // Handle local angle change: update store immediately + broadcast
  const handleAngleChange = useCallback(
    (angle: number) => {
      // Reset remote tracking since we're the one dragging
      remoteAngle.current = null
      setNeedleAngle(angle)
      broadcastAngle(angle)
    },
    [setNeedleAngle, broadcastAngle]
  )

  // Broadcast emoji reactions
  const broadcastEmoji = useCallback(
    (emoji: string) => {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'emoji_reaction',
        payload: { emoji, player_id: playerId, id: crypto.randomUUID() },
      })
    },
    [playerId]
  )

  return { handleAngleChange, broadcastEmoji, needleAngle }
}
