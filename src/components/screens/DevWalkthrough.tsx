import { useState } from 'react'
import type { Game, Player, Round } from '../../lib/types'
import Dial from '../dial/Dial'
import EmojiOverlay from '../emoji/EmojiOverlay'
import EmojiBar from '../emoji/EmojiBar'
import ScoreGauge from '../ui/ScoreGauge'
import { useFloatingEmojis } from '../../hooks/useFloatingEmojis'

const MOCK_PLAYERS: Player[] = [
  { id: '1', game_id: 'g1', display_name: 'Josh', emoji: '😎', team: 1, is_host: true, session_token: 't1', joined_at: '' },
  { id: '2', game_id: 'g1', display_name: 'Nathan', emoji: '🤠', team: 1, is_host: false, session_token: 't2', joined_at: '' },
  { id: '3', game_id: 'g1', display_name: 'Mike', emoji: '👻', team: 2, is_host: false, session_token: 't3', joined_at: '' },
  { id: '4', game_id: 'g1', display_name: 'Dave', emoji: '🦊', team: 2, is_host: false, session_token: 't4', joined_at: '' },
]

const MOCK_GAME: Game = {
  id: 'g1', room_code: 'NATE', status: 'in_progress',
  current_round: 3, total_rounds: 10,
  team_1_score: 7, team_2_score: 5,
  active_team: 1, created_at: '', updated_at: '',
}

const MOCK_ROUND: Round = {
  id: 'r1', game_id: 'g1', round_number: 3,
  spectrum_left: 'Would do it sober', spectrum_right: 'Only doing that drunk',
  target_angle: 120, clue_giver_id: '1', clue: 'KARAOKE',
  phase: 'guess', guess_angle: null, opposing_guess: null,
  active_team_score: 0, opposing_team_bonus: 0, active_team: 1, created_at: '',
}

type Screen = 'home' | 'lobby' | 'clue-giver' | 'clue-waiting' | 'guess' | 'opposing' | 'reveal' | 'final'

const SCREENS: Screen[] = ['home', 'lobby', 'clue-giver', 'clue-waiting', 'guess', 'opposing', 'reveal', 'final']

const SCREEN_LABELS: Record<Screen, string> = {
  'home': 'Home',
  'lobby': 'Lobby',
  'clue-giver': 'Clue Giver',
  'clue-waiting': 'Waiting for Clue',
  'guess': 'Guess Phase',
  'opposing': 'Opposing Guess',
  'reveal': 'Reveal',
  'final': 'Final Score',
}

