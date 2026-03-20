import { REACTION_EMOJIS } from '../../lib/constants'

interface EmojiBarProps {
  onSend: (emoji: string) => void
}

export default function EmojiBar({ onSend }: EmojiBarProps) {
  return (
    <div className="w-full max-w-md mx-auto px-2">
      <div className="flex items-center justify-center gap-0.5 flex-nowrap overflow-x-auto pb-1">
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            onClick={() => onSend(emoji)}
            className="text-xl p-1 rounded-lg active:scale-125 transition-transform"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  )
}
