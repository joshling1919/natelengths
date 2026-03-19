import FloatingEmoji from './FloatingEmoji'

export interface FloatingEmojiData {
  id: string
  emoji: string
  x: number
  duration: number
}

interface EmojiOverlayProps {
  emojis: FloatingEmojiData[]
  onRemove: (id: string) => void
}

export default function EmojiOverlay({ emojis, onRemove }: EmojiOverlayProps) {
  return (
    <>
      {emojis.map((e) => (
        <FloatingEmoji
          key={e.id}
          emoji={e.emoji}
          x={e.x}
          duration={e.duration}
          onDone={() => onRemove(e.id)}
        />
      ))}
    </>
  )
}
