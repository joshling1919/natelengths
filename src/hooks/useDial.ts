import { useRef, useCallback } from 'react'
import { clientToSvgCoords, pointToAngle } from '../components/dial/dialGeometry'

interface UseDialOptions {
  onAngleChange: (angle: number) => void
  onDragStart?: () => void
  onDragEnd?: () => void
  enabled: boolean
}

export function useDial({ onAngleChange, onDragStart, onDragEnd, enabled }: UseDialOptions) {
  const svgRef = useRef<SVGSVGElement>(null)
  const isDragging = useRef(false)

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled || !svgRef.current) return
      e.preventDefault()
      ;(e.target as Element).setPointerCapture(e.pointerId)
      isDragging.current = true
      onDragStart?.()

      // Immediately update angle to where user touched
      const rect = svgRef.current.getBoundingClientRect()
      const { svgX, svgY } = clientToSvgCoords(e.clientX, e.clientY, rect)
      const angle = pointToAngle(svgX, svgY)
      onAngleChange(angle)
    },
    [enabled, onAngleChange, onDragStart]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging.current || !svgRef.current) return
      e.preventDefault()

      const rect = svgRef.current.getBoundingClientRect()
      const { svgX, svgY } = clientToSvgCoords(e.clientX, e.clientY, rect)
      const angle = pointToAngle(svgX, svgY)
      onAngleChange(angle)
    },
    [onAngleChange]
  )

  const handlePointerUp = useCallback(() => {
    if (isDragging.current) {
      isDragging.current = false
      onDragEnd?.()
    }
  }, [onDragEnd])

  return {
    svgRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  }
}
