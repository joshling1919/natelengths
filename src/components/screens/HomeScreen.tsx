import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useGameStore } from '../../store/gameStore'

const AVATAR_EMOJIS = ['😎', '🤠', '👻', '🦊', '🐙', '🎃', '🤖', '👽', '🦄', '🐸', '🍕', '🔥']

/**
 * Concentric semicircle hero graphic inspired by the Wavelength
 * home screen's layered head silhouettes. Uses warm retro colors
 * in overlapping arcs to create a radial party-game splash feel.
 */
function HeroGraphic() {
  const rings = [
    { radius: 150, color: '#00BCD4' },
    { radius: 125, color: '#2A9D8F' },
    { radius: 105, color: '#F7D94E' },
    { radius: 85, color: '#F4A623' },
    { radius: 68, color: '#E8532F' },
    { radius: 52, color: '#E63946' },
    { radius: 38, color: '#C0392B' },
  ]

  return (
    <div className="relative flex items-center justify-center" style={{ width: 320, height: 200 }}>
      <svg
        viewBox="0 0 320 200"
        width={320}
        height={200}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {rings.map((ring, i) => (
          <path
            key={i}
            d={`M ${160 - ring.radius} 180 A ${ring.radius} ${ring.radius} 0 0 1 ${160 + ring.radius} 180`}
            fill={ring.color}
            opacity={0.85}
          />
        ))}
        {/* Subtle inner glow on center */}
        <circle cx={160} cy={180} r={20} fill="#C0392B" opacity={0.6} />
      </svg>
    </div>
  )
}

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
      <div className="relative z-10 h-[var(--viewport-h)] max-h-[var(--viewport-h)] overflow-hidden flex flex-col items-center justify-center px-6 gap-2">
        <HeroGraphic />
        <h1
          className="text-5xl font-bold tracking-tight mt-[-20px]"
          style={{ fontFamily: "'Righteous', cursive" }}
        >
          NATELENGTHS
        </h1>
        <p className="text-text-secondary text-sm mb-4">Nathan's Bachelor Party Edition</p>
        <div className="flex flex-col gap-3 w-full max-w-xs mt-4">
          <button
            onClick={() => setMode('create')}
            className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10 hover:brightness-125 transition-all"
          >
            Create Game
          </button>
          <button
            onClick={() => setMode('join')}
            className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10 hover:brightness-125 transition-all"
          >
            Join Game
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative z-10 h-[var(--viewport-h)] max-h-[var(--viewport-h)] overflow-hidden flex flex-col items-center justify-center px-6 gap-5">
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
