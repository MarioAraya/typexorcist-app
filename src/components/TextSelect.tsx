import { useState } from "preact/hooks";
import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import texts from "../data/texts.json";
import {
  addAffirmations,
  addCustomTexts,
  loadAffirmations,
  loadCustomTexts,
  MAX_CHARS,
} from "../lib/custom-texts";
import { CATEGORY_LABELS as BASE_LABELS } from "../lib/categories";

interface TextSelectProps {
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
  onOpenSettings: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  ...BASE_LABELS,
  verse: "Game: The Textorcist",
};

const CATEGORY_LINKS: Record<string, string> = {
  verse: "https://store.steampowered.com/app/940680/The_Textorcist_The_Story_of_Ray_Bibbia/",
};

const staticEntries = texts as TextEntry[];

type ModalTarget = "afirmaciones" | "custom" | null;

const MODAL_COPY: Record<Exclude<ModalTarget, null>, { title: string; hint: string }> = {
  afirmaciones: {
    title: "Agregar afirmaciones",
    hint: `Pega una o varias afirmaciones (por ejemplo desde Notion). Separa cada una con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres cada una.`,
  },
  custom: {
    title: "Agregar textos",
    hint: `Pega uno o varios textos. Separa cada texto con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres por texto.`,
  },
};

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
  const [affirmations, setAffirmations] = useState<TextEntry[]>(() => loadAffirmations());
  const [customTexts, setCustomTexts] = useState<TextEntry[]>(() => loadCustomTexts());
  const [modalTarget, setModalTarget] = useState<ModalTarget>(null);
  const [draft, setDraft] = useState("");

  const categories = [...new Set(staticEntries.map((e) => e.category ?? "verse"))];
  const grouped = categories.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] ?? cat,
    entries: staticEntries.filter((e) => (e.category ?? "verse") === cat),
  }));
  const verseGroup = grouped.find((g) => g.category === "verse");
  const restGroups = grouped.filter((g) => g.category !== "verse");

  function handleSave() {
    if (!draft.trim() || !modalTarget) return;
    if (modalTarget === "afirmaciones") {
      setAffirmations(addAffirmations(draft));
    } else {
      setCustomTexts(addCustomTexts(draft));
    }
    setDraft("");
    setModalTarget(null);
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
        {verseGroup && (
          <section key={verseGroup.category} class="text-section">
            <h2 class="section-label">
              <a href={CATEGORY_LINKS.verse} target="_blank" rel="noopener noreferrer">
                {verseGroup.label}
              </a>
            </h2>
            <BossList entries={verseGroup.entries} progress={progress} onSelect={onSelect} />
          </section>
        )}

        <section class="text-section text-section--featured">
          <h2 class="section-label section-label-row">
            <span>Mis Afirmaciones</span>
            <button
              class="btn-add-text"
              type="button"
              onClick={() => setModalTarget("afirmaciones")}
            >
              + agregar
            </button>
          </h2>
          <BossList entries={affirmations} progress={progress} onSelect={onSelect} />
        </section>

        {restGroups.map(({ category, label, entries: group }) => (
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
            <button class="btn-add-text" type="button" onClick={() => setModalTarget("custom")}>
              + agregar
            </button>
          </h2>
          {customTexts.length > 0 && (
            <BossList entries={customTexts} progress={progress} onSelect={onSelect} />
          )}
        </section>
      </div>

      {modalTarget && (
        <div class="modal-overlay" onClick={() => setModalTarget(null)}>
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{MODAL_COPY[modalTarget].title}</h3>
            <p class="modal-hint">{MODAL_COPY[modalTarget].hint}</p>
            <textarea
              value={draft}
              onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
              rows={8}
              placeholder="Escribe o pega tu texto aquí..."
              autoFocus
            />
            <div class="modal-actions">
              <button class="btn" type="button" onClick={() => setModalTarget(null)}>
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
