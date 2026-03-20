import { describeWedge, DIAL_RADIUS } from './dialGeometry'

interface TargetWedgeProps {
  targetAngle: number
  revealed: boolean
}

// Scoring zone widths (in degrees from target center, each side)
const ZONES = [
  { name: 'near', halfWidth: 63, color: '#C0392B', opacity: 0.7 },     // 35% of 180
  { name: 'good', halfWidth: 45, color: '#E8532F', opacity: 0.8 },     // 25% of 180
  { name: 'close', halfWidth: 27, color: '#FF8C00', opacity: 0.9 },    // 15% of 180
  { name: 'bullseye', halfWidth: 9, color: '#FFD700', opacity: 1 },    // 5% of 180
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
            d={describeWedge(startAngle, endAngle, 0, DIAL_RADIUS - 15)}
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
