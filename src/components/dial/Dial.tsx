import { useId } from 'react'
import { DIAL_VIEWBOX_WIDTH, DIAL_VIEWBOX_HEIGHT, DIAL_CENTER_X, DIAL_CENTER_Y, DIAL_RADIUS } from './dialGeometry'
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
  const instanceId = useId()
  const clipId = `dialClip-${instanceId}`
  const gradientId = `arcGradient-${instanceId}`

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
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Clip to semicircle so arc stroke doesn't extend past baseline */}
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={0} width={DIAL_VIEWBOX_WIDTH} height={DIAL_CENTER_Y} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
        {/* Background scoring zones (faint, decorative) */}
        <ScoringZones />

        {/* Target wedge (hidden until reveal) */}
        <TargetWedge targetAngle={targetAngle} revealed={revealed} />

        {/* Dark overlay that hides the target during guessing */}
        <DarkOverlay visible={!revealed} />

        {/* Decorative gradient arc */}
        <DialArc gradientId={gradientId} />

        {/* Needle + draggable handle */}
        <Needle
          angle={angle}
          draggable={draggable}
          onPointerDown={handlePointerDown}
        />
        </g>

        {/* Center baseline (outside clip so it renders on top) */}
        <line
          x1={DIAL_CENTER_X - DIAL_RADIUS}
          y1={DIAL_CENTER_Y}
          x2={DIAL_CENTER_X + DIAL_RADIUS}
          y2={DIAL_CENTER_Y}
          stroke="#2d2d4a"
          strokeWidth={2}
        />
      </svg>

      {/* Spectrum labels */}
      <div className="flex justify-between w-full px-6 mt-2">
        <span className="text-text-secondary text-xs font-medium max-w-[45%] text-left leading-tight break-words">
          {spectrumLeft}
        </span>
        <span className="text-text-secondary text-xs font-medium max-w-[45%] text-right leading-tight break-words">
          {spectrumRight}
        </span>
      </div>
    </div>
  )
}
