import type { TextEntry } from "../lib/types";
import texts from "../data/texts.json";

interface TextSelectProps {
  onSelect: (entry: TextEntry) => void;
}

const entries = texts as TextEntry[];

export function TextSelect({ onSelect }: TextSelectProps) {
  return (
    <div class="text-select">
      <header class="select-header">
        <h1 class="title">The Textorcist</h1>
        <p class="subtitle">Type the exorcism. Pick a verse.</p>
      </header>
      <ul class="boss-list">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              class="boss-item"
              type="button"
              onClick={() => onSelect(entry)}
            >
              <span class="boss-order">{String(entry.order).padStart(2, "0")}</span>
              <span class="boss-name">{entry.boss}</span>
              <span class="boss-count">{entry.characterCount} chars</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
