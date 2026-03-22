import { useState, useEffect, useCallback } from 'react'
import type { Spectrum } from '../../lib/types'
import { SPECTRUMS } from '../../lib/spectrums'
import { calculateScore, isOpposingGuessCorrect, shouldGameEnd, shouldCatchUp, getStartingScores } from '../../lib/scoring'
import { TARGET_ANGLE_MIN, TARGET_ANGLE_MAX, REACTION_EMOJIS } from '../../lib/constants'
import Dial from '../dial/Dial'
import EmojiOverlay from '../emoji/EmojiOverlay'
import EmojiBar from '../emoji/EmojiBar'
import ScoreGauge from '../ui/ScoreGauge'
import { useFloatingEmojis } from '../../hooks/useFloatingEmojis'

const PLAYER_NAMES = [
  { name: 'Josh', emoji: '😎', team: 1 as const },
  { name: 'Nathan', emoji: '🤠', team: 1 as const },
  { name: 'Mike', emoji: '👻', team: 2 as const },
  { name: 'Dave', emoji: '🦊', team: 2 as const },
  { name: 'Alex', emoji: '🐙', team: 1 as const },
  { name: 'Chris', emoji: '🎃', team: 2 as const },
]

type Phase = 'home' | 'lobby' | 'clue' | 'guess' | 'opposing' | 'reveal' | 'final'

function randomTarget() {
  return Math.floor(Math.random() * (TARGET_ANGLE_MAX - TARGET_ANGLE_MIN) + TARGET_ANGLE_MIN)
}

function randomSpectrum(): Spectrum {
  return SPECTRUMS[Math.floor(Math.random() * SPECTRUMS.length)]
}

