"use client";

export const EMOJIS = ["👍", "👎", "💙", "🔥", "😆", "😢", "🤔", "😴", "🎉", "🤩", "😭", "🥳", "😤", "💀", "✨", "👀", "🙏", "📚", "💻", "🍕", "🌴"];

interface StatusPickerProps {
  selected: string | null;
  disabled?: boolean;
  onSelect: (emoji: string) => void;
}

// The emoji grid. Picking one only selects it; StatusComposer shows a preview
// and sets the status once the user confirms.
export function StatusPicker({ selected, disabled, onSelect }: StatusPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          onClick={() => onSelect(emoji)}
          disabled={disabled}
          aria-pressed={selected === emoji}
          className={`text-2xl p-2 rounded-lg transition-all
            ${selected === emoji
              ? "bg-blue-100 dark:bg-blue-900 ring-2 ring-blue-500"
              : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }
            disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
