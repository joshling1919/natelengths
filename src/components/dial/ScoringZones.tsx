import { describeWedge, DIAL_RADIUS } from './dialGeometry'

/**
 * Decorative colored bands visible behind the dark overlay.
 * These give a hint of the scoring zones without revealing the target.
 * On reveal, the dark overlay fades and these become visible.
 */

const ZONE_COLORS = [
  { startPct: 0, endPct: 0.25, color: '#C0392B' },
  { startPct: 0.25, endPct: 0.5, color: '#E8532F' },
  { startPct: 0.5, endPct: 0.75, color: '#FF8C00' },
  { startPct: 0.75, endPct: 1.0, color: '#FFD700' },
]

export default function ScoringZones() {
  const innerRadius = 0
  const outerRadius = DIAL_RADIUS - 14

  return (
    <g opacity={0.46}>
      {ZONE_COLORS.map((zone, i) => (
        <path
          key={i}
          d={describeWedge(
            zone.startPct * 180,
            zone.endPct * 180,
            innerRadius,
            outerRadius
          )}
          fill={zone.color}
        />
      ))}
    </g>
  )
}
