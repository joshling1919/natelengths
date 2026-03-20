import { useEffect, useState } from 'react'

/**
 * Semicircular score gauge for the Final Score screen.
 *
 * Divided into 4 colored angular zones (NOPE, OK, GOOD, GREAT)
 * with a red indicator circle that animates along the arc from 0
 * to the score position on mount.
 */

// --- geometry constants ---
const PAD = 30
const VB_W = 400 + PAD * 2
const VB_H = 230 + PAD
const CX = 200 + PAD
const CY = 210 + PAD
const RADIUS = 170
const ARC_WIDTH = 38
const INDICATOR_R = 20

// Zone definitions: each zone spans a portion of the 0-180 degree arc.
// 0 degrees = left edge (180 in math), 180 degrees = right edge (0 in math).
// In our SVG the semicircle goes from left to right.
interface Zone {
  label: string
  color: string
  startFrac: number // fraction of arc [0,1]
  endFrac: number
}

const ZONES: Zone[] = [
  { label: 'NOPE', color: '#E63946', startFrac: 0, endFrac: 0.25 },
  { label: 'OK', color: '#F4A623', startFrac: 0.25, endFrac: 0.5 },
  { label: 'GOOD', color: '#4CAF50', startFrac: 0.5, endFrac: 0.75 },
  { label: 'GREAT', color: '#00BCD4', startFrac: 0.75, endFrac: 1 },
]

/** Convert a fraction [0,1] along the arc to an angle in radians.
 *  0 = left edge (pi), 1 = right edge (0). Arc sweeps from pi down to 0.
 */
function fracToAngle(frac: number): number {
  return Math.PI * (1 - frac)
}

/** Convert an angle (radians) to an SVG point on the arc. */
function angleToXY(angle: number, r: number = RADIUS): { x: number; y: number } {
  return {
    x: CX + r * Math.cos(angle),
    y: CY - r * Math.sin(angle),
  }
}

/** Build an SVG arc path between two fractions at a given radius. */
function arcPath(startFrac: number, endFrac: number, r: number): string {
  const a1 = fracToAngle(startFrac)
  const a2 = fracToAngle(endFrac)
  const p1 = angleToXY(a1, r)
  const p2 = angleToXY(a2, r)
  const sweep = endFrac - startFrac
  const largeArc = sweep > 0.5 ? 1 : 0
  // Sweep flag 1 = clockwise in SVG coords (which is left-to-right for our semicircle)
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${largeArc} 1 ${p2.x} ${p2.y}`
}

/** Build an annular wedge (filled arc sector) between two fractions. */
function wedgePath(startFrac: number, endFrac: number, innerR: number, outerR: number): string {
  const a1 = fracToAngle(startFrac)
  const a2 = fracToAngle(endFrac)
  const outerStart = angleToXY(a1, outerR)
  const outerEnd = angleToXY(a2, outerR)
  const innerStart = angleToXY(a1, innerR)
  const innerEnd = angleToXY(a2, innerR)
  const sweep = endFrac - startFrac
  const largeArc = sweep > 0.5 ? 1 : 0

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
}

interface ScoreGaugeProps {
  score: number
  maxScore: number
}

export default function ScoreGauge({ score, maxScore }: ScoreGaugeProps) {
  // Clamp the score fraction to [0,1]
  const targetFrac = Math.min(1, Math.max(0, maxScore > 0 ? score / maxScore : 0))

  // Animate the indicator from 0 to its target position
  const [animFrac, setAnimFrac] = useState(0)

  useEffect(() => {
    // Small delay so the initial render paints at 0, then transition fires
    const timer = setTimeout(() => {
      setAnimFrac(targetFrac)
    }, 100)
    return () => clearTimeout(timer)
  }, [targetFrac])

  const indicatorAngle = fracToAngle(animFrac)
  const indicatorPos = angleToXY(indicatorAngle, RADIUS)

  const innerR = RADIUS - ARC_WIDTH / 2
  const outerR = RADIUS + ARC_WIDTH / 2

  return (
    <div className="w-full max-w-sm mx-auto" style={{ aspectRatio: `${VB_W} / ${VB_H}` }}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="w-full h-full"
        style={{ overflow: 'visible' }}
      >
        {/* Zone fills (annular wedges) */}
        {ZONES.map((zone) => (
          <path
            key={zone.label}
            d={wedgePath(zone.startFrac, zone.endFrac, innerR, outerR)}
            fill={zone.color}
            opacity={0.85}
          />
        ))}

        {/* Thin dark separators between zones */}
        {ZONES.slice(1).map((zone) => {
          const angle = fracToAngle(zone.startFrac)
          const p1 = angleToXY(angle, innerR)
          const p2 = angleToXY(angle, outerR)
          return (
            <line
              key={`sep-${zone.label}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#1a1a2e"
              strokeWidth={2}
            />
          )
        })}

        {/* Zone labels */}
        {ZONES.map((zone) => {
          const midFrac = (zone.startFrac + zone.endFrac) / 2
          const labelAngle = fracToAngle(midFrac)
          // Place labels above the outer edge of the arc
          const labelPos = angleToXY(labelAngle, outerR + 18)
          return (
            <text
              key={`label-${zone.label}`}
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(255,255,255,0.7)"
              fontSize="11"
              fontWeight="700"
              letterSpacing="0.05em"
            >
              {zone.label}
            </text>
          )
        })}

        {/* Baseline (flat bottom of the semicircle) */}
        <line
          x1={CX - RADIUS - ARC_WIDTH / 2}
          y1={CY}
          x2={CX + RADIUS + ARC_WIDTH / 2}
          y2={CY}
          stroke="#1a1a2e"
          strokeWidth={3}
        />

        {/* Inner faint arc for depth */}
        <path
          d={arcPath(0, 1, innerR)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={1}
        />

        {/* Indicator circle with CSS transition animation */}
        <circle
          cx={indicatorPos.x}
          cy={indicatorPos.y}
          r={INDICATOR_R}
          fill="#E63946"
          stroke="#fff"
          strokeWidth={3}
          style={{
            transition: 'cx 1.2s cubic-bezier(0.34, 1.56, 0.64, 1), cy 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
            filter: 'drop-shadow(0 2px 6px rgba(230, 57, 70, 0.5))',
          }}
        />

        {/* Score number inside indicator */}
        <text
          x={indicatorPos.x}
          y={indicatorPos.y}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#fff"
          fontSize="14"
          fontWeight="800"
          style={{
            transition: 'x 1.2s cubic-bezier(0.34, 1.56, 0.64, 1), y 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          {score}
        </text>
      </svg>
    </div>
  )
}
