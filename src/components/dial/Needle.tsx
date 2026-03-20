import { angleToPoint, DIAL_CENTER_X, DIAL_CENTER_Y, HANDLE_RADIUS } from './dialGeometry'

interface NeedleProps {
  angle: number
  draggable: boolean
  onPointerDown?: (e: React.PointerEvent) => void
}

export default function Needle({ angle, draggable, onPointerDown }: NeedleProps) {
  const handlePos = angleToPoint(angle)

  return (
    <g>
      {/* Needle line from center to handle */}
      <line
        x1={DIAL_CENTER_X}
        y1={DIAL_CENTER_Y}
        x2={handlePos.x}
        y2={handlePos.y}
        stroke="#E63946"
        strokeWidth={4}
        strokeLinecap="round"
      />

      {/* Draggable handle circle */}
      <circle
        cx={handlePos.x}
        cy={handlePos.y}
        r={HANDLE_RADIUS}
        fill="#E63946"
        stroke="#FFE1E4"
        strokeWidth={4}
        style={{
          cursor: draggable ? 'grab' : 'default',
          filter: 'drop-shadow(0 0 12px rgba(230, 57, 70, 0.7)) drop-shadow(0 0 4px rgba(255, 107, 107, 0.5))',
        }}
        onPointerDown={draggable ? onPointerDown : undefined}
      />

      {/* Center hub */}
      <circle
        cx={DIAL_CENTER_X}
        cy={DIAL_CENTER_Y}
        r={26}
        fill="#E63946"
        stroke="#A40F2E"
        strokeWidth={2}
      />
    </g>
  )
}
