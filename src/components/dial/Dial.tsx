import { DIAL_VIEWBOX_WIDTH, DIAL_VIEWBOX_HEIGHT, DIAL_CENTER_X, DIAL_CENTER_Y } from './dialGeometry'
import { useDial } from '../../hooks/useDial'
import DialArc from './DialArc'
import ScoringZones from './ScoringZones'
import DarkOverlay from './DarkOverlay'
import TargetWedge from './TargetWedge'
import Needle from './Needle'

interface DialProps {
  angle: number
  targetAngle: number
  onAngleChange: (angle: number) => void
  onDragStart?: () => void
  onDragEnd?: () => void
  draggable: boolean
  revealed: boolean
  spectrumLeft: string
  spectrumRight: string
}

export default function Dial({
  angle,
  targetAngle,
  onAngleChange,
  onDragStart,
  onDragEnd,
  draggable,
  revealed,
  spectrumLeft,
  spectrumRight,
}: DialProps) {
  const { svgRef, handlePointerDown, handlePointerMove, handlePointerUp } = useDial({
    onAngleChange,
    onDragStart,
    onDragEnd,
    enabled: draggable,
  })

  return (
    <div className="w-full flex flex-col items-center">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${DIAL_VIEWBOX_WIDTH} ${DIAL_VIEWBOX_HEIGHT}`}
        width="100%"
        preserveAspectRatio="xMidYMax meet"
        style={{
          touchAction: 'none',
          maxWidth: '500px',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Background scoring zones (faint, decorative) */}
        <ScoringZones />

        {/* Target wedge (hidden until reveal) */}
        <TargetWedge targetAngle={targetAngle} revealed={revealed} />

        {/* Dark overlay that hides the target during guessing */}
        <DarkOverlay visible={!revealed} />

        {/* Decorative gradient arc */}
        <DialArc />

        {/* Needle + draggable handle */}
        <Needle
          angle={angle}
          draggable={draggable}
          onPointerDown={handlePointerDown}
        />

        {/* Center baseline */}
        <line
          x1={DIAL_CENTER_X - 180}
          y1={DIAL_CENTER_Y}
          x2={DIAL_CENTER_X + 180}
          y2={DIAL_CENTER_Y}
          stroke="#2d2d4a"
          strokeWidth={2}
        />
      </svg>

      {/* Spectrum labels */}
      <div className="flex justify-between w-full px-4 mt-2" style={{ maxWidth: '500px' }}>
        <span className="text-text-secondary text-sm font-medium max-w-[40%] text-left">
          {spectrumLeft}
        </span>
        <span className="text-text-secondary text-sm font-medium max-w-[40%] text-right">
          {spectrumRight}
        </span>
      </div>
    </div>
  )
}
