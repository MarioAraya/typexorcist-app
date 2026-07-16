import { useState } from "preact/hooks";
import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import texts from "../data/texts.json";
import { addCustomTexts, loadCustomTexts, MAX_CHARS } from "../lib/custom-texts";

interface TextSelectProps {
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
  onOpenSettings: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  verse: "Game: The Textorcist",
  biblico: "Versículos Bíblicos",
  dev: "Dev Corporate World",
  chileno: "Dichos Chilenos",
  global: "Dichos Globales",
};

const CATEGORY_LINKS: Record<string, string> = {
  verse: "https://store.steampowered.com/app/940680/The_Textorcist_The_Story_of_Ray_Bibbia/",
};

const staticEntries = texts as TextEntry[];

function BossList({
  entries,
  progress,
  onSelect,
}: {
  entries: TextEntry[];
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
}) {
  return (
    <ul class="boss-list">
      {entries.map((entry) => {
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
  );
}

export function TextSelect({ progress, onSelect, onOpenSettings }: TextSelectProps) {
  const [customTexts, setCustomTexts] = useState<TextEntry[]>(() => loadCustomTexts());
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const categories = [...new Set(staticEntries.map((e) => e.category ?? "verse"))];
  const grouped = categories.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] ?? cat,
    entries: staticEntries.filter((e) => (e.category ?? "verse") === cat),
  }));

  function handleSave() {
    if (!draft.trim()) return;
    setCustomTexts(addCustomTexts(draft));
    setDraft("");
    setModalOpen(false);
  }

  return (
    <div class="text-select">
      <button
        class="btn btn-ghost settings-btn"
        type="button"
        onClick={onOpenSettings}
        aria-label="Configuración"
        title="Configuración"
      >
        ⚙
      </button>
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
            <BossList entries={group} progress={progress} onSelect={onSelect} />
          </section>
        ))}
        <section class="text-section">
          <h2 class="section-label section-label-row">
            <span>Mis Textos</span>
            <button class="btn-add-text" type="button" onClick={() => setModalOpen(true)}>
              + agregar
            </button>
          </h2>
          {customTexts.length > 0 && (
            <BossList entries={customTexts} progress={progress} onSelect={onSelect} />
          )}
        </section>
      </div>

      {modalOpen && (
        <div class="modal-overlay" onClick={() => setModalOpen(false)}>
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Agregar textos</h3>
            <p class="modal-hint">
              Pega uno o varios textos. Separa cada texto con una línea en blanco (Enter
              doble). Máximo {MAX_CHARS} caracteres por texto.
            </p>
            <textarea
              value={draft}
              onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
              rows={8}
              placeholder="Escribe o pega tu texto aquí..."
              autoFocus
            />
            <div class="modal-actions">
              <button class="btn" type="button" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button class="btn btn-primary" type="button" onClick={handleSave}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
