import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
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

async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `${response.status} ${response.statusText}`;
  } catch {
    return `${response.status} ${response.statusText}`;
  }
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
  const [vaultPathInput, setVaultPathInput] = useState("");
  const [vaultMessage, setVaultMessage] = useState("Loading vault path...");
  const [vaultRevision, setVaultRevision] = useState(0);
  const [isApplyingVault, setIsApplyingVault] = useState(false);

  const selectedChanged = useMemo(
    () => Boolean(selectedNote && selectedNote.content !== draft),
    [draft, selectedNote],
  );

  const refresh = useCallback(async (options: { resetSelection?: boolean } = {}) => {
    try {
      const [nextSummary, nextNotes, nextTasks] = await Promise.all([
        getJson<VaultSummary>("/api/vault/summary"),
        getJson<NoteSummary[]>("/api/notes"),
        getJson<VaultTask[]>("/api/tasks"),
      ]);

      setSummary(nextSummary);
      setVaultPathInput(nextSummary.vaultRoot);
      setVaultMessage(`Active vault: ${nextSummary.vaultRoot}`);
      setNotes(nextNotes);
      setTasks(nextTasks);
      setSelectedPath((current) =>
        options.resetSelection ? nextNotes[0]?.path ?? null : current ?? nextNotes[0]?.path ?? null,
      );

      if (options.resetSelection && nextNotes.length === 0) {
        setSelectedNote(null);
        setDraft("");
      }

      setStatus(`Loaded ${nextNotes.length} notes from local vault`);
      setError(null);
    } catch (currentError) {
      setError(currentError instanceof Error ? currentError.message : "Failed to load vault");
      setStatus("Local API unavailable");
      setVaultMessage("Vault path unavailable");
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
  }, [selectedPath, vaultRevision]);

  async function applyVaultPath(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextPath = vaultPathInput.trim();

    if (!nextPath) {
      setVaultMessage("Enter a local vault directory path.");
      return;
    }

    setIsApplyingVault(true);
    setVaultMessage("Applying vault path...");

    try {
      const response = await fetch("/api/vault/root", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: nextPath }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const nextSummary = (await response.json()) as VaultSummary;
      setSummary(nextSummary);
      setVaultPathInput(nextSummary.vaultRoot);
      setVaultMessage(`Active vault: ${nextSummary.vaultRoot}`);
      setStatus(`Loaded ${nextSummary.notes} notes from selected vault`);
      setVaultRevision((current) => current + 1);
      await refresh({ resetSelection: true });
    } catch (currentError) {
      setVaultMessage(
        currentError instanceof Error ? currentError.message : "Failed to apply vault path",
      );
      setError(null);
    } finally {
      setIsApplyingVault(false);
    }
  }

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
        throw new Error(await readApiError(response));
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
    <div className="app-shell">
      <aside className="file-browser" aria-label="File browser">
        <div className="brand">
          <strong>Dashboard</strong>
          <span className={summary?.readonly ? "mode mode-readonly" : "mode mode-write"}>
            {summary?.readonly ? "Read-only" : "Read-write"}
          </span>
        </div>

        <label htmlFor="file-search">Search Files</label>
        <input
          id="file-search"
          className="search"
          name="file-search"
          type="search"
          autoComplete="off"
          value={selectedNote?.title ?? ""}
          readOnly
        />

        <form className="vault-form" onSubmit={(event) => void applyVaultPath(event)}>
          <label htmlFor="vault-path">Vault Path</label>
          <div className="vault-input-row">
            <input
              id="vault-path"
              name="vault-path"
              type="text"
              autoComplete="off"
              value={vaultPathInput}
              onChange={(event) => setVaultPathInput(event.target.value)}
              aria-describedby="vault-path-status"
              disabled={isApplyingVault}
            />
            <button type="submit" disabled={isApplyingVault}>
              {isApplyingVault ? "Applying" : "Apply"}
            </button>
          </div>
          <div id="vault-path-status" className="vault-status" aria-live="polite">
            {vaultMessage}
          </div>
          {summary ? (
            <button
              className="vault-reset"
              type="button"
              onClick={() => {
                setVaultPathInput(summary.vaultRoot);
                setVaultMessage(`Active vault: ${summary.vaultRoot}`);
              }}
              disabled={isApplyingVault}
            >
              Reset
            </button>
          ) : null}
        </form>

        <section className="tree-section">
          <div className="section-heading">
            <h2>Vault</h2>
            <button type="button" onClick={() => void refresh()}>
              Refresh
            </button>
          </div>
          <nav className="file-tree" aria-label="Markdown notes">
            {notes.map((note) => (
              <button
                key={note.path}
                type="button"
                className={note.path === selectedPath ? "file-row active" : "file-row"}
                onClick={() => setSelectedPath(note.path)}
              >
                <span aria-hidden="true">·</span>
                <span>
                  <strong>{note.title}</strong>
                  <small>{note.path}</small>
                </span>
              </button>
            ))}
          </nav>
        </section>
      </aside>

      <main className="editor-shell">
        <header className="topbar">
          <div className="titleline">
            <strong>{selectedNote?.title ?? "No Note Selected"}</strong>
            <small>{selectedNote?.path ?? "Select a Markdown note from the vault."}</small>
            {summary ? <small>{summary.vaultRoot}</small> : null}
          </div>
          <div className="actions">
            <button type="button">Raw</button>
            <button type="button">History</button>
            <button
              type="button"
              className="primary"
              disabled={!selectedChanged || summary?.readonly}
              onClick={() => void saveNote()}
            >
              Save Note
            </button>
          </div>
        </header>

        {error ? <div className="error-banner">{error}</div> : null}

        <section className="editor-wrap" aria-label="Markdown editor">
          <div className="document">
            <div className="page-title">{selectedNote?.title ?? "Dashboard"}</div>
            <div className="metadata-line" aria-label="Note metadata">
              <span>{summary?.readonly ? "read-only fixture" : "read-write"}</span>
              <span>{summary ? `${summary.notes} notes` : "no vault"}</span>
              <span>{summary ? `${summary.tasks} tasks` : "tasks pending"}</span>
            </div>
            <MarkdownEditor value={draft} onChange={setDraft} />
          </div>
        </section>

        <footer className="status-row" aria-live="polite">
          <span>{status}</span>
          {summary ? <code>{summary.vaultRoot}</code> : null}
        </footer>
      </main>

      <aside className="rightbar" aria-label="Note properties">
        <section className="panel">
          <h2>Properties</h2>
          <div className="property">
            <span>Status</span>
            <span>{selectedChanged ? "Unsaved" : "Saved"}</span>
          </div>
          <div className="property">
            <span>Mode</span>
            <span>{summary?.readonly ? "Read-only" : "Read-write"}</span>
          </div>
          <div className="property">
            <span>Path</span>
            <span>{selectedNote?.path ?? "None"}</span>
          </div>
          <div className="property">
            <span>Updated</span>
            <span>{selectedNote ? new Date(selectedNote.updatedAt).toLocaleString() : "Unknown"}</span>
          </div>
        </section>

        <section className="panel">
          <h2>Tasks</h2>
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
        </section>

        <section className="panel">
          <h2>Commands</h2>
          <button className="command-row" type="button">
            <span aria-hidden="true">↗</span>
            <span>Open in Obsidian</span>
          </button>
          <button className="command-row" type="button">
            <span aria-hidden="true">⌘</span>
            <span>Copy Markdown Path</span>
          </button>
        </section>
      </aside>
    </div>
  );
}
