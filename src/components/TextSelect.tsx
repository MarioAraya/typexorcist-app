import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Fragment } from "preact";
import type { ComponentChildren } from "preact";
import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";
import { loadLastEntryId, loadGroupBest } from "../lib/progress";
import { onSyncComplete } from "../lib/sync";
import texts from "../data/texts.json";
import {
  addAffirmations,
  addTextsToBox,
  addTextsToCategory,
  boxToRaw,
  createBox,
  createBoxesFromPaste,
  deleteAffirmation,
  deleteBox,
  deleteBoxEntry,
  deleteCategoryEntry,
  editAffirmation,
  editBoxEntry,
  editCategoryEntry,
  getCategoryEntries,
  loadAffirmations,
  loadBoxes,
  MAX_CHARS,
  replaceBox,
  reorderAffirmation,
  reorderAffirmationTo,
  reorderBoxEntry,
  reorderBoxEntryTo,
  reorderCategoryEntry,
  reorderCategoryEntryTo,
} from "../lib/custom-texts";
import type { TextBox } from "../lib/custom-texts";
import { CATEGORY_LABELS as BASE_LABELS } from "../lib/categories";
import { useAuth } from "../lib/auth";
import { loadSettings, saveSettings } from "../lib/settings";
import type { BoxSortOrder } from "../lib/settings";
import { moveBlock, selectNextOccurrence } from "../lib/text-editing";
import { loadFavorites, removeFavorite, reorderFavorite, reorderFavoriteTo } from "../lib/favorites";

/** Re-focus so the browser scrolls the new selection into view. */
function revealSelection(el: HTMLTextAreaElement) {
  el.blur();
  el.focus();
}

/**
 * Replaces textarea content via execCommand so the native undo stack (Cmd+Z)
 * keeps working. Only the differing middle section is replaced. Fires an
 * `input` event, so the controlled-state onInput handler picks it up.
 */
function replaceTextareaValue(el: HTMLTextAreaElement, next: string): boolean {
  const prev = el.value;
  let start = 0;
  while (start < prev.length && start < next.length && prev[start] === next[start]) start++;
  let endPrev = prev.length;
  let endNext = next.length;
  while (endPrev > start && endNext > start && prev[endPrev - 1] === next[endNext - 1]) {
    endPrev--;
    endNext--;
  }
  el.focus();
  el.setSelectionRange(start, endPrev);
  return document.execCommand("insertText", false, next.slice(start, endNext));
}

/** IDE-style shortcuts: Cmd+D (select word / next occurrence), Cmd+Shift+↑/↓ (move block). */
function handleTextareaShortcut(e: KeyboardEvent) {
  const el = e.currentTarget as HTMLTextAreaElement;
  if (!e.metaKey || e.altKey || e.ctrlKey) return;

  if (!e.shiftKey && e.key.toLowerCase() === "d") {
    e.preventDefault();
    const sel = selectNextOccurrence(el.value, el.selectionStart, el.selectionEnd);
    if (sel) {
      el.setSelectionRange(sel.selStart, sel.selEnd);
      revealSelection(el);
    }
    return;
  }

  if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
    e.preventDefault();
    const result = moveBlock(
      el.value,
      el.selectionStart,
      el.selectionEnd,
      e.key === "ArrowUp" ? "up" : "down",
    );
    if (!result) return;
    if (!replaceTextareaValue(el, result.text)) {
      // execCommand unsupported: fall back to direct assignment (loses undo).
      el.value = result.text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    el.setSelectionRange(result.selStart, result.selEnd);
    revealSelection(el);
  }
}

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

/** Extracts the creation timestamp embedded in a box id (`box-<ms>` or `box-<ms>-<n>`). */
function boxCreatedAt(boxId: string): number {
  const match = boxId.match(/^box-(\d+)/);
  return match ? Number(match[1]) : 0;
}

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
  | { kind: "edit-entry"; entryId: string; text: string; source: EditSource }
  | { kind: "edit-box"; boxId: string }
  | null;

type EditSource =
  | { type: "afirmaciones" }
  | { type: "box"; boxId: string }
  | { type: "category"; category: string };

/**
 * Sentinel target id for "drop at the end of the list". `moveEntryTo` appends
 * when the target isn't found, which is exactly the behaviour wanted here.
 */
