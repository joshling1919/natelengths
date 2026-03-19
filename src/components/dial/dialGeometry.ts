/**
 * All geometry math for the semicircular dial.
 * Angles are in degrees: 0 = right edge, 180 = left edge.
 * The semicircle center is at the bottom-center of the dial area.
 */

export const DIAL_VIEWBOX_WIDTH = 400
export const DIAL_VIEWBOX_HEIGHT = 220
export const DIAL_CENTER_X = 200
export const DIAL_CENTER_Y = 200
export const DIAL_RADIUS = 170
export const HANDLE_RADIUS = 16

/**
 * Convert a touch/mouse position (in SVG viewBox coordinates) to an angle
 * on the semicircle. Returns degrees: 0 = right, 180 = left.
 */
export function pointToAngle(svgX: number, svgY: number): number {
  const dx = svgX - DIAL_CENTER_X
  const dy = DIAL_CENTER_Y - svgY // flip Y (SVG Y goes down, math Y goes up)

  let angleRad = Math.atan2(dy, dx)

  // If touch is below the center line, clamp to nearest edge
  if (angleRad < 0) {
    angleRad = dx >= 0 ? 0 : Math.PI
  }

  const angleDeg = (angleRad * 180) / Math.PI
  return Math.max(0, Math.min(180, angleDeg))
}

/**
 * Convert a client (screen) position to SVG viewBox coordinates.
 */
export function clientToSvgCoords(
  clientX: number,
  clientY: number,
  svgRect: DOMRect
): { svgX: number; svgY: number } {
  return {
    svgX: ((clientX - svgRect.left) / svgRect.width) * DIAL_VIEWBOX_WIDTH,
    svgY: ((clientY - svgRect.top) / svgRect.height) * DIAL_VIEWBOX_HEIGHT,
  }
}

/**
 * Convert an angle (degrees) to a point on the arc.
 */
export function angleToPoint(angleDeg: number): { x: number; y: number } {
  const angleRad = (angleDeg * Math.PI) / 180
  return {
    x: DIAL_CENTER_X + DIAL_RADIUS * Math.cos(angleRad),
    y: DIAL_CENTER_Y - DIAL_RADIUS * Math.sin(angleRad),
  }
}

/**
 * Convert an angle to a point at a specific radius from center.
 */
export function angleToPointAtRadius(angleDeg: number, radius: number): { x: number; y: number } {
  const angleRad = (angleDeg * Math.PI) / 180
  return {
    x: DIAL_CENTER_X + radius * Math.cos(angleRad),
    y: DIAL_CENTER_Y - radius * Math.sin(angleRad),
  }
}

/**
 * Generate an SVG arc path from startAngle to endAngle at given radius.
 * Arc goes counterclockwise (left to right on the semicircle).
 */
export function describeArc(
  startAngle: number,
  endAngle: number,
  radius: number
): string {
  const start = angleToPointAtRadius(startAngle, radius)
  const end = angleToPointAtRadius(endAngle, radius)
  const sweep = endAngle - startAngle
  const largeArc = sweep > 180 ? 1 : 0

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`
}

/**
 * Generate a wedge (pie-slice) path from startAngle to endAngle.
 * Goes from center outward. For annular wedges, use describeAnnularWedge.
 */
export function describeWedge(
  startAngle: number,
  endAngle: number,
  innerRadius: number,
  outerRadius: number
): string {
  const outerStart = angleToPointAtRadius(startAngle, outerRadius)
  const outerEnd = angleToPointAtRadius(endAngle, outerRadius)
  const innerStart = angleToPointAtRadius(startAngle, innerRadius)
  const innerEnd = angleToPointAtRadius(endAngle, innerRadius)

  const sweep = endAngle - startAngle
  const largeArc = sweep > 180 ? 1 : 0

  if (innerRadius === 0) {
    return [
      `M ${DIAL_CENTER_X} ${DIAL_CENTER_Y}`,
      `L ${outerStart.x} ${outerStart.y}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
      'Z',
    ].join(' ')
  }

  return [
    `M ${innerStart.x} ${innerStart.y}`,
    `L ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 1 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ')
}

/**
 * Generate the full semicircle path (for backgrounds/covers).
 */
export function describeSemicircle(radius: number): string {
  const left = angleToPointAtRadius(180, radius)
  const right = angleToPointAtRadius(0, radius)

  return [
    `M ${left.x} ${left.y}`,
    `A ${radius} ${radius} 0 1 1 ${right.x} ${right.y}`,
    `L ${DIAL_CENTER_X} ${DIAL_CENTER_Y}`,
    'Z',
  ].join(' ')
}
