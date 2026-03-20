import { describeWedge, DIAL_RADIUS } from './dialGeometry'

interface TargetWedgeProps {
  targetAngle: number
  revealed: boolean
}

// Scoring zone widths (in degrees from target center, each side)
// Must match SCORING_BANDS thresholds in constants.ts: threshold * 180 = halfWidth
const ZONES = [
  { name: 'near', halfWidth: 21.6, color: '#C0392B', opacity: 0.7 },     // 12% of 180
  { name: 'good', halfWidth: 14.4, color: '#E8532F', opacity: 0.8 },     // 8% of 180
  { name: 'close', halfWidth: 9, color: '#FF8C00', opacity: 0.9 },       // 5% of 180
  { name: 'bullseye', halfWidth: 3.6, color: '#FFD700', opacity: 1 },    // 2% of 180
]

export default function TargetWedge({ targetAngle, revealed }: TargetWedgeProps) {
  return (
    <g
      style={{
        opacity: revealed ? 1 : 0,
        transition: 'opacity 0.6s ease-out',
      }}
    >
      {ZONES.map((zone, i) => {
        const startAngle = Math.max(0, targetAngle - zone.halfWidth)
        const endAngle = Math.min(180, targetAngle + zone.halfWidth)

        return (
          <path
            key={zone.name}
            d={describeWedge(startAngle, endAngle, 0, DIAL_RADIUS - 14)}
            fill={zone.color}
            opacity={zone.opacity}
            style={{
              transition: `opacity 0.4s ease-out ${i * 0.1}s`,
              opacity: revealed ? zone.opacity : 0,
            }}
          />
        )
      })}
    </g>
  )
}
