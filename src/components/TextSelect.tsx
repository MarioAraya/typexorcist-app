import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import { loadLastEntryId, loadGroupBest } from "../lib/progress";
import texts from "../data/texts.json";
import {
  addAffirmations,
  addTextsToBox,
  addTextsToCategory,
  createBox,
  createBoxesFromPaste,
  deleteAffirmation,
  deleteBox,
  deleteBoxEntry,
  deleteCategoryEntry,
  getCategoryEntries,
  loadAffirmations,
  loadBoxes,
  MAX_CHARS,
} from "../lib/custom-texts";
import type { TextBox } from "../lib/custom-texts";
import { CATEGORY_LABELS as BASE_LABELS } from "../lib/categories";
import { useAuth } from "../lib/auth";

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
const EXPANDED_KEY = "textorcist:expanded-sections";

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

/** Sections default to collapsed; only keys the user explicitly opened are stored here. */
function loadExpanded(): string[] {
  try {
    const raw = localStorage.getItem(EXPANDED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveExpanded(keys: string[]): void {
  try {
    localStorage.setItem(EXPANDED_KEY, JSON.stringify(keys));
  } catch {
    // ignore
  }
}

type ModalState =
  | { kind: "afirmaciones" }
  | { kind: "box"; boxId: string; boxTitle: string }
  | { kind: "category"; category: string; categoryLabel: string }
  | { kind: "new-box" }
  | null;

function BossList({
  entries,
  progress,
  onSelect,
  onDeleteEntry,
  onAdd,
}: {
  entries: TextEntry[];
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
  onDeleteEntry?: (entryId: string) => void;
  onAdd?: () => void;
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
      {onAdd && (
        <li class="boss-row">
          <button class="boss-add-row" type="button" onClick={onAdd}>
            + agregar
          </button>
        </li>
      )}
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
  const authUser = useAuth();
  const [groupBest] = useState(() => loadGroupBest());
  const [affirmations, setAffirmations] = useState<TextEntry[]>(() => loadAffirmations());
  const [boxes, setBoxes] = useState<TextBox[]>(() => loadBoxes());
  const [modalTarget, setModalTarget] = useState<ModalState>(null);
  const [draft, setDraft] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [order, setOrder] = useState<string[]>(() => loadOrder());
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(loadExpanded()));
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  // Bump forces a re-read of localStorage-backed category overrides after add/delete.
  const [, setCategoryBump] = useState(0);

  const categories = [...new Set(staticEntries.map((e) => e.category ?? "verse"))];
  const grouped = categories.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] ?? cat,
    entries: getCategoryEntries(cat, staticEntries.filter((e) => (e.category ?? "verse") === cat)),
  }));
  const verseGroup = grouped.find((g) => g.category === "verse");
  const restGroups = grouped.filter((g) => g.category !== "verse");

  function findSectionKeyFor(entryId: string | null): string | null {
    if (!entryId) return null;
    if (affirmations.some((e) => e.id === entryId)) return "afirmaciones";
    const box = boxes.find((b) => b.entries.some((e) => e.id === entryId));
    if (box) return `box:${box.id}`;
    const staticEntry = staticEntries.find((e) => e.id === entryId);
    if (staticEntry) return `cat:${staticEntry.category ?? "verse"}`;
    return null;
  }

  const featuredKey = findSectionKeyFor(loadLastEntryId());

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

  function toggleExpanded(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      saveExpanded([...next]);
      return next;
    });
  }

  const allExpanded = orderedKeys.length > 0 && orderedKeys.every((k) => expanded.has(k));

  function toggleAllExpanded() {
    const next = allExpanded ? new Set<string>() : new Set(orderedKeys);
    setExpanded(next);
    saveExpanded([...next]);
  }

  function handleHeaderClick(e: MouseEvent, key: string) {
    if ((e.target as HTMLElement).closest("button, a")) return;
    toggleExpanded(key);
  }

  function isSectionComplete(entries: TextEntry[]): boolean {
    return entries.length > 0 && entries.every((e) => progress[e.id]);
  }

  function avgWpm(entries: TextEntry[]): number | null {
    if (!isSectionComplete(entries)) return null;
    const total = entries.reduce((sum, e) => sum + progress[e.id].wpm, 0);
    return Math.round(total / entries.length);
  }

  function bestWpm(entries: TextEntry[]): number | null {
    if (entries.length === 0) return null;
    return groupBest[entries[0].category ?? "verse"] ?? null;
  }

  function sectionHeaderClass(key: string, entries: TextEntry[]): string {
    const isComplete = isSectionComplete(entries);
    return [
      "section-label",
      "section-label-row",
      expanded.has(key) && "section-label-row--expanded",
      isComplete && "section-label-row--complete",
    ]
      .filter(Boolean)
      .join(" ");
  }

  /** Appends newly-created box keys to the persisted order so they land at the very end. */
  function appendBoxKeysToOrder(newBoxIds: string[]) {
    if (newBoxIds.length === 0) return;
    const next = [...order, ...newBoxIds.map((id) => `box:${id}`)];
    setOrder(next);
    saveOrder(next);
  }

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
    } else if (modalTarget.kind === "category") {
      if (!draft.trim()) return;
      addTextsToCategory(modalTarget.category, draft);
      setCategoryBump((n) => n + 1);
    } else {
      if (!draft.trim()) return;
      const previousIds = new Set(boxes.map((b) => b.id));
      const fromPaste = createBoxesFromPaste(draft);
      if (fromPaste) {
        setBoxes(fromPaste);
        appendBoxKeysToOrder(fromPaste.filter((b) => !previousIds.has(b.id)).map((b) => b.id));
      } else {
        if (!titleDraft.trim()) return;
        const updated = createBox(titleDraft.trim(), draft);
        setBoxes(updated);
        appendBoxKeysToOrder(updated.filter((b) => !previousIds.has(b.id)).map((b) => b.id));
      }
    }
    closeModal();
  }

  function handleDeleteCategoryEntry(category: string, entryId: string) {
    deleteCategoryEntry(category, entryId);
    setCategoryBump((n) => n + 1);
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
        : modalTarget?.kind === "category"
          ? {
              title: `Agregar a "${modalTarget.categoryLabel}"`,
              hint: `Pega uno o varios textos. Separa cada texto con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres por texto.`,
            }
          : modalTarget?.kind === "new-box"
            ? {
                title: "Nueva caja de textos",
                hint: `Dale un título a la caja y pega uno o varios textos, separados por una línea en blanco (Enter doble). También puedes pegar varias secciones tituladas **Así** (por ejemplo desde Notion): cada título se convierte en su propia caja, con 5 textos por caja — en ese caso el título de abajo no se usa. Máximo ${MAX_CHARS} caracteres por texto.`,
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
      className: key === featuredKey ? "text-section--featured" : undefined,
    };

    if (key === "cat:verse" && verseGroup) {
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class={sectionHeaderClass(key, verseGroup.entries)} onClick={(e) => handleHeaderClick(e, key)}>
            <span class="section-label-title">
              <span class="collapse-chevron">{expanded.has(key) ? "▾" : "▸"}</span>
              <a href={CATEGORY_LINKS.verse} target="_blank" rel="noopener noreferrer">
                {verseGroup.label}
              </a>
            </span>
            {avgWpm(verseGroup.entries) !== null && (
              <span class="section-label-wpm">{avgWpm(verseGroup.entries)} wpm</span>
            )}
            {bestWpm(verseGroup.entries) !== null && (
              <span class="section-label-best" title="Puntaje máximo">🏆 {bestWpm(verseGroup.entries)}</span>
            )}
          </h2>
          {expanded.has(key) && (
            <BossList
              entries={verseGroup.entries}
              progress={progress}
              onSelect={onSelect}
              onDeleteEntry={(id) => handleDeleteCategoryEntry("verse", id)}
              onAdd={() =>
                setModalTarget({ kind: "category", category: "verse", categoryLabel: verseGroup.label })
              }
            />
          )}
        </DraggableSection>
      );
    }

    if (key === "afirmaciones") {
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class={sectionHeaderClass(key, affirmations)} onClick={(e) => handleHeaderClick(e, key)}>
            <span class="section-label-title">
              <span class="collapse-chevron">{expanded.has(key) ? "▾" : "▸"}</span>
              <span>Mis Afirmaciones</span>
            </span>
            {avgWpm(affirmations) !== null && (
              <span class="section-label-wpm">{avgWpm(affirmations)} wpm</span>
            )}
            {bestWpm(affirmations) !== null && (
              <span class="section-label-best" title="Puntaje máximo">🏆 {bestWpm(affirmations)}</span>
            )}
          </h2>
          {expanded.has(key) && (
            <BossList
              entries={affirmations}
              progress={progress}
              onSelect={onSelect}
              onDeleteEntry={(id) => setAffirmations(deleteAffirmation(id))}
              onAdd={() => setModalTarget({ kind: "afirmaciones" })}
            />
          )}
        </DraggableSection>
      );
    }

    if (key.startsWith("cat:")) {
      const category = key.slice(4);
      const group = restGroups.find((g) => g.category === category);
      if (!group) return null;
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class={sectionHeaderClass(key, group.entries)} onClick={(e) => handleHeaderClick(e, key)}>
            <span class="section-label-title">
              <span class="collapse-chevron">{expanded.has(key) ? "▾" : "▸"}</span>
              <span>
                {CATEGORY_LINKS[category] ? (
                  <a href={CATEGORY_LINKS[category]} target="_blank" rel="noopener noreferrer">
                    {group.label}
                  </a>
                ) : (
                  group.label
                )}
              </span>
            </span>
            {avgWpm(group.entries) !== null && (
              <span class="section-label-wpm">{avgWpm(group.entries)} wpm</span>
            )}
            {bestWpm(group.entries) !== null && (
              <span class="section-label-best" title="Puntaje máximo">🏆 {bestWpm(group.entries)}</span>
            )}
          </h2>
          {expanded.has(key) && (
            <BossList
              entries={group.entries}
              progress={progress}
              onSelect={onSelect}
              onDeleteEntry={(id) => handleDeleteCategoryEntry(category, id)}
              onAdd={() => setModalTarget({ kind: "category", category, categoryLabel: group.label })}
            />
          )}
        </DraggableSection>
      );
    }

    if (key.startsWith("box:")) {
      const boxId = key.slice(4);
      const box = boxes.find((b) => b.id === boxId);
      if (!box) return null;
      return (
        <DraggableSection key={key} {...dragProps}>
          <h2 class={sectionHeaderClass(key, box.entries)} onClick={(e) => handleHeaderClick(e, key)}>
            <span class="section-label-title">
              <span class="collapse-chevron">{expanded.has(key) ? "▾" : "▸"}</span>
              <span>{box.title}</span>
            </span>
            <span class="section-label-actions">
              {avgWpm(box.entries) !== null && (
                <span class="section-label-wpm">{avgWpm(box.entries)} wpm</span>
              )}
              {bestWpm(box.entries) !== null && (
                <span class="section-label-best" title="Puntaje máximo">🏆 {bestWpm(box.entries)}</span>
              )}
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
          {expanded.has(key) && (
            <BossList
              entries={box.entries}
              progress={progress}
              onSelect={onSelect}
              onDeleteEntry={(id) => setBoxes(deleteBoxEntry(box.id, id))}
              onAdd={() => setModalTarget({ kind: "box", boxId: box.id, boxTitle: box.title })}
            />
          )}
        </DraggableSection>
      );
    }

    return null;
  }

  return (
    <div class="text-select">
      <div class="header-actions">
        {authUser && (
          <span class="account-badge" title={authUser.email ?? undefined}>
            {authUser.email}
          </span>
        )}
        <button
          class="btn btn-ghost collapse-all-btn"
          type="button"
          onClick={toggleAllExpanded}
          aria-label={allExpanded ? "Colapsar todas" : "Expandir todas"}
          title={allExpanded ? "Colapsar todas" : "Expandir todas"}
        >
          {allExpanded ? "⊟" : "⊞"}
        </button>
        <button
          class="btn btn-ghost settings-btn"
          type="button"
          onClick={onOpenSettings}
          aria-label="Configuración"
          title="Configuración"
        >
          ⚙
        </button>
      </div>
      <header class="select-header">
        <h1 class="title">Touch-typing-training</h1>
        <p class="subtitle">Pick a text, add your own, and start typing.</p>
      </header>
      <div class="board-layout">
        <div class="text-section--new-box">
          <button
            class="btn-new-box"
            type="button"
            onClick={() => setModalTarget({ kind: "new-box" })}
            title="Nueva caja de textos"
            aria-label="Nueva caja de textos"
          >
            +
          </button>
        </div>

        <div class="sections-grid">{orderedKeys.map((key) => renderSection(key))}</div>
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
