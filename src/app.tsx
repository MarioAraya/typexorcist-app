import { useState } from "preact/hooks";
import { TextSelect } from "./components/TextSelect";
import { TypingArea } from "./components/TypingArea";
import { Results } from "./components/Results";
import type { TextEntry, TypingState } from "./lib/types";
import textsJson from "./data/texts.json";

const entries = textsJson as TextEntry[];

function nextEntry(current: TextEntry): TextEntry {
  const next = entries.find((e) => e.order === current.order + 1);
  return next ?? entries[0]; // wrap: after Lilith → Caesar
}

type View =
  | { name: "select" }
  | { name: "type"; entry: TextEntry; runId: number }
  | { name: "results"; entry: TextEntry; state: TypingState };

export function App() {
  const [view, setView] = useState<View>({ name: "select" });

  return (
    <main class="app">
      {view.name === "select" && (
        <TextSelect
          onSelect={(entry) => setView({ name: "type", entry, runId: 0 })}
        />
      )}

      {view.name === "type" && (
        <>
          <TypingArea
            key={`${view.entry.id}-${view.runId}`}
            text={view.entry.text}
            onComplete={(state) =>
              setView({ name: "results", entry: view.entry, state })
            }
          />
          <button
            class="btn btn-ghost back-btn"
            type="button"
            onClick={() => setView({ name: "select" })}
          >
            ← back
          </button>
        </>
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
