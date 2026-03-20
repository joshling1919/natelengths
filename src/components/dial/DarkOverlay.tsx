import { describeSemicircle, DIAL_RADIUS } from './dialGeometry'

interface DarkOverlayProps {
  visible: boolean
}

export default function DarkOverlay({ visible }: DarkOverlayProps) {
  return (
    <path
      d={describeSemicircle(DIAL_RADIUS - 15)}
      fill="#30305A"
      style={{
        opacity: visible ? 0.88 : 0,
        transition: 'opacity 0.6s ease-out',
        pointerEvents: 'none',
      }}
    />
  )
}
