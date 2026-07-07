import { useEffect, useState } from "preact/hooks";
import { TextSelect } from "./components/TextSelect";
import { TypingArea } from "./components/TypingArea";
import { Results } from "./components/Results";
import type { TextEntry, TypingState } from "./lib/types";
import { computeStats } from "./lib/typing-engine";
import { loadProgress, saveResult } from "./lib/progress";
import type { ProgressMap } from "./lib/progress";
import textsJson from "./data/texts.json";

const entries = textsJson as TextEntry[];

function nextEntry(current: TextEntry): TextEntry {
  const cat = current.category ?? "verse";
  const pool = entries.filter((e) => (e.category ?? "verse") === cat);
  const next = pool.find((e) => e.order === current.order + 1);
  return next ?? pool[0];
}

type View =
  | { name: "select" }
  | { name: "type"; entry: TextEntry; runId: number }
  | { name: "results"; entry: TextEntry; state: TypingState };

export function App() {
  const [view, setView] = useState<View>({ name: "select" });
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());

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
    <main class={`app${view.name === "select" ? " app--select" : ""}`}>
      {view.name === "select" && (
        <TextSelect
          progress={progress}
          onSelect={(entry) => setView({ name: "type", entry, runId: 0 })}
        />
      )}

      {view.name === "type" && (
        <TypingArea
          key={`${view.entry.id}-${view.runId}`}
          text={view.entry.text}
          entry={view.entry}
          onBack={() => setView({ name: "select" })}
          onComplete={(state) => {
            const stats = computeStats(state, Date.now());
            setProgress(saveResult(view.entry.id, stats.wpm, stats.accuracy));
            setView({ name: "results", entry: view.entry, state });
          }}
        />
      )}

      {view.name === "results" && (
        <Results
          entry={view.entry}
          nextEntry={nextEntry(view.entry)}
          state={view.state}
          onRestart={() =>
            setView({ name: "type", entry: view.entry, runId: Date.now() })
          }
          onNext={() =>
            setView({ name: "type", entry: nextEntry(view.entry), runId: 0 })
          }
          onBack={() => setView({ name: "select" })}
        />
      )}
    </main>
  );
}
