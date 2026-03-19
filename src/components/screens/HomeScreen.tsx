import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useGameStore } from '../../store/gameStore'

const AVATAR_EMOJIS = ['😎', '🤠', '👻', '🦊', '🐙', '🎃', '🤖', '👽', '🦄', '🐸', '🍕', '🔥']

export default function HomeScreen() {
  const navigate = useNavigate()
  const setSession = useGameStore((s) => s.setSession)
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('😎')
  const [roomCode, setRoomCode] = useState('')
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!name.trim()) return setError('Enter your name')
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.rpc('create_game', {
      p_host_name: name.trim(),
      p_host_emoji: emoji,
    })
    setLoading(false)
    if (err) return setError(err.message)
    setSession({
      sessionToken: data.session_token,
      playerId: data.player_id,
      gameId: data.game_id,
      roomCode: data.room_code,
    })
    navigate(`/game/${data.room_code}`)
  }

  const handleJoin = async () => {
    if (!name.trim()) return setError('Enter your name')
    if (!roomCode.trim()) return setError('Enter a room code')
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.rpc('join_game', {
      p_room_code: roomCode.trim().toUpperCase(),
      p_display_name: name.trim(),
      p_emoji: emoji,
    })
    setLoading(false)
    if (err) return setError(err.message)
    setSession({
      sessionToken: data.session_token,
      playerId: data.player_id,
      gameId: data.game_id,
      roomCode: data.room_code,
    })
    navigate(`/game/${data.room_code}`)
  }

  if (mode === 'home') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-6">
        <div className="text-6xl mb-2">🧠</div>
        <h1 className="text-4xl font-bold tracking-tight">NATELENGTHS</h1>
        <p className="text-text-secondary text-sm">Nathan's Bachelor Party Edition</p>
        <div className="flex flex-col gap-3 w-full max-w-xs mt-8">
          <button
            onClick={() => setMode('create')}
            className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider hover:brightness-125 transition-all"
          >
            Create Game
          </button>
          <button
            onClick={() => setMode('join')}
            className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider hover:brightness-125 transition-all"
          >
            Join Game
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] px-6 gap-5">
      <button
        onClick={() => { setMode('home'); setError('') }}
        className="absolute top-6 left-6 text-text-secondary text-2xl"
      >
        &larr;
      </button>

      <h2 className="text-2xl font-bold uppercase tracking-wider">
        {mode === 'create' ? 'Create Game' : 'Join Game'}
      </h2>

      <div className="flex gap-2 flex-wrap justify-center">
        {AVATAR_EMOJIS.map((e) => (
          <button
            key={e}
            onClick={() => setEmoji(e)}
            className={`text-3xl p-2 rounded-xl transition-all ${
              emoji === e ? 'bg-bg-elevated scale-125' : 'opacity-50'
            }`}
          >
            {e}
          </button>
        ))}
      </div>

      <input
        type="text"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
        className="w-full max-w-xs px-4 py-3 rounded-2xl bg-bg-elevated text-text-primary text-center text-lg placeholder:text-text-secondary/50 outline-none focus:ring-2 focus:ring-accent"
      />

      {mode === 'join' && (
        <input
          type="text"
          placeholder="Room code"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          maxLength={4}
          className="w-full max-w-xs px-4 py-3 rounded-2xl bg-bg-elevated text-text-primary text-center text-2xl tracking-[0.5em] font-bold placeholder:text-text-secondary/50 placeholder:tracking-normal placeholder:text-lg outline-none focus:ring-2 focus:ring-accent"
        />
      )}

      {error && <p className="text-handle text-sm">{error}</p>}

      <button
        onClick={mode === 'create' ? handleCreate : handleJoin}
        disabled={loading}
        className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider disabled:opacity-50 transition-all"
      >
        {loading ? '...' : mode === 'create' ? 'Create' : 'Join'}
      </button>
    </div>
  )
}