const END_TARGET = "__boss-list-end__";

/** Geometry snapshot of one row, taken once at drag start. */
interface RowRect {
  id: string;
  top: number;
  mid: number;
}

function BossRow({
  entry,
  done,
  onSelect,
  onEditEntry,
  onDeleteEntry,
  deleteLabel = "Eliminar texto",
  onMoveEntry,
  draggable,
  isActive,
  isDragging,
  onActivate,
  onHandlePointerDown,
  registerRow,
}: {
  entry: TextEntry;
  done: ProgressMap[string] | undefined;
  onSelect: (entry: TextEntry) => void;
  onEditEntry?: (entry: TextEntry) => void;
  onDeleteEntry?: (entryId: string) => void;
  deleteLabel?: string;
  onMoveEntry?: (entryId: string, direction: "up" | "down") => void;
  draggable: boolean;
  isActive: boolean;
  isDragging: boolean;
  onActivate: (entryId: string | null) => void;
  onHandlePointerDown: (e: PointerEvent, entryId: string) => void;
  registerRow: (entryId: string, el: HTMLLIElement | null) => void;
}) {
  const reorderable = !!onMoveEntry;

  function handleRowKeyDown(e: KeyboardEvent) {
    if (!onMoveEntry) return;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      onMoveEntry(entry.id, "up");
    } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      onMoveEntry(entry.id, "down");
    } else if (e.key === "Escape") {
      e.preventDefault();
      onActivate(null);
    }
  }

  return (
    <li
      ref={(el) => registerRow(entry.id, el)}
      class={`boss-row${isDragging ? " boss-row--dragging" : ""}${isActive ? " boss-row--active" : ""}`}
      tabIndex={reorderable ? 0 : undefined}
      onFocus={reorderable ? () => onActivate(entry.id) : undefined}
      onKeyDown={reorderable ? handleRowKeyDown : undefined}
    >
      {draggable && (
        <span
          class="boss-drag-handle"
          role="button"
          aria-label="Arrastrar para reordenar"
          title="Arrastrar para reordenar"
          onPointerDown={(e) => onHandlePointerDown(e as PointerEvent, entry.id)}
        >
          ⠿
        </span>
      )}
      <button class={`boss-item${done ? " boss-item--done" : ""}`} type="button" onClick={() => onSelect(entry)}>
        <span class="boss-name" title={entry.text}>{entry.boss}</span>
        {done && (
          <span class="boss-progress">
            <span class="boss-wpm">{done.wpm} wpm</span>
            <span class="boss-acc">{done.accuracy}%</span>
          </span>
        )}
      </button>
      {onEditEntry && (
        <button
          class="boss-edit"
          type="button"
          onClick={() => onEditEntry(entry)}
          aria-label="Editar texto"
          title="Editar texto"
        >
          ✎
        </button>
      )}
      {onDeleteEntry && (
        <button
          class="boss-delete"
          type="button"
          onClick={() => onDeleteEntry(entry.id)}
          aria-label={deleteLabel}
          title={deleteLabel}
        >
          ×
        </button>
      )}
    </li>
  );
}

/**
 * Phrase list with two reorder affordances, both dependency-free:
 *
 * - Pointer drag from the ⠿ handle. `pointerdown` captures the pointer on the
 *   handle itself (`setPointerCapture`), so move/up events keep arriving at
 *   that element even once the rows underneath are re-ordered or re-rendered.
 *   Row geometry is snapshotted once at drag start into `dragRef.current.rects`
 *   and never re-measured mid-drag, so the drop target is computed against
 *   stable coordinates instead of a list that shifts as it animates.
 * - Click/focus a row to activate it (accent border), then ↑/↓ (or ←/→) to
 *   move it. Focus is re-asserted from a single `useLayoutEffect` here — the
 *   one place that knows both the active id and the current entry order — so
 *   it runs exactly once per commit instead of once per row, which is what
 *   previously left several rows looking simultaneously "active".
 *
 * Both paths call back into the `reorder*` helpers in custom-texts.ts, which
 * re-read localStorage on every call; nothing here caches `entries`, so rapid
 * successive arrow presses can't act on a stale array.
 */
