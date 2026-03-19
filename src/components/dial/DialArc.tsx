import { describeArc, DIAL_RADIUS } from './dialGeometry'

const ARC_COLORS = [
  { offset: 0, color: '#C0392B' },
  { offset: 0.25, color: '#E8532F' },
  { offset: 0.5, color: '#F4A623' },
  { offset: 0.75, color: '#F7D94E' },
  { offset: 1, color: '#E85D3A' },
]

export default function DialArc() {
  const arcThickness = 22

  return (
    <g>
      <defs>
        <linearGradient id="arcGradient" x1="0%" y1="50%" x2="100%" y2="50%">
          {ARC_COLORS.map(({ offset, color }) => (
            <stop key={offset} offset={`${offset * 100}%`} stopColor={color} />
          ))}
        </linearGradient>
      </defs>

      {/* Outer arc band */}
      <path
        d={describeArc(180, 0, DIAL_RADIUS)}
        fill="none"
        stroke="url(#arcGradient)"
        strokeWidth={arcThickness}
        strokeLinecap="round"
      />

      {/* Inner arc band (slightly thinner, slightly darker) */}
      <path
        d={describeArc(180, 0, DIAL_RADIUS - arcThickness)}
        fill="none"
        stroke="url(#arcGradient)"
        strokeWidth={arcThickness * 0.6}
        strokeLinecap="round"
        opacity={0.3}
      />
    </g>
  )
}
