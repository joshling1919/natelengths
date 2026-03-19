import { useState, useCallback, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { MAX_FLOATING_EMOJIS } from '../lib/constants'
import type { FloatingEmojiData } from '../components/emoji/EmojiOverlay'
import type { RealtimeChannel } from '@supabase/supabase-js'

export function useFloatingEmojis(roomCode: string | undefined, playerId: string | null) {
  const [emojis, setEmojis] = useState<FloatingEmojiData[]>([])
  const channelRef = useRef<RealtimeChannel | null>(null)

  const addEmoji = useCallback((emoji: string, id?: string) => {
    const newEmoji: FloatingEmojiData = {
      id: id ?? crypto.randomUUID(),
      emoji,
      x: 10 + Math.random() * 80,
      duration: 2 + Math.random() * 1.5,
    }
    setEmojis((prev) => {
      const next = [...prev, newEmoji]
      if (next.length > MAX_FLOATING_EMOJIS) {
        return next.slice(next.length - MAX_FLOATING_EMOJIS)
      }
      return next
    })
  }, [])

  useEffect(() => {
    if (!roomCode) return

    const channel = supabase.channel(`emoji:${roomCode}`)

    channel.on('broadcast', { event: 'emoji_reaction' }, (payload) => {
      const data = payload.payload
      addEmoji(data.emoji, data.id)
    })

    channel.subscribe()
    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [roomCode, addEmoji])

  const removeEmoji = useCallback((id: string) => {
    setEmojis((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const sendEmoji = useCallback(
    (emoji: string) => {
      const id = crypto.randomUUID()
      addEmoji(emoji, id)
      channelRef.current?.send({
        type: 'broadcast',
        event: 'emoji_reaction',
        payload: { emoji, player_id: playerId, id },
      })
    },
    [playerId, addEmoji]
  )

  return { emojis, removeEmoji, sendEmoji }
}