function BossList({
  entries,
  progress,
  onSelect,
  onEditEntry,
  onDeleteEntry,
  onMoveEntry,
  onMoveTo,
  onAdd,
  deleteLabel,
}: {
  entries: TextEntry[];
  progress: ProgressMap;
  onSelect: (entry: TextEntry) => void;
  onEditEntry?: (entry: TextEntry) => void;
  onDeleteEntry?: (entryId: string) => void;
  onMoveEntry?: (entryId: string, direction: "up" | "down") => void;
  onMoveTo?: (entryId: string, targetId: string) => void;
  onAdd?: () => void;
  deleteLabel?: string;
}) {
  const draggable = !!onMoveTo;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropBeforeId, setDropBeforeId] = useState<string | null>(null);

  const rowEls = useRef(new Map<string, HTMLLIElement>());
  const dragRef = useRef<{
    entryId: string;
    pointerId: number;
    handle: HTMLElement;
    rects: RowRect[];
    moved: boolean;
    listeners: [string, (ev: Event) => void][];
    listenerTarget?: EventTarget;
  } | null>(null);
  // Latest prop, so the pointer handlers (bound once per gesture) never call a
  // stale `onMoveTo` captured when the drag started.
  const latest = useRef({ onMoveTo });
  latest.current = { onMoveTo };

  function registerRow(entryId: string, el: HTMLLIElement | null) {
    if (el) rowEls.current.set(entryId, el);
    else rowEls.current.delete(entryId);
  }

  const sorted = draggable ? [...entries].sort((a, b) => a.order - b.order) : entries;

  // Reordering moves the active row's DOM node out from under the browser's
  // focus, so re-assert it once per commit. The key must come from `sorted`,
  // not `entries`: the reorder helpers only swap `order` fields and preserve
  // the array's own ordering, so an `entries`-derived key never changes and
  // the effect would run once and then go quiet — which is what made every
  // arrow press after the first silently do nothing.
  const orderKey = sorted.map((e) => e.id).join("|");
  useLayoutEffect(() => {
    if (!activeId) return;
    const el = rowEls.current.get(activeId);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }, [activeId, orderKey]);

  /** Which row the dragged entry should land before, or null to land last. */
  function targetAt(clientY: number, drag: { entryId: string; rects: RowRect[] }): string | null | undefined {
    const others = drag.rects.filter((r) => r.id !== drag.entryId);
    if (others.length === 0) return undefined;
    if (clientY < others[0].top) return others[0].id;
    for (const rect of others) {
      if (clientY < rect.mid) return rect.id;
    }
    return null;
  }

  /** Detaches this gesture's listeners and clears the drag visuals. */
  function endDrag() {
    const drag = dragRef.current;
    if (!drag) return;
    try {
      drag.handle.releasePointerCapture(drag.pointerId);
    } catch {
      // Already released (e.g. the handle was unmounted mid-gesture).
    }
    // The exact listener identities added at drag start — this component
    // re-renders during the drag, so closures created now would not match.
    const target = drag.listenerTarget ?? drag.handle;
    for (const [type, fn] of drag.listeners) target.removeEventListener(type, fn);
    dragRef.current = null;
    setDraggingId(null);
    setDropBeforeId(null);
  }

  function handleHandlePointerDown(e: PointerEvent, entryId: string) {
    if (!onMoveTo || (e.pointerType === "mouse" && e.button !== 0) || dragRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const handle = e.currentTarget as HTMLElement;
    const rects: RowRect[] = [...entries]
      .sort((a, b) => a.order - b.order)
      .map((entry) => {
        const el = rowEls.current.get(entry.id);
        if (!el) return null;
        const box = el.getBoundingClientRect();
        return { id: entry.id, top: box.top, mid: box.top + box.height / 2 };
      })
      .filter((r): r is RowRect => r !== null);

    const drag = {
      entryId,
      pointerId: e.pointerId,
      handle,
      rects,
      moved: false,
      listeners: [] as [string, (ev: Event) => void][],
      listenerTarget: undefined as EventTarget | undefined,
    };

    const onMove = (ev: Event) => {
      const pe = ev as PointerEvent;
      if (dragRef.current !== drag || pe.pointerId !== drag.pointerId) return;
      pe.preventDefault();
      drag.moved = true;
      const target = targetAt(pe.clientY, drag);
      if (target !== undefined) setDropBeforeId(target);
    };
    const onUp = (ev: Event) => {
      const pe = ev as PointerEvent;
      if (dragRef.current !== drag || pe.pointerId !== drag.pointerId) return;
      const target = drag.moved ? targetAt(pe.clientY, drag) : undefined;
      const move = latest.current.onMoveTo;
      endDrag();
      if (target === undefined || !move || target === drag.entryId) return;
      // `moveEntryTo` inserts *before* the target and appends when the target
      // id isn't in the list, so END_TARGET means "dropped past the last row".
      move(drag.entryId, target ?? END_TARGET);
    };
    const onCancel = (ev: Event) => {
      if (dragRef.current !== drag || (ev as PointerEvent).pointerId !== drag.pointerId) return;
      endDrag();
    };

    drag.listeners = [
      ["pointermove", onMove],
      ["pointerup", onUp],
      ["pointercancel", onCancel],
      ["lostpointercapture", onCancel],
    ];
    dragRef.current = drag;
    try {
      handle.setPointerCapture(e.pointerId);
    } catch {
      // Capture failed outright (seen on some WebKit builds) — window
      // listeners below still cover the gesture.
    }
    // Bind on window unconditionally, not just when setPointerCapture throws.
    // A real trackpad drag showed capture can be called without throwing yet
    // still fail to actually redirect events once the cursor leaves the
    // 14px handle — so relying on a `captured` flag silently dropped the
    // gesture. Binding on `window` instead of `handle` works whether or not
    // capture is in effect, and the dragRef identity check in each handler
    // below keeps a stray duplicate event harmless.
    const target: EventTarget = window;
    for (const [type, fn] of drag.listeners) target.addEventListener(type, fn);
    drag.listenerTarget = target;
    setDraggingId(entryId);
    setActiveId(entryId);
  }

  useEffect(() => endDrag, []);

  return (
    <ul class={`boss-list${draggingId ? " boss-list--dragging" : ""}`}>
      {sorted.map((entry) => (
        <Fragment key={entry.id}>
          {dropBeforeId === entry.id && entry.id !== draggingId && <li class="boss-drop-line" aria-hidden="true" />}
          <BossRow
            entry={entry}
            done={progress[entry.id]}
            onSelect={onSelect}
            onEditEntry={onEditEntry}
            onDeleteEntry={onDeleteEntry}
            deleteLabel={deleteLabel}
            onMoveEntry={onMoveEntry}
            draggable={draggable}
            isActive={activeId === entry.id}
            isDragging={draggingId === entry.id}
            onActivate={setActiveId}
            onHandlePointerDown={handleHandlePointerDown}
            registerRow={registerRow}
          />
        </Fragment>
      ))}
      {draggingId && dropBeforeId === null && <li key="__drop-end__" class="boss-drop-line" aria-hidden="true" />}
      {onAdd && (
        <li key="__add-row__" class="boss-row">
          <button class="boss-add-row" type="button" onClick={onAdd}>
            + agregar
          </button>
        </li>
      )}
    </ul>
  );
}

