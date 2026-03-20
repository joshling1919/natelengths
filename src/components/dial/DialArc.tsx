import { describeArc, DIAL_RADIUS } from './dialGeometry'

const ARC_COLORS = [
  { offset: 0, color: '#C0392B' },
  { offset: 0.25, color: '#E8532F' },
  { offset: 0.5, color: '#F4A623' },
  { offset: 0.75, color: '#F7D94E' },
  { offset: 1, color: '#E85D3A' },
]

interface DialArcProps {
  gradientId: string
}

export default function DialArc({ gradientId }: DialArcProps) {
  const arcThickness = 30

  return (
    <g>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="50%" x2="100%" y2="50%">
          {ARC_COLORS.map(({ offset, color }) => (
            <stop key={offset} offset={`${offset * 100}%`} stopColor={color} />
          ))}
        </linearGradient>
      </defs>

      {/* Arc band */}
      <path
        d={describeArc(180, 0, DIAL_RADIUS)}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={arcThickness}
        strokeLinecap="butt"
      />
    </g>
  )
}
