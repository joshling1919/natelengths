import { useEffect, useState } from 'react'

const VB_W = 400
const VB_H = 254
const CX = 200
const CY = 214
const OUTER_R = 168
const POINTER_R = 128
const HUB_R = 44
const HANDLE_R = 16

interface Zone {
  label: string
  color: string
  startFrac: number
  endFrac: number
}

const ZONES: Zone[] = [
  { label: 'YIKES', color: '#D84C35', startFrac: 0, endFrac: 0.18 },
  { label: 'OK', color: '#D2942C', startFrac: 0.18, endFrac: 0.38 },
  { label: 'NICE', color: '#CD9AA5', startFrac: 0.38, endFrac: 0.58 },
  { label: 'GOOD', color: '#C9B0B9', startFrac: 0.58, endFrac: 0.78 },
  { label: 'GREAT', color: '#8ABBB8', startFrac: 0.78, endFrac: 1 },
]

function fracToAngle(frac: number): number {
  return Math.PI * (1 - frac)
}

function angleToXY(angle: number, radius: number): { x: number; y: number } {
  return {
    x: CX + radius * Math.cos(angle),
    y: CY - radius * Math.sin(angle),
  }
}

function wedgePath(startFrac: number, endFrac: number, radius: number): string {
  const a1 = fracToAngle(startFrac)
  const a2 = fracToAngle(endFrac)
  const start = angleToXY(a1, radius)
  const end = angleToXY(a2, radius)
  const largeArc = endFrac - startFrac > 0.5 ? 1 : 0

  return [
    `M ${CX} ${CY}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    'Z',
  ].join(' ')
}

interface ScoreGaugeProps {
  score: number
  maxScore: number
}

export default function ScoreGauge({ score, maxScore }: ScoreGaugeProps) {
  const targetFrac = Math.min(1, Math.max(0, maxScore > 0 ? score / maxScore : 0))
  const [animFrac, setAnimFrac] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setAnimFrac(targetFrac), 120)
    return () => clearTimeout(timer)
  }, [targetFrac])

  const pointerAngle = fracToAngle(animFrac)
  const pointerPos = angleToXY(pointerAngle, POINTER_R)

  return (
    <div className="w-full max-w-[360px] mx-auto" style={{ aspectRatio: `${VB_W} / ${VB_H}` }}>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full h-full">
        {ZONES.map((zone) => (
          <path
            key={zone.label}
            d={wedgePath(zone.startFrac, zone.endFrac, OUTER_R)}
            fill={zone.color}
            opacity={0.95}
          />
        ))}

        {ZONES.slice(1).map((zone) => {
          const angle = fracToAngle(zone.startFrac)
          const p = angleToXY(angle, OUTER_R)
          return (
            <line
              key={`split-${zone.label}`}
              x1={CX}
              y1={CY}
              x2={p.x}
              y2={p.y}
              stroke="rgba(0,0,0,0.25)"
              strokeWidth={1.5}
            />
          )
        })}

        {ZONES.map((zone) => {
          const midFrac = (zone.startFrac + zone.endFrac) / 2
          const angle = fracToAngle(midFrac)
          const pos = angleToXY(angle, OUTER_R - 48)
          return (
            <text
              key={`label-${zone.label}`}
              x={pos.x}
              y={pos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(24,28,48,0.72)"
              fontSize="13"
              fontWeight="700"
              letterSpacing="0.03em"
            >
              {zone.label}
            </text>
          )
        })}

        <line
          x1={CX}
          y1={CY}
          x2={pointerPos.x}
          y2={pointerPos.y}
          stroke="#D62145"
          strokeWidth={10}
          strokeLinecap="round"
          style={{
            transition: 'x2 1.15s cubic-bezier(0.34, 1.56, 0.64, 1), y2 1.15s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />

        <circle
          cx={pointerPos.x}
          cy={pointerPos.y}
          r={HANDLE_R}
          fill="#D62145"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth={3}
          style={{
            transition: 'cx 1.15s cubic-bezier(0.34, 1.56, 0.64, 1), cy 1.15s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />

        <circle cx={CX} cy={CY} r={HUB_R} fill="#D62145" />
        <text
          x={CX}
          y={CY}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(255,255,255,0.88)"
          fontSize="28"
          fontWeight="800"
        >
          {score}
        </text>
      </svg>
    </div>
  )
}
