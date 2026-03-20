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
  className?: string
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
  className,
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
    <div className={`w-full flex flex-col items-center ${className ?? ''}`.trim()}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${DIAL_VIEWBOX_WIDTH} ${DIAL_VIEWBOX_HEIGHT}`}
        className="w-full h-auto max-h-full"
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
        </g>

        {/* Needle + draggable handle (outside clip so center hub isn't clipped) */}
        <Needle
          angle={angle}
          draggable={draggable}
          onPointerDown={handlePointerDown}
        />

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
      <div className="flex justify-between items-start w-full px-5 mt-2">
        <div className="w-[43%] text-left">
          <span className="block text-white/85 text-xl leading-none">&#8592;</span>
          <span className="text-text-primary/85 text-[15px] font-semibold leading-tight break-words">
            {spectrumLeft}
          </span>
        </div>
        <div className="w-[43%] text-right">
          <span className="block text-white/85 text-xl leading-none">&#8594;</span>
          <span className="text-text-primary/85 text-[15px] font-semibold leading-tight break-words">
            {spectrumRight}
          </span>
        </div>
      </div>
    </div>
  )
}
