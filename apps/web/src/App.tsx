import { useCallback, useEffect, useMemo, useState } from "react";
import { MarkdownEditor } from "./MarkdownEditor.js";

interface NoteSummary {
  path: string;
  title: string;
  updatedAt: string;
}

interface MarkdownNote extends NoteSummary {
  content: string;
}

interface VaultTask {
  path: string;
  line: number;
  text: string;
  completed: boolean;
}

interface VaultSummary {
  vaultRoot: string;
  notes: number;
  tasks: number;
  readonly: boolean;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export function App() {
  const [summary, setSummary] = useState<VaultSummary | null>(null);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [tasks, setTasks] = useState<VaultTask[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<MarkdownNote | null>(null);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("Loading fixture vault...");
  const [error, setError] = useState<string | null>(null);

  const selectedChanged = useMemo(
    () => Boolean(selectedNote && selectedNote.content !== draft),
    [draft, selectedNote],
  );

  const refresh = useCallback(async () => {
    try {
      const [nextSummary, nextNotes, nextTasks] = await Promise.all([
        getJson<VaultSummary>("/api/vault/summary"),
        getJson<NoteSummary[]>("/api/notes"),
        getJson<VaultTask[]>("/api/tasks"),
      ]);

      setSummary(nextSummary);
      setNotes(nextNotes);
      setTasks(nextTasks);
      setSelectedPath((current) => current ?? nextNotes[0]?.path ?? null);
      setStatus(`Loaded ${nextNotes.length} notes from local vault`);
      setError(null);
    } catch (currentError) {
      setError(currentError instanceof Error ? currentError.message : "Failed to load vault");
      setStatus("Local API unavailable");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!selectedPath) {
      return;
    }

    getJson<MarkdownNote>(`/api/notes/read?path=${encodeURIComponent(selectedPath)}`)
      .then((note) => {
        setSelectedNote(note);
        setDraft(note.content);
        setError(null);
      })
      .catch((currentError: unknown) => {
        setError(currentError instanceof Error ? currentError.message : "Failed to read note");
      });
  }, [selectedPath]);

  async function saveNote() {
    if (!selectedNote) {
      return;
    }

    try {
      const response = await fetch("/api/notes/write", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: selectedNote.path, content: draft }),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? `${response.status} ${response.statusText}`);
      }

      const saved = (await response.json()) as MarkdownNote;
      setSelectedNote(saved);
      setDraft(saved.content);
      setStatus(`Saved ${saved.path}`);
      await refresh();
    } catch (currentError) {
      setError(currentError instanceof Error ? currentError.message : "Failed to save note");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Local vault workbench</p>
          <h1>Dashboard</h1>
        </div>
        <div className="runtime">
          <span className={summary?.readonly ? "badge badge-muted" : "badge badge-live"}>
            {summary?.readonly ? "Read-only" : "Read-write"}
          </span>
          <span>{summary ? `${summary.notes} notes` : "No vault"}</span>
          <span>{summary ? `${summary.tasks} tasks` : ""}</span>
        </div>
      </header>

      <section className="status-row" aria-live="polite">
        <span>{status}</span>
        {summary ? <code>{summary.vaultRoot}</code> : null}
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="workspace-grid">
        <aside className="panel note-list" aria-label="Markdown notes">
          <div className="panel-heading">
            <h2>Notes</h2>
            <button type="button" onClick={() => void refresh()}>
              Refresh
            </button>
          </div>
          <nav>
            {notes.map((note) => (
              <button
                key={note.path}
                type="button"
                className={note.path === selectedPath ? "note-row active" : "note-row"}
                onClick={() => setSelectedPath(note.path)}
              >
                <span>{note.title}</span>
                <small>{note.path}</small>
              </button>
            ))}
          </nav>
        </aside>

        <section className="panel editor-panel" aria-label="Markdown editor">
          <div className="panel-heading">
            <div>
              <h2>{selectedNote?.title ?? "No note selected"}</h2>
              <p>{selectedNote?.path ?? "Select a Markdown note from the vault."}</p>
            </div>
            <button
              type="button"
              disabled={!selectedChanged || summary?.readonly}
              onClick={() => void saveNote()}
            >
              Save
            </button>
          </div>
          <MarkdownEditor value={draft} onChange={setDraft} />
        </section>

        <aside className="panel task-list" aria-label="Vault tasks">
          <div className="panel-heading">
            <h2>Tasks</h2>
          </div>
          <div className="tasks">
            {tasks.length === 0 ? <p>No Markdown tasks found.</p> : null}
            {tasks.map((task) => (
              <button
                key={`${task.path}:${task.line}`}
                type="button"
                className={task.completed ? "task-row completed" : "task-row"}
                onClick={() => setSelectedPath(task.path)}
              >
                <span>{task.completed ? "Done" : "Open"}</span>
                <strong>{task.text}</strong>
                <small>
                  {task.path}:{task.line}
                </small>
              </button>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}