export default function DevWalkthrough() {
  const [screenIdx, setScreenIdx] = useState(0)
  const [needleAngle, setNeedleAngle] = useState(90)
  const [revealed, setRevealed] = useState(false)
  const { emojis, removeEmoji, sendEmoji } = useFloatingEmojis(undefined, null)

  const screen = SCREENS[screenIdx]
  const prev = () => setScreenIdx((i) => Math.max(0, i - 1))
  const next = () => setScreenIdx((i) => Math.min(SCREENS.length - 1, i + 1))

  const scoreLabels = ['NOPE', 'Near', 'Good', 'Close!', 'BULLSEYE!']
  const scoreColors = ['#E63946', '#C0392B', '#E8532F', '#FF8C00', '#FFD700']
  const mockScore = 3

  return (
    <div className="flex flex-col min-h-[100dvh]">
      {/* Tab bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-bg-surface border-b border-bg-elevated shrink-0 z-50">
        <button onClick={prev} disabled={screenIdx === 0} className="text-accent text-sm font-bold disabled:opacity-20 px-2 py-1">&larr; Prev</button>
        <span className="text-text-primary text-xs font-bold uppercase tracking-wider">
          {screenIdx + 1}/{SCREENS.length}: {SCREEN_LABELS[screen]}
        </span>
        <button onClick={next} disabled={screenIdx === SCREENS.length - 1} className="text-accent text-sm font-bold disabled:opacity-20 px-2 py-1">Next &rarr;</button>
      </div>

      <EmojiOverlay emojis={emojis} onRemove={removeEmoji} />

      {/* Screen content */}
      <div className="flex-1 overflow-auto">
        {screen === 'home' && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-44px)] px-6 gap-2">
            {/* Concentric semicircle hero graphic */}
            <div className="relative flex items-center justify-center" style={{ width: 320, height: 200 }}>
              <svg viewBox="0 0 320 200" width={320} height={200} style={{ position: 'absolute', top: 0, left: 0 }}>
                {[
                  { radius: 150, color: '#00BCD4' },
                  { radius: 125, color: '#2A9D8F' },
                  { radius: 105, color: '#F7D94E' },
                  { radius: 85, color: '#F4A623' },
                  { radius: 68, color: '#E8532F' },
                  { radius: 52, color: '#E63946' },
                  { radius: 38, color: '#C0392B' },
                ].map((ring, i) => (
                  <path
                    key={i}
                    d={`M ${160 - ring.radius} 180 A ${ring.radius} ${ring.radius} 0 0 1 ${160 + ring.radius} 180`}
                    fill={ring.color}
                    opacity={0.85}
                  />
                ))}
                <circle cx={160} cy={180} r={20} fill="#C0392B" opacity={0.6} />
              </svg>
            </div>
            <h1 className="text-5xl font-bold tracking-tight mt-[-20px]" style={{ fontFamily: "'Righteous', cursive" }}>NATELENGTHS</h1>
            <p className="text-text-secondary text-sm mb-4">Nathan&#39;s Bachelor Party Edition</p>
            <div className="flex flex-col gap-3 w-full max-w-xs mt-4">
              <button className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10">Create Game</button>
              <button className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10">Join Game</button>
            </div>
          </div>
        )}

        {screen === 'lobby' && (
          <div className="flex flex-col items-center min-h-[calc(100dvh-44px)] px-6 py-8 gap-6">
            <div className="text-center">
              <p className="text-text-secondary text-sm uppercase tracking-wider mb-1">Room Code</p>
              <p className="text-5xl font-bold tracking-[0.3em]">NATE</p>
            </div>
            <div className="grid grid-cols-2 gap-4 w-full max-w-sm flex-1">
              <div className="flex flex-col gap-2">
                <h3 className="text-center font-bold text-accent uppercase text-sm tracking-wider">Team 1</h3>
                <div className="flex flex-col gap-2 min-h-[120px] bg-bg-surface rounded-2xl p-3">
                  {MOCK_PLAYERS.filter(p => p.team === 1).map(p => (
                    <div key={p.id} className="flex items-center gap-2">
                      <span className="text-xl">{p.emoji}</span>
                      <span className="text-sm">{p.display_name}</span>
                      {p.is_host && <span className="text-xs text-accent">HOST</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-center font-bold text-accent uppercase text-sm tracking-wider">Team 2</h3>
                <div className="flex flex-col gap-2 min-h-[120px] bg-bg-surface rounded-2xl p-3">
                  {MOCK_PLAYERS.filter(p => p.team === 2).map(p => (
                    <div key={p.id} className="flex items-center gap-2">
                      <span className="text-xl">{p.emoji}</span>
                      <span className="text-sm">{p.display_name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <button className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider">Start Game</button>
          </div>
        )}

        {screen === 'clue-giver' && (
          <div className="flex flex-col items-center min-h-[calc(100dvh-44px)] px-6 py-8 gap-4">
            <p className="text-text-secondary text-sm uppercase tracking-wider">You're the clue giver</p>
            <p className="text-text-secondary text-xs">Give a clue that maps to the target zone</p>
            <Dial
              angle={90}
              targetAngle={MOCK_ROUND.target_angle}
              onAngleChange={() => {}}
              draggable={false}
              revealed={true}
              spectrumLeft={MOCK_ROUND.spectrum_left}
              spectrumRight={MOCK_ROUND.spectrum_right}
            />
            <input
              type="text"
              placeholder="Type your clue..."
              defaultValue="KARAOKE"
              className="w-full max-w-xs px-4 py-3 rounded-2xl bg-bg-elevated text-text-primary text-center text-xl font-bold placeholder:text-text-secondary/50 outline-none focus:ring-2 focus:ring-accent"
            />
            <button className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider">Submit Clue</button>
          </div>
        )}

        {screen === 'clue-waiting' && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-44px)] px-6 gap-6">
            <div className="text-6xl animate-pulse">🤔</div>
            <p className="text-text-secondary text-lg text-center">
              <span className="text-text-primary font-bold">Josh</span> is thinking of a clue...
            </p>
            <div className="flex gap-2">
              <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {screen === 'guess' && (
          <div className="flex flex-col items-center min-h-[calc(100dvh-44px)] px-6 py-8 gap-4">
            <div className="text-center">
              <p className="text-text-secondary text-xs uppercase tracking-wider">Josh's clue</p>
              <p className="text-3xl font-bold uppercase mt-1">KARAOKE</p>
            </div>
            <Dial
              angle={needleAngle}
              targetAngle={MOCK_ROUND.target_angle}
              onAngleChange={setNeedleAngle}
              draggable={true}
              revealed={false}
              spectrumLeft={MOCK_ROUND.spectrum_left}
              spectrumRight={MOCK_ROUND.spectrum_right}
            />
            <div className="flex flex-col items-center gap-3 w-full max-w-xs">
              <p className="text-text-secondary text-sm">Drag the needle, then lock in</p>
              <div className="flex items-center gap-4 w-full">
                <span className="text-text-secondary text-sm">1/2</span>
                <button className="flex-1 py-3 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider">I'm Ready</button>
              </div>
            </div>
          </div>
        )}

        {screen === 'opposing' && (
          <div className="flex flex-col items-center min-h-[calc(100dvh-44px)] px-6 py-8 gap-4">
            <div className="text-center">
              <p className="text-text-secondary text-xs uppercase tracking-wider">
                Clue: <span className="text-text-primary font-bold">KARAOKE</span>
              </p>
            </div>
            <Dial
              angle={needleAngle}
              targetAngle={MOCK_ROUND.target_angle}
              onAngleChange={() => {}}
              draggable={false}
              revealed={false}
              spectrumLeft={MOCK_ROUND.spectrum_left}
              spectrumRight={MOCK_ROUND.spectrum_right}
            />
            <div className="flex flex-col items-center gap-3 w-full max-w-xs">
              <p className="text-text-secondary text-sm text-center">Is the target to the LEFT or RIGHT of their guess?</p>
              <div className="flex gap-3 w-full">
                <button className="flex-1 py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider">&larr; Left</button>
                <button className="flex-1 py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider">Right &rarr;</button>
              </div>
            </div>
          </div>
        )}

        {screen === 'reveal' && (
          <div className="flex flex-col items-center min-h-[calc(100dvh-44px)] px-6 py-8 gap-4">
            <div className="text-center">
              <p className="text-text-secondary text-xs uppercase tracking-wider">
                Clue: <span className="text-text-primary font-bold">KARAOKE</span>
              </p>
            </div>
            <Dial
              angle={needleAngle}
              targetAngle={MOCK_ROUND.target_angle}
              onAngleChange={() => {}}
              draggable={false}
              revealed={true}
              spectrumLeft={MOCK_ROUND.spectrum_left}
              spectrumRight={MOCK_ROUND.spectrum_right}
            />
            <div className="text-center">
              <p className="text-4xl font-bold" style={{ color: scoreColors[mockScore] }}>{scoreLabels[mockScore]}</p>
              <p className="text-2xl font-bold mt-1">+{mockScore} points</p>
              <p className="text-text-secondary text-sm mt-1">Opposing team gets +1 bonus (guessed left correctly)</p>
            </div>
            <div className="flex gap-8 text-center">
              <div><p className="text-text-secondary text-xs uppercase">Team 1</p><p className="text-2xl font-bold">{MOCK_GAME.team_1_score}</p></div>
              <div><p className="text-text-secondary text-xs uppercase">Team 2</p><p className="text-2xl font-bold">{MOCK_GAME.team_2_score}</p></div>
            </div>
            <button
              onClick={() => setRevealed(!revealed)}
              className="w-full max-w-xs py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider"
            >
              {revealed ? 'Toggle: Hide Target' : 'Toggle: Show Target'}
            </button>
          </div>
        )}

        {screen === 'final' && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-44px)] px-6 gap-4">
            {/* Header */}
            <p
              className="text-text-secondary text-sm uppercase tracking-wider"
              style={{ animation: 'fadeSlideUp 0.5s ease-out both' }}
            >
              Final Score
            </p>

            {/* Total points */}
            <p
              className="text-3xl font-bold"
              style={{ animation: 'fadeSlideUp 0.5s ease-out 0.15s both' }}
            >
              {MOCK_GAME.team_1_score} points
            </p>

            {/* Score Gauge */}
            <div
              className="w-full"
              style={{ animation: 'fadeSlideUp 0.6s ease-out 0.3s both' }}
            >
              <ScoreGauge score={MOCK_GAME.team_1_score} maxScore={MOCK_GAME.total_rounds * 4} />
            </div>

            {/* Winner + trophy */}
            <div
              className="text-center"
              style={{ animation: 'scorePopIn 0.6s ease-out 0.8s both' }}
            >
              <div className="flex items-center justify-center gap-3">
                <span
                  className="text-5xl"
                  style={{ animation: 'scorePopIn 0.5s ease-out 1.0s both' }}
                >
                  {'\u{1F3C6}'}
                </span>
                <p className="text-2xl font-bold">Team 1 wins!</p>
              </div>
            </div>

            {/* Team scores */}
            <div
              className="flex gap-12 text-center"
              style={{ animation: 'fadeSlideUp 0.5s ease-out 1.0s both' }}
            >
              <div>
                <p className="text-text-secondary text-xs uppercase tracking-wider">Team 1</p>
                <p
                  className="text-4xl font-bold"
                  style={{ textShadow: '0 0 20px rgba(0, 188, 212, 0.5), 0 0 40px rgba(0, 188, 212, 0.2)' }}
                >
                  {MOCK_GAME.team_1_score}
                </p>
              </div>
              <div className="opacity-60">
                <p className="text-text-secondary text-xs uppercase tracking-wider">Team 2</p>
                <p className="text-4xl font-bold">{MOCK_GAME.team_2_score}</p>
              </div>
            </div>

            {/* Action buttons */}
            <div
              className="flex flex-col gap-3 w-full max-w-xs mt-2"
              style={{ animation: 'fadeSlideUp 0.5s ease-out 1.2s both' }}
            >
              <button className="w-full py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider">
                Play Again
              </button>
              <button
                className="w-full py-3 rounded-3xl bg-transparent text-text-secondary font-bold text-sm uppercase tracking-wider"
                style={{ border: '1px solid rgba(255,255,255,0.15)' }}
              >
                Back to Lobby
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Emoji bar on relevant screens */}
      {['guess', 'opposing', 'reveal', 'final'].includes(screen) && (
        <div className="shrink-0 pb-4 z-40">
          <EmojiBar onSend={sendEmoji} />
        </div>
      )}
    </div>
  )
}
