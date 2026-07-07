import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import texts from "../data/texts.json";

interface TextSelectProps {
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  verse: "Game: The Textorcist",
  biblico: "Versículos Bíblicos",
  dev: "Dev Corporate World",
  chileno: "Dichos Chilenos",
  aleman: "Dichos Alemanes",
  global: "Dichos Globales",
};

const CATEGORY_LINKS: Record<string, string> = {
  verse: "https://store.steampowered.com/app/940680/The_Textorcist_The_Story_of_Ray_Bibbia/",
};

const entries = texts as TextEntry[];

const categories = [...new Set(entries.map((e) => e.category ?? "verse"))];
const grouped = categories.map((cat) => ({
  category: cat,
  label: CATEGORY_LABELS[cat] ?? cat,
  entries: entries.filter((e) => (e.category ?? "verse") === cat),
}));

export function TextSelect({ progress, onSelect }: TextSelectProps) {
  return (
    <div class="text-select">
      <header class="select-header">
        <h1 class="title">Touch-typing-training</h1>
        <p class="subtitle">Pick a text. Start typing.</p>
      </header>
      <div class="sections-grid">
      {grouped.map(({ category, label, entries: group }) => (
        <section key={category} class="text-section">
          <h2 class="section-label">
            {CATEGORY_LINKS[category] ? (
              <a href={CATEGORY_LINKS[category]} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ) : (
              label
            )}
          </h2>
          <ul class="boss-list">
            {group.map((entry) => {
              const done = progress[entry.id];
              return (
                <li key={entry.id}>
                  <button
                    class={`boss-item${done ? " boss-item--done" : ""}`}
                    type="button"
                    onClick={() => onSelect(entry)}
                  >
                    <span class="boss-order">{String(entry.order).padStart(2, "0")}</span>
                    <span class="boss-name">{entry.boss}</span>
                    {done ? (
                      <span class="boss-progress">
                        <span class="boss-wpm">{done.wpm} wpm</span>
                        <span class="boss-acc">{done.accuracy}%</span>
                      </span>
                    ) : (
                      <span class="boss-count">{entry.characterCount} chars</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      </div>
    </div>
  );
}