/**
 * Only the header (h2) is draggable — not the whole section — so dragging a
 * phrase row inside the expanded list (handled separately by BossList's own
 * pointer-based drag) never gets mistaken for dragging the entire card.
 */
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
  children: (headerDragProps: {
    draggable: true;
    onDragStart: (e: DragEvent) => void;
    onDragOver: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
    onDragEnd: () => void;
  }) => ComponentChildren;
}) {
  const isDragging = draggedKey === sectionKey;
  const isOver = dragOverKey === sectionKey && draggedKey !== sectionKey;
  const headerDragProps = {
    draggable: true as const,
    onDragStart: (e: DragEvent) => onDragStart(e, sectionKey),
    onDragOver: (e: DragEvent) => onDragOver(e, sectionKey),
    onDrop: (e: DragEvent) => onDrop(e, sectionKey),
    onDragEnd,
  };
  return (
    <section
      class={`text-section${className ? ` ${className}` : ""}${isDragging ? " text-section--dragging" : ""}${isOver ? " text-section--drag-over" : ""}`}
    >
      {children(headerDragProps)}
    </section>
  );
}

export function TextSelect({ progress, onSelect, onOpenSettings }: TextSelectProps) {
  const authUser = useAuth();
  const [groupBest, setGroupBest] = useState(() => loadGroupBest());
  const [affirmations, setAffirmations] = useState<TextEntry[]>(() => loadAffirmations());
  const [boxes, setBoxes] = useState<TextBox[]>(() => loadBoxes());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [modalTarget, setModalTarget] = useState<ModalState>(null);
  const [draft, setDraft] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [order, setOrder] = useState<string[]>(() => loadOrder());
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(loadExpanded()));
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  // Bump forces a re-read of localStorage-backed category overrides after add/delete.
  const [, setCategoryBump] = useState(0);
  const [boxSortOrder, setBoxSortOrderState] = useState<BoxSortOrder>(() => loadSettings().boxSortOrder);

  const SORT_CYCLE: BoxSortOrder[] = ["manual", "date-asc", "date-desc"];
  function cycleBoxSortOrder() {
    const next = SORT_CYCLE[(SORT_CYCLE.indexOf(boxSortOrder) + 1) % SORT_CYCLE.length];
    setBoxSortOrderState(next);
    saveSettings({ ...loadSettings(), boxSortOrder: next });
  }
  const SORT_ICON: Record<BoxSortOrder, string> = { manual: "⇅", "date-asc": "↑", "date-desc": "↓" };
  const SORT_LABEL: Record<BoxSortOrder, string> = {
    manual: "Orden manual (arrastrar para ordenar)",
    "date-asc": "Cajas ordenadas por fecha — más antigua primero",
    "date-desc": "Cajas ordenadas por fecha — más nueva primero",
  };

  // After a cloud sync pulls remote data into localStorage (e.g. right after
  // login), re-read everything this component cached at mount time.
  useEffect(
    () =>
      onSyncComplete(() => {
        setAffirmations(loadAffirmations());
        setBoxes(loadBoxes());
        setFavorites(loadFavorites());
        setGroupBest(loadGroupBest());
        setCategoryBump((n) => n + 1);
      }),
    [],
  );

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

  // Favorites point at entries living in other sections; resolve them against
  // the same (override-aware) lists those sections render. `order` is rewritten
  // to the favorites index so BossList sorts them in favorites order.
  const entryById = new Map<string, TextEntry>();
  for (const g of grouped) for (const e of g.entries) entryById.set(e.id, e);
  for (const e of affirmations) entryById.set(e.id, e);
  for (const b of boxes) for (const e of b.entries) entryById.set(e.id, e);
  const favoriteEntries = favorites
    .map((id) => entryById.get(id))
    .filter((e): e is TextEntry => !!e)
    .map((e, i) => ({ ...e, order: i }));

  const defaultKeys = [
    ...(favoriteEntries.length > 0 ? ["favoritos"] : []),
    ...(verseGroup ? ["cat:verse"] : []),
    "afirmaciones",
    ...restGroups.map((g) => `cat:${g.category}`),
    ...boxes.map((b) => `box:${b.id}`),
  ];
  const known = new Set(defaultKeys);
  const persisted = order.filter((k) => known.has(k));
  const missing = defaultKeys.filter((k) => !persisted.includes(k));
  const manualOrder = missing.includes("favoritos")
    ? ["favoritos", ...persisted, ...missing.filter((k) => k !== "favoritos")]
    : [...persisted, ...missing];

  // "Orden de las cajas de texto" toggle (header icon): when not "manual",
  // box: keys are resorted by the timestamp embedded in their id — other
  // sections (verse, afirmaciones, static categories) keep their current
  // relative position.
  const orderedKeys =
    boxSortOrder === "manual"
      ? manualOrder
      : (() => {
          const boxKeys = manualOrder
            .filter((k) => k.startsWith("box:"))
            .sort((a, b) => {
              const diff = boxCreatedAt(a.slice(4)) - boxCreatedAt(b.slice(4));
              return boxSortOrder === "date-asc" ? diff : -diff;
            });
          let boxIndex = 0;
          return manualOrder.map((k) => (k.startsWith("box:") ? boxKeys[boxIndex++] : k));
        })();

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

  function openEditModal(entry: TextEntry, source: EditSource) {
    setModalTarget({ kind: "edit-entry", entryId: entry.id, text: entry.text, source });
    setDraft(entry.text);
  }

  function openEditBoxModal(box: TextBox) {
    setModalTarget({ kind: "edit-box", boxId: box.id });
    setTitleDraft(box.title);
    setDraft(boxToRaw(box));
  }

  function closeModal() {
    setModalTarget(null);
    setDraft("");
    setTitleDraft("");
  }

  function handleSave() {
    if (!modalTarget) return;
    if (modalTarget.kind === "edit-box") {
      if (!draft.trim() || !titleDraft.trim()) return;
      setBoxes(replaceBox(modalTarget.boxId, titleDraft.trim(), draft));
    } else if (modalTarget.kind === "edit-entry") {
      if (!draft.trim()) return;
      const { source } = modalTarget;
      if (source.type === "afirmaciones") {
        setAffirmations(editAffirmation(modalTarget.entryId, draft));
      } else if (source.type === "box") {
        setBoxes(editBoxEntry(source.boxId, modalTarget.entryId, draft));
      } else {
        editCategoryEntry(source.category, modalTarget.entryId, draft);
        setCategoryBump((n) => n + 1);
      }
    } else if (modalTarget.kind === "afirmaciones") {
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
    modalTarget?.kind === "edit-box"
      ? {
          title: "Editar caja de textos",
          hint: `Modifica el título y los textos de la caja. Separa cada texto con una línea en blanco (Enter doble). Máximo ${MAX_CHARS} caracteres por texto.`,
        }
      : modalTarget?.kind === "edit-entry"
        ? {
            title: "Editar texto",
            hint: `Modifica el texto. Máximo ${MAX_CHARS} caracteres.`,
          }
        : modalTarget?.kind === "afirmaciones"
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
          {(headerDragProps) => (
            <>
              <h2
                class={sectionHeaderClass(key, verseGroup.entries)}
                onClick={(e) => handleHeaderClick(e, key)}
                {...headerDragProps}
              >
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
                  onEditEntry={(entry) => openEditModal(entry, { type: "category", category: "verse" })}
                  onDeleteEntry={(id) => handleDeleteCategoryEntry("verse", id)}
                  onMoveEntry={(id, dir) => {
                    reorderCategoryEntry("verse", id, dir);
                    setCategoryBump((n) => n + 1);
                  }}
                  onMoveTo={(id, targetId) => {
                    reorderCategoryEntryTo("verse", id, targetId);
                    setCategoryBump((n) => n + 1);
                  }}
                  onAdd={() =>
                    setModalTarget({ kind: "category", category: "verse", categoryLabel: verseGroup.label })
                  }
                />
              )}
            </>
          )}
        </DraggableSection>
      );
    }

    if (key === "favoritos") {
      return (
        <DraggableSection key={key} {...dragProps}>
          {(headerDragProps) => (
            <>
              <h2
                class={`${sectionHeaderClass(key, favoriteEntries)} section-label--favorites`}
                onClick={(e) => handleHeaderClick(e, key)}
                {...headerDragProps}
              >
                <span class="section-label-title">
                  <span class="collapse-chevron">{expanded.has(key) ? "▾" : "▸"}</span>
                  <span>★ Favoritos</span>
                </span>
                {avgWpm(favoriteEntries) !== null && (
                  <span class="section-label-wpm">{avgWpm(favoriteEntries)} wpm</span>
                )}
              </h2>
              {expanded.has(key) && (
                <BossList
                  entries={favoriteEntries}
                  progress={progress}
                  onSelect={onSelect}
                  onDeleteEntry={(id) => setFavorites(removeFavorite(id))}
                  deleteLabel="Quitar de favoritos"
                  onMoveEntry={(id, dir) => setFavorites(reorderFavorite(id, dir))}
                  onMoveTo={(id, targetId) => setFavorites(reorderFavoriteTo(id, targetId))}
                />
              )}
            </>
          )}
        </DraggableSection>
      );
    }

    if (key === "afirmaciones") {
      return (
        <DraggableSection key={key} {...dragProps}>
          {(headerDragProps) => (
            <>
              <h2
                class={sectionHeaderClass(key, affirmations)}
                onClick={(e) => handleHeaderClick(e, key)}
                {...headerDragProps}
              >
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
                  onEditEntry={(entry) => openEditModal(entry, { type: "afirmaciones" })}
                  onDeleteEntry={(id) => setAffirmations(deleteAffirmation(id))}
                  onMoveEntry={(id, dir) => setAffirmations(reorderAffirmation(id, dir))}
                  onMoveTo={(id, targetId) => setAffirmations(reorderAffirmationTo(id, targetId))}
                  onAdd={() => setModalTarget({ kind: "afirmaciones" })}
                />
              )}
            </>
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
          {(headerDragProps) => (
            <>
              <h2
                class={sectionHeaderClass(key, group.entries)}
                onClick={(e) => handleHeaderClick(e, key)}
                {...headerDragProps}
              >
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
                  onEditEntry={(entry) => openEditModal(entry, { type: "category", category })}
                  onDeleteEntry={(id) => handleDeleteCategoryEntry(category, id)}
                  onMoveEntry={(id, dir) => {
                    reorderCategoryEntry(category, id, dir);
                    setCategoryBump((n) => n + 1);
                  }}
                  onMoveTo={(id, targetId) => {
                    reorderCategoryEntryTo(category, id, targetId);
                    setCategoryBump((n) => n + 1);
                  }}
                  onAdd={() => setModalTarget({ kind: "category", category, categoryLabel: group.label })}
                />
              )}
            </>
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
          {(headerDragProps) => (
            <>
              <h2
                class={sectionHeaderClass(key, box.entries)}
                onClick={(e) => handleHeaderClick(e, key)}
                {...headerDragProps}
              >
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
                    class="btn-edit-box"
                    type="button"
                    onClick={() => openEditBoxModal(box)}
                    aria-label="Editar caja"
                    title="Editar caja"
                  >
                    ✎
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
              {expanded.has(key) && (
                <BossList
                  entries={box.entries}
                  progress={progress}
                  onSelect={onSelect}
                  onEditEntry={(entry) => openEditModal(entry, { type: "box", boxId: box.id })}
                  onDeleteEntry={(id) => setBoxes(deleteBoxEntry(box.id, id))}
                  onMoveEntry={(id, dir) => setBoxes(reorderBoxEntry(box.id, id, dir))}
                  onMoveTo={(id, targetId) => setBoxes(reorderBoxEntryTo(box.id, id, targetId))}
                  onAdd={() => setModalTarget({ kind: "box", boxId: box.id, boxTitle: box.title })}
                />
              )}
            </>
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
          class="btn btn-ghost sort-order-btn"
          type="button"
          onClick={cycleBoxSortOrder}
          aria-label={SORT_LABEL[boxSortOrder]}
          title={SORT_LABEL[boxSortOrder]}
        >
          {SORT_ICON[boxSortOrder]}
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
        <p class="subtitle">Elegí un texto, agregá el tuyo y empezá a tipear.</p>
      </header>
      <div class="board-layout">
        <div class="sections-grid">
          {orderedKeys.map((key) => renderSection(key))}
          <button
            class="text-section--new-box"
            type="button"
            onClick={() => setModalTarget({ kind: "new-box" })}
            title="Nueva caja de textos"
            aria-label="Nueva caja de textos"
          >
            +
          </button>
        </div>
      </div>

      {modalTarget && modalCopy && (
        <div class="modal-overlay" onClick={closeModal}>
          <div class="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modalCopy.title}</h3>
            <p class="modal-hint">{modalCopy.hint}</p>
            {(modalTarget.kind === "new-box" || modalTarget.kind === "edit-box") && (
              <input
                class="modal-title-input"
                type="text"
                value={titleDraft}
                onInput={(e) => setTitleDraft((e.target as HTMLInputElement).value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleSave();
                  } else if (e.key === "Escape") {
                    closeModal();
                  }
                }}
                placeholder="Título de la caja..."
                autoFocus={modalTarget.kind === "new-box"}
              />
            )}
            <textarea
              value={draft}
              onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleSave();
                } else if (e.key === "Escape") {
                  closeModal();
                } else {
                  handleTextareaShortcut(e);
                }
              }}
              rows={8}
              placeholder="Escribe o pega tu texto aquí..."
              autoFocus={modalTarget.kind !== "new-box" && modalTarget.kind !== "edit-box"}
            />
            <div class="modal-actions">
              <span class="modal-shortcut-hint">⌘/Ctrl + Enter para guardar</span>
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