export default function DevWalkthrough() {
  const [phase, setPhase] = useState<Phase>('home')
  const [needleAngle, setNeedleAngle] = useState(90)
  const [targetAngle, setTargetAngle] = useState(() => randomTarget())
  const [spectrum, setSpectrum] = useState<Spectrum>(() => randomSpectrum())
  const [clue, setClue] = useState('')
  const [submittedClue, setSubmittedClue] = useState('')
  const [isReady, setIsReady] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [opposingChoice, setOpposingChoice] = useState<'left' | 'right' | null>(null)
  const [team1Score, setTeam1Score] = useState(0)
  const [team2Score, setTeam2Score] = useState(1)
  const [roundNum, setRoundNum] = useState(1)
  const [activeTeam, setActiveTeam] = useState<1 | 2>(1)
  const [roundScore, setRoundScore] = useState(0)
  const [opposingBonus, setOpposingBonus] = useState(0)
  const { emojis, removeEmoji, sendEmoji } = useFloatingEmojis(undefined, null)

  const clueGiver = PLAYER_NAMES.find((p) => p.team === activeTeam)
  const showEmojiBar = ['guess', 'opposing', 'reveal'].includes(phase)

  useEffect(() => {
    if (phase === 'reveal') {
      const timer = setTimeout(() => setRevealed(true), 120)
      return () => clearTimeout(timer)
    }
    const resetTimer = setTimeout(() => setRevealed(false), 0)
    return () => clearTimeout(resetTimer)
  }, [phase])

  // Emoji burst on reveal phase
  useEffect(() => {
    if (phase !== 'reveal') return
    const timers: ReturnType<typeof setTimeout>[] = []
    for (let i = 0; i < 10; i++) {
      timers.push(
        setTimeout(() => {
          const emoji = REACTION_EMOJIS[Math.floor(Math.random() * REACTION_EMOJIS.length)]
          sendEmoji(emoji)
        }, i * 120)
      )
    }
    return () => timers.forEach(clearTimeout)
  }, [phase, sendEmoji])

  // Emoji burst on final phase
  useEffect(() => {
    if (phase !== 'final') return
    const timers: ReturnType<typeof setTimeout>[] = []
    for (let i = 0; i < 8; i++) {
      timers.push(
        setTimeout(() => {
          const emoji = REACTION_EMOJIS[Math.floor(Math.random() * REACTION_EMOJIS.length)]
          sendEmoji(emoji)
        }, i * 150)
      )
    }
    return () => timers.forEach(clearTimeout)
  }, [phase, sendEmoji])

  const startNewRound = useCallback(() => {
    setNeedleAngle(90)
    setClue('')
    setSubmittedClue('')
    setIsReady(false)
    setOpposingChoice(null)
    setRoundScore(0)
    setOpposingBonus(0)
    setTargetAngle(randomTarget())
    setSpectrum(randomSpectrum())
  }, [])

  const goToPhase = (p: Phase) => setPhase(p)

  const handleSubmitClue = () => {
    if (!clue.trim()) return
    setSubmittedClue(clue.trim().toUpperCase())
    setPhase('guess')
  }

  const handleReady = () => {
    setIsReady(true)
    setTimeout(() => setPhase('opposing'), 800)
  }

  const handleOpposingGuess = (direction: 'left' | 'right') => {
    setOpposingChoice(direction)
    const score = calculateScore(targetAngle, needleAngle)
    const bonus = isOpposingGuessCorrect(targetAngle, needleAngle, direction) ? 1 : 0
    setRoundScore(score)
    setOpposingBonus(bonus)
    if (activeTeam === 1) {
      setTeam1Score((s) => s + score)
      setTeam2Score((s) => s + bonus)
    } else {
      setTeam2Score((s) => s + score)
      setTeam1Score((s) => s + bonus)
    }
    setPhase('reveal')
  }

  const handleNextRound = () => {
    if (shouldGameEnd(team1Score, team2Score)) {
      setPhase('final')
      return
    }
    const activeTotal = activeTeam === 1 ? team1Score : team2Score
    const opposingTotal = activeTeam === 1 ? team2Score : team1Score
    setRoundNum((r) => r + 1)
    if (!shouldCatchUp(roundScore, activeTotal, opposingTotal)) {
      setActiveTeam((t) => (t === 1 ? 2 : 1))
    }
    startNewRound()
    setPhase('clue')
  }

  const handlePlayAgain = () => {
    const starting = getStartingScores(1)
    setTeam1Score(starting.team1)
    setTeam2Score(starting.team2)
    setRoundNum(1)
    setActiveTeam(1)
    startNewRound()
    setPhase('home')
  }

  const scoreLabels = ['NOPE', 'N/A', 'Good', 'Close!', 'BULLSEYE!']
  const scoreColors = ['#E63946', '#E63946', '#E8532F', '#FF8C00', '#FFD700']

  return (
    <div className="relative z-10 h-[var(--viewport-h)] max-h-[var(--viewport-h)] overflow-hidden flex flex-col max-w-[430px] mx-auto w-full">
      {phase !== 'home' && (
        <div className="shrink-0 h-[var(--phase-header-h)] flex items-center justify-center px-3 bg-bg-surface/50">
          <span className="text-text-secondary text-[10px] uppercase tracking-widest">
            Round {roundNum} &bull; Team {activeTeam}&apos;s turn
          </span>
        </div>
      )}

      <EmojiOverlay emojis={emojis} onRemove={removeEmoji} />

      <main className="flex-1 min-h-0 overflow-hidden">
        {phase === 'home' && (
          <div className="h-full w-full flex flex-col items-center justify-start px-6 pt-4 pb-6 gap-2">
            <div className="w-full max-w-sm flex items-center justify-between mb-1 text-3xl text-white/95">
              <button className="w-10 h-10 rounded-full bg-black/55 border border-white/15">⚙️</button>
              <button className="w-10 h-10 rounded-full bg-black/55 border border-white/15">🏆</button>
            </div>
            <div className="relative flex items-center justify-center" style={{ width: 320, height: 200 }}>
              <svg viewBox="0 0 320 200" width={320} height={200} className="absolute top-0 left-0">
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
              </svg>
            </div>
            <h1 className="text-[52px] font-bold tracking-tight mt-[-36px]" style={{ fontFamily: "'Righteous', cursive" }}>
              NATELENGTHS
            </h1>
            <p className="text-text-secondary text-sm mb-4">Nathan&apos;s Bachelor Party Edition</p>
            <div className="flex flex-col gap-3 w-full max-w-xs mt-auto">
              <button
                onClick={() => goToPhase('lobby')}
                className="w-full py-4 rounded-3xl bg-bg-elevated text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10 active:scale-95 transition-transform"
              >
                Play
              </button>
              <button className="w-full py-4 rounded-3xl bg-black/70 text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10 active:scale-95 transition-transform">
                My Packs
              </button>
              <button className="w-full py-4 rounded-3xl bg-black/70 text-text-primary font-bold text-lg uppercase tracking-wider border border-white/10 active:scale-95 transition-transform">
                How To Play
              </button>
            </div>
          </div>
        )}

        {phase === 'lobby' && (
          <div className="h-full w-full flex flex-col items-center px-6 pt-8 pb-8">
            <div className="text-center shrink-0">
              <p className="text-text-secondary text-sm uppercase tracking-wider mb-1">Room Code</p>
              <p className="text-5xl font-bold tracking-[0.3em]">NATE</p>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full mt-8 shrink-0">
              {[1, 2].map((team) => (
                <div key={team} className="flex flex-col gap-2">
                  <h3 className="text-center font-bold text-accent uppercase text-sm tracking-wider">Team {team}</h3>
                  <div className="flex flex-col gap-3 bg-bg-surface rounded-2xl p-5">
                    {PLAYER_NAMES.filter((p) => p.team === team).map((p, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-2xl">{p.emoji}</span>
                        <span className="text-lg font-semibold">{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                startNewRound()
                goToPhase('clue')
              }}
              className="w-full shrink-0 py-4 mt-auto rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider active:scale-95 transition-transform"
            >
              Start Game
            </button>
          </div>
        )}

        {phase === 'clue' && (
          <div className="h-full w-full flex flex-col items-center justify-center px-6 pt-3 pb-4 gap-6">
            <p className="text-text-secondary text-sm uppercase tracking-wider text-center shrink-0">
              You&apos;re the clue giver
            </p>

            {/* Spectrum bar showing target position without the full dial */}
            <div className="w-full max-w-xs shrink-0">
              <div className="relative h-3 rounded-full bg-bg-elevated overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full rounded-full"
                  style={{
                    background: 'linear-gradient(to right, #E63946, #F4A623, #FFD700, #F4A623, #E63946)',
                    width: '100%',
                    opacity: 0.4,
                  }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-accent border-2 border-white shadow-lg"
                  style={{ left: `${(targetAngle / 180) * 100}%`, transform: 'translate(-50%, -50%)' }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-text-secondary text-[11px] leading-snug">{spectrum.left}</span>
                <span className="text-text-secondary text-[11px] leading-snug text-right">{spectrum.right}</span>
              </div>
            </div>

            <p className="text-text-secondary text-sm text-center shrink-0">
              Give a clue that points your team to the target
            </p>

            <input
              type="text"
              placeholder="Type your clue..."
              value={clue}
              onChange={(e) => setClue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmitClue()}
              maxLength={50}
              className="w-full max-w-xs mx-auto shrink-0 px-4 py-4 rounded-2xl bg-bg-elevated text-text-primary text-center text-2xl font-bold placeholder:text-text-secondary/50 placeholder:font-normal placeholder:text-lg outline-none focus:ring-2 focus:ring-accent"
              autoFocus
            />

            <button
              onClick={handleSubmitClue}
              disabled={!clue.trim()}
              className="w-full max-w-xs mx-auto shrink-0 py-4 rounded-3xl bg-accent text-bg-primary font-bold text-lg uppercase tracking-wider disabled:opacity-30 active:scale-95 transition-all"
            >
              Submit Clue
            </button>
          </div>
        )}

        {phase === 'guess' && (
          <div className="h-full w-full flex flex-col items-center px-6 pt-3 pb-4">
            <div className="text-center shrink-0">
              <p className="text-text-secondary text-xs uppercase tracking-wider">
                {clueGiver?.name}&apos;s clue
              </p>
              <p className="text-[clamp(38px,11vw,56px)] font-black uppercase leading-none mt-1">{submittedClue}</p>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center">
              <Dial
                className="w-full max-w-[430px] mx-auto"
                angle={needleAngle}
                targetAngle={targetAngle}
                onAngleChange={setNeedleAngle}
                draggable={!isReady}
                revealed={false}
                spectrumLeft={spectrum.left}
                spectrumRight={spectrum.right}
              />
            </div>

            <div className="shrink-0 flex flex-col items-center gap-2 w-full max-w-xs mx-auto">
              <p className="text-text-secondary text-sm text-center">
                {isReady ? "You're ready! Waiting for consensus..." : 'Drag the needle, then lock in'}
              </p>
              <div className="w-full flex items-center gap-3">
                <span className="min-w-14 text-center px-3 py-2 rounded-full border border-white/30 text-white/90 text-lg font-bold">
                  {isReady ? '2/2' : '1/2'}
                </span>
                <button
                  onClick={handleReady}
                  disabled={isReady}
                  className={`flex-1 py-3 rounded-3xl font-black text-2xl uppercase tracking-wide active:scale-95 transition-all ${
                    isReady
                      ? 'bg-bg-elevated text-text-secondary'
                      : 'bg-accent text-bg-primary'
                  }`}
                >
                  {isReady ? 'Locked In' : "I'm Ready"}
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'opposing' && (
          <div className="h-full w-full flex flex-col items-center px-6 pt-3 pb-4">
            <div className="text-center shrink-0">
              <p className="text-text-secondary text-sm uppercase tracking-wider">Clue</p>
              <p className="text-5xl font-black uppercase leading-none mt-1">{submittedClue}</p>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center">
              <Dial
                className="w-full max-w-[430px] mx-auto"
                angle={needleAngle}
                targetAngle={targetAngle}
                onAngleChange={() => {}}
                draggable={false}
                revealed={false}
                spectrumLeft={spectrum.left}
                spectrumRight={spectrum.right}
              />
            </div>

            <p className="text-text-secondary text-sm text-center shrink-0">
              Team {activeTeam === 1 ? 2 : 1}: Is the target to the LEFT or RIGHT of their guess?
            </p>

            <div className="shrink-0 flex gap-3 w-full max-w-xs mx-auto mt-2">
              <button
                onClick={() => handleOpposingGuess('left')}
                className="flex-1 py-2.5 rounded-3xl bg-bg-elevated text-text-primary font-bold text-2xl uppercase tracking-wider active:scale-95 transition-transform border border-white/10"
              >
                &#8592; Left
              </button>
              <button
                onClick={() => handleOpposingGuess('right')}
                className="flex-1 py-2.5 rounded-3xl bg-bg-elevated text-text-primary font-bold text-2xl uppercase tracking-wider active:scale-95 transition-transform border border-white/10"
              >
                Right &#8594;
              </button>
            </div>
          </div>
        )}

        {phase === 'reveal' && (
          <div className="h-full w-full flex flex-col items-center px-6 pt-3 pb-4">
            <div className="text-center shrink-0">
              <p className="text-text-secondary text-xs uppercase tracking-wider">
                Clue: <span className="text-text-primary font-bold">{submittedClue}</span>
              </p>
            </div>

            <div className="shrink-0 w-full">
              <Dial
                className="w-full max-w-[430px] mx-auto"
                angle={needleAngle}
                targetAngle={targetAngle}
                onAngleChange={() => {}}
                draggable={false}
                revealed={revealed}
                spectrumLeft={spectrum.left}
                spectrumRight={spectrum.right}
              />
            </div>

            <div className="text-center shrink-0">
              <p
                className="text-4xl font-black"
                style={{
                  color: scoreColors[roundScore],
                  animation: 'scorePopIn 0.5s ease-out 0.8s both',
                }}
              >
                {scoreLabels[roundScore]}
              </p>
              <p
                className="text-3xl font-bold mt-1"
                style={{ animation: 'scorePopIn 0.5s ease-out 1.0s both' }}
              >
                +{roundScore} points
              </p>
              {opposingBonus > 0 && (
                <p className="text-text-secondary text-sm mt-1">
                  Team {activeTeam === 1 ? 2 : 1} gets +1 bonus (guessed {opposingChoice} correctly)
                </p>
              )}
            </div>

            <div className="flex gap-8 text-center justify-center mt-1 shrink-0">
              <div>
                <p className="text-text-secondary text-xs uppercase">Team 1</p>
                <p className="text-3xl font-bold">{team1Score}</p>
              </div>
              <div>
                <p className="text-text-secondary text-xs uppercase">Team 2</p>
                <p className="text-3xl font-bold">{team2Score}</p>
              </div>
            </div>

            <button
              onClick={handleNextRound}
              className="w-full max-w-xs mt-2 mx-auto shrink-0 py-3 rounded-3xl bg-accent text-bg-primary font-black text-2xl uppercase tracking-wide active:scale-95 transition-transform"
            >
              {shouldGameEnd(team1Score, team2Score) ? 'Final Score' : 'Next Round'}
            </button>
          </div>
        )}

        {phase === 'final' && (
          <div className="h-full w-full flex flex-col items-center px-6 pt-3 pb-4">
            <p
              className="text-text-secondary text-sm uppercase tracking-wider text-center shrink-0"
              style={{ animation: 'fadeSlideUp 0.5s ease-out both' }}
            >
              Final Score
            </p>
            <p
              className="text-5xl font-bold text-center mt-1 shrink-0"
              style={{ animation: 'fadeSlideUp 0.5s ease-out 0.15s both' }}
            >
              {Math.max(team1Score, team2Score)} points
            </p>

            <div className="flex-1 min-h-0 flex items-center" style={{ animation: 'fadeSlideUp 0.6s ease-out 0.3s both' }}>
              <ScoreGauge score={Math.max(team1Score, team2Score)} maxScore={40} />
            </div>

            <div className="flex gap-12 text-center justify-center shrink-0" style={{ animation: 'fadeSlideUp 0.5s ease-out 1.0s both' }}>
              <div className={team1Score >= team2Score ? '' : 'opacity-60'}>
                <p className="text-text-secondary text-xs uppercase tracking-wider">Team 1</p>
                <p className="text-4xl font-bold">{team1Score}</p>
              </div>
              <div className={team2Score >= team1Score ? '' : 'opacity-60'}>
                <p className="text-text-secondary text-xs uppercase tracking-wider">Team 2</p>
                <p className="text-4xl font-bold">{team2Score}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full max-w-xs mx-auto mt-2 shrink-0" style={{ animation: 'fadeSlideUp 0.5s ease-out 1.2s both' }}>
              <button
                onClick={handlePlayAgain}
                className="w-full py-3 rounded-3xl bg-accent text-bg-primary font-black text-2xl uppercase tracking-wide active:scale-95 transition-transform"
              >
                Play Again
              </button>
              <button
                onClick={() => goToPhase('lobby')}
                className="w-full py-3 rounded-3xl bg-transparent text-accent font-black text-xl uppercase tracking-wide border border-white/15 active:scale-95 transition-transform"
              >
                Back To Lobby
              </button>
            </div>
          </div>
        )}
      </main>

      {showEmojiBar && (
        <div className="shrink-0 h-[var(--emoji-bar-h)] pb-2 pt-0.5 z-40">
          <EmojiBar onSend={sendEmoji} />
        </div>
      )}
    </div>
  )
}
