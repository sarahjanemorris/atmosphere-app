"use client";

import { EMOJIS } from "@/lib/emojis";

interface StatusPickerProps {
  selected: string | null;
  disabled?: boolean;
  onSelect: (emoji: string) => void;
}

// The emoji grid. Picking one only selects it; StatusComposer shows a preview
// and sets the status once the user confirms.
export function StatusPicker({ selected, disabled, onSelect }: StatusPickerProps) {
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-7">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          onClick={() => onSelect(emoji)}
          disabled={disabled}
          aria-pressed={selected === emoji}
          className={`aspect-square rounded-2xl border-2 text-2xl transition-all duration-200
            ${selected === emoji
              ? "-rotate-3 border-ink bg-gradient-to-b from-pink-300 to-pink-500 shadow-[3px_3px_0_var(--color-ink)]"
              : "border-ink/15 bg-white hover:-translate-y-0.5 hover:rotate-2 hover:border-ink hover:shadow-[3px_3px_0_var(--color-ink)]"
            }
            disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
