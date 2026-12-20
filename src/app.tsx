import { useEffect, useState } from "preact/hooks";
import { TextSelect } from "./components/TextSelect";
import { TypingArea } from "./components/TypingArea";
import { Results } from "./components/Results";
import { GroupSummary } from "./components/GroupSummary";
import { SettingsModal } from "./components/Settings";
import { Welcome, markOnboarded, shouldShowWelcome } from "./components/Welcome";
import { MobileNotice } from "./components/MobileNotice";
import type { TextEntry, TypingState } from "./lib/types";
import { computeStats } from "./lib/typing-engine";
import { loadProgress, saveResult, loadGroupBest, saveGroupBest } from "./lib/progress";
import { onSyncComplete } from "./lib/sync";
import type { ProgressMap, TextProgress } from "./lib/progress";
import { loadBoxes, loadAffirmations } from "./lib/custom-texts";
import { CATEGORY_LABELS } from "./lib/categories";
import textsJson from "./data/texts.json";

const entries = textsJson as TextEntry[];

function allEntries(): TextEntry[] {
  const boxEntries = loadBoxes().flatMap((box) => box.entries);
  return [...entries, ...boxEntries, ...loadAffirmations()];
}

function siblingsOf(current: TextEntry): TextEntry[] {
  const cat = current.category ?? "verse";
  return allEntries()
    .filter((e) => (e.category ?? "verse") === cat)
    .sort((a, b) => a.order - b.order);
}

function nextEntry(current: TextEntry): TextEntry {
  const pool = siblingsOf(current);
  const next = pool.find((e) => e.order === current.order + 1);
  return next ?? pool[0];
}

/** True when `current` is the last text in its group — the next one wraps back to the start. */
function isLastInGroup(current: TextEntry): boolean {
  const pool = siblingsOf(current);
  return pool.length > 1 && !pool.some((e) => e.order === current.order + 1);
}

type View =
  | { name: "select" }
  | { name: "type"; entry: TextEntry; runId: number }
  | { name: "results"; entry: TextEntry; state: TypingState; previousBest?: TextProgress }
  | {
      name: "group-summary";
      entry: TextEntry;
      label: string;
      pool: TextEntry[];
      avgWpm: number;
      avgAccuracy: number;
      best: number;
      isNewBest: boolean;
    };

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => unknown;
};

/** Cross-fade screen changes where the View Transitions API exists (Chrome 111+, Safari 18+). */
function withViewTransition(update: () => void) {
  const doc = document as ViewTransitionDoc;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce) {
    update();
    return;
  }
  // Preact flushes renders on a microtask; resolving on the next macrotask
  // guarantees the new DOM is in place before the transition snapshots it.
  doc.startViewTransition(() => {
    update();
    return new Promise<void>((resolve) => setTimeout(resolve, 0));
  });
}

export function App() {
  const [view, setViewRaw] = useState<View>({ name: "select" });
  const setView = (next: View) => withViewTransition(() => setViewRaw(next));
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(() => shouldShowWelcome(Object.keys(progress).length > 0));

  function closeWelcome(start: boolean) {
    markOnboarded();
    setWelcomeOpen(false);
    if (start) {
      const first = entries.filter((e) => e.category === "inicio").sort((a, b) => a.order - b.order)[0];
      if (first) setView({ name: "type", entry: first, runId: 0 });
    }
  }

  // Refresh once first-login push/pull to Supabase finishes (see sync.ts),
  // so a fresh account signing in on a new device picks up its remote data.
  useEffect(() => onSyncComplete(() => setProgress(loadProgress())), []);

  // Push a history entry whenever we leave the home view, so the browser/Safari
  // back button (or swipe-back gesture) returns here from typing or results.
  useEffect(() => {
    if (view.name !== "select") {
      history.pushState({ view: view.name }, "");
    }
  }, [view.name === "select"]);

  useEffect(() => {
    function onPopState() {
      setView({ name: "select" });
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return (
    <main class={`app${view.name === "select" ? " app--select" : " app--type"}`}>
      {view.name === "select" && (
        <TextSelect
          progress={progress}
          onSelect={(entry) => setView({ name: "type", entry, runId: 0 })}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {view.name === "type" && (
        <TypingArea
          key={`${view.entry.id}-${view.runId}`}
          text={view.entry.text}
          entry={view.entry}
          siblings={siblingsOf(view.entry)}
          catalog={allEntries()}
          onJumpTo={(entry) => setView({ name: "type", entry, runId: 0 })}
          onBack={() => setView({ name: "select" })}
          onSkip={() => setView({ name: "type", entry: nextEntry(view.entry), runId: 0 })}
          onOpenSettings={() => setSettingsOpen(true)}
          suspended={settingsOpen}
          isLastInGroup={isLastInGroup(view.entry)}
          best={progress[view.entry.id]}
          onComplete={(state) => {
            const stats = computeStats(state, Date.now());
            const previousBest = progress[view.entry.id];
            const pool = siblingsOf(view.entry);
            const wasGroupComplete = pool.every((e) => progress[e.id]);
            const updatedProgress = saveResult(
              view.entry.id,
              stats.wpm,
              stats.accuracy,
              stats.errors,
              stats.elapsedSeconds,
            );
            setProgress(updatedProgress);
            const isGroupComplete = pool.every((e) => updatedProgress[e.id]);
            if (!wasGroupComplete && isGroupComplete && pool.length > 1) {
              const avgWpm = Math.round(
                pool.reduce((sum, e) => sum + updatedProgress[e.id].wpm, 0) / pool.length,
              );
              const avgAccuracy = Math.round(
                pool.reduce((sum, e) => sum + updatedProgress[e.id].accuracy, 0) / pool.length,
              );
              const category = view.entry.category ?? "verse";
              const previousBestGroup = loadGroupBest()[category] ?? 0;
              const groupBestMap = saveGroupBest(category, avgWpm);
              const boxTitle = loadBoxes().find((b) => b.id === category)?.title;
              setView({
                name: "group-summary",
                entry: view.entry,
                label: boxTitle ?? CATEGORY_LABELS[category] ?? category,
                pool,
                avgWpm,
                avgAccuracy,
                best: groupBestMap[category],
                isNewBest: avgWpm > previousBestGroup,
              });
              return;
            }
            setView({ name: "results", entry: view.entry, state, previousBest });
          }}
        />
      )}

      {view.name === "results" && (
        <Results
          entry={view.entry}
          nextEntry={nextEntry(view.entry)}
          isLastInGroup={isLastInGroup(view.entry)}
          state={view.state}
          previousBest={view.previousBest}
          onRestart={() =>
            setView({ name: "type", entry: view.entry, runId: Date.now() })
          }
          onNext={() =>
            setView({ name: "type", entry: nextEntry(view.entry), runId: 0 })
          }
          onBack={() => setView({ name: "select" })}
        />
      )}

      {view.name === "group-summary" && (
        <GroupSummary
          label={view.label}
          entries={view.pool}
          progress={progress}
          avgWpm={view.avgWpm}
          avgAccuracy={view.avgAccuracy}
          best={view.best}
          isNewBest={view.isNewBest}
          onContinue={() =>
            setView({ name: "type", entry: view.pool[0], runId: Date.now() })
          }
          onBack={() => setView({ name: "select" })}
        />
      )}

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {welcomeOpen && view.name === "select" && (
        <Welcome onStart={() => closeWelcome(true)} onDismiss={() => closeWelcome(false)} />
      )}
      <MobileNotice />
    </main>
  );
}
