import { REACTION_EMOJIS } from '../../lib/constants'

interface EmojiBarProps {
  onSend: (emoji: string) => void
}

export default function EmojiBar({ onSend }: EmojiBarProps) {
  return (
    <div className="flex gap-1 justify-center flex-wrap px-2">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          onClick={() => onSend(emoji)}
          className="text-2xl p-1.5 rounded-lg active:scale-125 transition-transform"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}
