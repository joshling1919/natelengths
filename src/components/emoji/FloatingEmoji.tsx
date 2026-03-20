interface FloatingEmojiProps {
  emoji: string
  x: number
  duration: number
  onDone: () => void
}

export default function FloatingEmoji({ emoji, x, duration, onDone }: FloatingEmojiProps) {
  return (
    <span
      className="fixed pointer-events-none text-2xl z-50"
      style={{
        left: `${x}%`,
        bottom: '15%',
        animation: `emojiFloat ${duration}s ease-out forwards`,
      }}
      onAnimationEnd={onDone}
    >
      {emoji}
    </span>
  )
}
