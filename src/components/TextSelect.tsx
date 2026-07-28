import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import texts from "../data/texts.json";
import {
  addAffirmations,
  addTextsToBox,
  createBox,
  deleteAffirmation,
  deleteBox,
  deleteBoxEntry,
  loadAffirmations,
  loadBoxes,
  MAX_CHARS,
} from "../lib/custom-texts";
import type { TextBox } from "../lib/custom-texts";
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

const ORDER_KEY = "textorcist:section-order";

function loadOrder(): string[] {
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveOrder(order: string[]): void {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  } catch {
    // ignore
  }
}

type ModalState =
  | { kind: "afirmaciones" }
  | { kind: "box"; boxId: string; boxTitle: string }
  | { kind: "new-box" }
  | null;

function BossList({
  entries,
  progress,
  onSelect,
  onDeleteEntry,
}: {
  entries: TextEntry[];
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
  onDeleteEntry?: (entryId: string) => void;
}) {
  return (
    <ul class="boss-list">
      {entries.map((entry) => {
        const done = progress[entry.id];
        return (
          <li key={entry.id} class="boss-row">
            <button
              class={`boss-item${done ? " boss-item--done" : ""}`}
              type="button"
              onClick={() => onSelect(entry)}
            >
              <span class="boss-name">{entry.boss}</span>
              {done && (
                <span class="boss-progress">
                  <span class="boss-wpm">{done.wpm} wpm</span>
                  <span class="boss-acc">{done.accuracy}%</span>
                </span>
              )}
            </button>
            {onDeleteEntry && (
              <button
                class="boss-delete"
                type="button"
                onClick={() => onDeleteEntry(entry.id)}
                aria-label="Eliminar texto"
                title="Eliminar texto"
              >
                ×
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function DraggableSection({
  sectionKey,
  draggedKey,
  dragOverKey,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  className,
  children,
}: {
  sectionKey: string;
  draggedKey: string | null;
  dragOverKey: string | null;
  onDragStart: (e: DragEvent, key: string) => void;
  onDragOver: (e: DragEvent, key: string) => void;
  onDrop: (e: DragEvent, key: string) => void;
  onDragEnd: () => void;
  className?: string;
  children: ComponentChildren;
}) {
  const isDragging = draggedKey === sectionKey;
  const isOver = dragOverKey === sectionKey && draggedKey !== sectionKey;
  return (
    <section
      class={`text-section${className ? ` ${className}` : ""}${isDragging ? " text-section--dragging" : ""}${isOver ? " text-section--drag-over" : ""}`}
      draggable
      onDragStart={(e) => onDragStart(e, sectionKey)}
      onDragOver={(e) => onDragOver(e, sectionKey)}
      onDrop={(e) => onDrop(e, sectionKey)}
      onDragEnd={onDragEnd}
    >
      {children}
    </section>
  );
}

export function TextSelect({ progress, onSelect, onOpenSettings }: TextSelectProps) {
  const [affirmations, setAffirmations] = useState<TextEntry[]>(() => loadAffirmations());
  const [boxes, setBoxes] = useState<TextBox[]>(() => loadBoxes());
  const [modalTarget, setModalTarget] = useState<ModalState>(null);
  const [draft, setDraft] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [order, setOrder] = useState<string[]>(() => loadOrder());
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const categories = [...new Set(staticEntries.map((e) => e.category ?? "verse"))];
  const grouped = categories.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] ?? cat,
    entries: staticEntries.filter((e) => (e.category ?? "verse") === cat),
  }));
  const verseGroup = grouped.find((g) => g.category === "verse");
  const restGroups = grouped.filter((g) => g.category !== "verse");

  const defaultKeys = [
    ...(verseGroup ? ["cat:verse"] : []),
    "afirmaciones",
    ...restGroups.map((g) => `cat:${g.category}`),
    ...boxes.map((b) => `box:${b.id}`),
  ];
  const known = new Set(defaultKeys);
  const persisted = order.filter((k) => known.has(k));
  const missing = defaultKeys.filter((k) => !persisted.includes(k));
  const orderedKeys = [...persisted, ...missing];

  function closeModal() {
    setModalTarget(null);
    setDraft("");
    setTitleDraft("");
  }

  function handleSave() {
    if (!modalTarget) return;
    if (modalTarget.kind === "afirmaciones") {
      if (!draft.trim()) return;
      setAffirmations(addAffirmations(draft));
    } else if (modalTarget.kind === "box") {
      if (!draft.trim()) return;
      setBoxes(addTextsToBox(modalTarget.boxId, draft));
    } else {
      if (!titleDraft.trim() || !draft.trim()) return;
      setBoxes(createBox(titleDraft.trim(), draft));
    }
    closeModal();
  }

  function handleDeleteBox(box: TextBox) {
    if (!confirm(`¿Eliminar la caja "${box.title}" y todos sus textos?`)) return;
    setBoxes(deleteBox(box.id));
  }

  function handleDragStart(e: DragEvent, key: string) {
    setDraggedKey(key);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", key);
    }
  }

  function handleDragOver(e: DragEvent, key: string) {
    e.preventDefault();
    if (draggedKey && draggedKey !== key) setDragOverKey(key);
  }

  function handleDrop(e: DragEvent, key: string) {
    e.preventDefault();
    if (!draggedKey || draggedKey === key) return;
    const next = orderedKeys.filter((k) => k !== draggedKey);
    const dropIndex = next.indexOf(key);
    next.splice(dropIndex, 0, draggedKey);
    setOrder(next);
    saveOrder(next);
    setDraggedKey(null);
    setDragOverKey(null);
  }

  function handleDragEnd() {
    setDraggedKey(null);
    setDragOverKey(null);
  }

  const modalCopy =
    modalTarget?.kind === "afirmaciones"
      ? {
          title: "Agregar afirmaciones",
          hint: `Pega una o varias afirmaciones (por ejemplo desde Notion). Separa cada una con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres cada una.`,
        }
      : modalTarget?.kind === "box"
        ? {
            title: `Agregar a "${modalTarget.boxTitle}"`,
            hint: `Pega uno o varios textos. Separa cada texto con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres por texto.`,
          }
        : modalTarget?.kind === "new-box"
          ? {
              title: "Nueva caja de textos",
              hint: `Dale un título a la caja y pega uno o varios textos, separados por una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres por texto.`,
            }
          : null;

  function renderSection(key: string) {
    const dragProps = {
      sectionKey: key,
      draggedKey,
      dragOverKey,
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      onDragEnd: handleDragEnd,
    };

    if (key === "cat:verse" && verseGroup) {
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class="section-label">
            <a href={CATEGORY_LINKS.verse} target="_blank" rel="noopener noreferrer">
              {verseGroup.label}
            </a>
          </h2>
          <BossList entries={verseGroup.entries} progress={progress} onSelect={onSelect} />
        </DraggableSection>
      );
    }

    if (key === "afirmaciones") {
      return (
        <DraggableSection key={key} {...dragProps} className="text-section--featured">
          <h2 class="section-label section-label-row">
            <span>Mis Afirmaciones</span>
            <button
              class="btn-add-text"
              type="button"
              onClick={() => setModalTarget({ kind: "afirmaciones" })}
            >
              + agregar
            </button>
          </h2>
          <BossList
            entries={affirmations}
            progress={progress}
            onSelect={onSelect}
            onDeleteEntry={(id) => setAffirmations(deleteAffirmation(id))}
          />
        </DraggableSection>
      );
    }

    if (key.startsWith("cat:")) {
      const category = key.slice(4);
      const group = restGroups.find((g) => g.category === category);
      if (!group) return null;
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class="section-label">
            {CATEGORY_LINKS[category] ? (
              <a href={CATEGORY_LINKS[category]} target="_blank" rel="noopener noreferrer">
                {group.label}
              </a>
            ) : (
              group.label
            )}
          </h2>
          <BossList entries={group.entries} progress={progress} onSelect={onSelect} />
        </DraggableSection>
      );
    }

    if (key.startsWith("box:")) {
      const boxId = key.slice(4);
      const box = boxes.find((b) => b.id === boxId);
      if (!box) return null;
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class="section-label section-label-row">
            <span>{box.title}</span>
            <span class="section-label-actions">
              <button
                class="btn-add-text"
                type="button"
                onClick={() => setModalTarget({ kind: "box", boxId: box.id, boxTitle: box.title })}
              >
                + agregar
              </button>
              <button
                class="btn-delete-box"
                type="button"
                onClick={() => handleDeleteBox(box)}
                aria-label="Eliminar caja"
                title="Eliminar caja"
              >
                🗑
              </button>
            </span>
          </h2>
          <BossList
            entries={box.entries}
            progress={progress}
            onSelect={onSelect}
            onDeleteEntry={(id) => setBoxes(deleteBoxEntry(box.id, id))}
          />
        </DraggableSection>
      );
    }

    return null;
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
        {orderedKeys.map((key) => renderSection(key))}

        <section class="text-section text-section--new-box">
          <button
            class="btn-new-box"
            type="button"
            onClick={() => setModalTarget({ kind: "new-box" })}
          >
            + Nueva caja de textos
          </button>
        </section>
      </div>

      {modalTarget && modalCopy && (
        <div class="modal-overlay" onClick={closeModal}>
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modalCopy.title}</h3>
            <p class="modal-hint">{modalCopy.hint}</p>
            {modalTarget.kind === "new-box" && (
              <input
                class="modal-title-input"
                type="text"
                value={titleDraft}
                onInput={(e) => setTitleDraft((e.target as HTMLInputElement).value)}
                placeholder="Título de la caja..."
                autoFocus
              />
            )}
            <textarea
              value={draft}
              onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
              rows={8}
              placeholder="Escribe o pega tu texto aquí..."
              autoFocus={modalTarget.kind !== "new-box"}
            />
            <div class="modal-actions">
              <button class="btn" type="button" onClick={closeModal}>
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
