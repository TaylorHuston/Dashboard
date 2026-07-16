import { markdown } from "@codemirror/lang-markdown";
import { Compartment, EditorState } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  keymap,
  type DecorationSet,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { basicSetup } from "codemirror";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  readableMarkdownRanges,
  rangeTouchesActiveLine,
  type ReadableMarkdownRange,
} from "./markdownPresentation.js";

export type MarkdownEditorMode = "raw" | "readable";
export type MarkdownEditorStatus =
  | "idle"
  | "saving"
  | "saved"
  | "read-only"
  | "conflict"
  | "error";

export interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Stable identity of the opened source. Changing it starts a new undo history. */
  sourceIdentity?: string;
  /** Parent-owned explicit save command. Omit only during the App integration transition. */
  onSave?: () => void;
  canSave?: boolean;
  status?: MarkdownEditorStatus;
  message?: string;
  onReload?: () => void;
  sourceLabel?: string;
}

type MarkerKind = "unordered" | "ordered" | "task" | "rule";

class ReadableMarkerWidget extends WidgetType {
  constructor(
    private readonly kind: MarkerKind,
    private readonly source: string,
    private readonly checked = false,
  ) {
    super();
  }

  eq(other: ReadableMarkerWidget): boolean {
    return (
      other.kind === this.kind &&
      other.source === this.source &&
      other.checked === this.checked
    );
  }

  toDOM(): HTMLElement {
    const marker = document.createElement("span");
    marker.className = `cm-readable-marker cm-readable-${this.kind}-marker${this.checked ? " is-checked" : ""}`;
    marker.dataset.source = this.source;

    if (this.kind === "rule") {
      marker.setAttribute("role", "separator");
      marker.setAttribute("aria-label", `Horizontal rule, source ${this.source.trim()}`);
      return marker;
    }

    marker.setAttribute("role", "img");
    if (this.kind === "unordered") {
      marker.textContent = "•";
      marker.setAttribute("aria-label", `Unordered list marker, source ${this.source.trim()}`);
    } else if (this.kind === "ordered") {
      marker.textContent = this.source.trim();
      marker.setAttribute("aria-label", `Ordered list marker, source ${this.source.trim()}`);
    } else {
      marker.textContent = this.checked ? "☑" : "☐";
      marker.setAttribute(
        "aria-label",
        `${this.checked ? "Checked" : "Unchecked"} task marker, source ${this.source.trim()}`,
      );
    }
    return marker;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

function rangeTouchesVisibleLine(
  view: EditorView,
  range: Pick<ReadableMarkdownRange, "from" | "to">,
): boolean {
  const fromLine = view.state.doc.lineAt(range.from).number;
  const toLine = view.state.doc.lineAt(Math.max(range.from, range.to - 1)).number;

  return view.visibleRanges.some((visible) => {
    const visibleFromLine = view.state.doc.lineAt(visible.from).number;
    const visibleToLine = view.state.doc.lineAt(visible.to).number;
    return visibleFromLine <= toLine && visibleToLine >= fromLine;
  });
}

function readableDecorations(view: EditorView): DecorationSet {
  const decorations = [];

  for (const visible of view.visibleRanges) {
    for (const range of readableMarkdownRanges(view.state, visible)) {
      if (rangeTouchesActiveLine(view.state, range)) {
        continue;
      }
      if (!rangeTouchesVisibleLine(view, range)) {
        continue;
      }

      const line = view.state.doc.lineAt(range.from);
      switch (range.kind) {
        case "heading":
          decorations.push(
            Decoration.line({ class: `cm-readable-heading cm-readable-h${range.level}` }).range(
              line.from,
            ),
          );
          break;
        case "syntax":
        case "fence-marker":
          if (range.kind === "fence-marker") {
            decorations.push(Decoration.line({ class: "cm-readable-fence" }).range(line.from));
          }
          decorations.push(
            Decoration.replace({ class: "cm-readable-syntax" }).range(range.from, range.to),
          );
          break;
        case "strong":
        case "emphasis":
        case "code":
        case "link":
          decorations.push(
            Decoration.mark({ class: `cm-readable-${range.kind}` }).range(range.from, range.to),
          );
          break;
        case "quote-marker":
          decorations.push(Decoration.line({ class: "cm-readable-quote" }).range(line.from));
          decorations.push(
            Decoration.replace({ class: "cm-readable-syntax" }).range(range.from, range.to),
          );
          break;
        case "horizontal-rule":
          decorations.push(
            Decoration.replace({
              widget: new ReadableMarkerWidget("rule", range.source),
            }).range(range.from, range.to),
          );
          break;
        case "task-marker":
          decorations.push(
            Decoration.line({
              class: `cm-readable-task${range.checked ? " is-complete" : ""}`,
            }).range(line.from),
          );
          decorations.push(
            Decoration.replace({
              widget: new ReadableMarkerWidget("task", range.source, range.checked),
            }).range(range.from, range.to),
          );
          break;
        case "ordered-marker":
        case "unordered-marker":
          decorations.push(Decoration.line({ class: "cm-readable-list" }).range(line.from));
          decorations.push(
            Decoration.replace({
              widget: new ReadableMarkerWidget(
                range.kind === "ordered-marker" ? "ordered" : "unordered",
                range.source,
              ),
            }).range(range.from, range.to),
          );
          break;
      }
    }
  }

  return Decoration.set(decorations, true);
}

const readablePresentation = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = readableDecorations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet || update.viewportChanged) {
        this.decorations = readableDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

function modeExtensions(mode: MarkdownEditorMode, sourceLabel: string) {
  return [
    EditorView.contentAttributes.of({
      "aria-label": `${mode === "raw" ? "Raw" : "Readable"} ${sourceLabel}`,
    }),
    EditorView.editorAttributes.of({
      class: mode === "raw" ? "cm-markdown-raw" : "cm-markdown-readable",
    }),
    ...(mode === "readable" ? [readablePresentation] : []),
  ];
}

export function MarkdownEditor({
  value,
  onChange,
  sourceIdentity = "selected-note",
  onSave,
  canSave = true,
  status = "idle",
  message = "",
  onReload,
  sourceLabel = "Markdown source",
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<MarkdownEditorMode>("readable");
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSave);
  const saveEnabledRef = useRef(Boolean(onSave) && canSave && status !== "saving");
  const sourceIdentityRef = useRef(sourceIdentity);
  const modeCompartment = useRef(new Compartment());
  const editableCompartment = useRef(new Compartment());
  const modeRestoreRef = useRef<{ focus: boolean; scrollTop: number } | null>(null);
  const saveRestoreRef = useRef<{ focus: boolean; scrollTop: number } | null>(null);
  const modeRef = useRef(mode);
  const sourceLabelRef = useRef(sourceLabel);
  const isSaving = status === "saving";
  const showToolbar = Boolean(onSave);
  const visibleMessage = message || (canSave && status === "idle" ? "Unsaved changes." : "");

  function createEditorState(doc: string, editable: boolean): EditorState {
    return EditorState.create({
      doc,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        modeCompartment.current.of(modeExtensions(modeRef.current, sourceLabelRef.current)),
        editableCompartment.current.of(EditorView.editable.of(editable)),
        keymap.of([
          {
            key: "Mod-s",
            preventDefault: true,
            run: () => {
              if (saveEnabledRef.current) {
                onSaveRef.current?.();
              }
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });
  }

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    saveEnabledRef.current = Boolean(onSave) && canSave && status !== "saving";
  }, [canSave, onSave, status]);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const editor = new EditorView({
      parent: hostRef.current,
      state: createEditorState(value, !isSaving),
    });
    viewRef.current = editor;

    return () => {
      editor.destroy();
      viewRef.current = null;
    };
    // The view lifecycle is intentionally independent of presentation and props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    if (sourceIdentityRef.current !== sourceIdentity) {
      sourceIdentityRef.current = sourceIdentity;
      setMode("readable");
      // Reusing the view with a fresh state clears history so undo never crosses notes.
      view.setState(createEditorState(value, !isSaving));
      return;
    }

    if (view.state.doc.toString() === value) {
      return;
    }

    const hadFocus = view.hasFocus;
    const scrollTop = view.scrollDOM.scrollTop;
    // Parent-driven replacements (for example accepted reload) start a fresh
    // history and do not trigger the local update listener.
    view.setState(createEditorState(value, !isSaving));
    view.scrollDOM.scrollTop = scrollTop;
    if (hadFocus) {
      view.focus();
    }
  }, [sourceIdentity, value]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }
    modeRef.current = mode;
    sourceLabelRef.current = sourceLabel;
    view.dispatch({
      effects: modeCompartment.current.reconfigure(modeExtensions(mode, sourceLabel)),
    });
    const restore = modeRestoreRef.current;
    if (restore) {
      window.setTimeout(() => {
        view.scrollDOM.scrollTop = restore.scrollTop;
        if (restore.focus) {
          view.focus();
        }
      }, 0);
      modeRestoreRef.current = null;
    }
  }, [mode, sourceLabel]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }
    if (isSaving) {
      saveRestoreRef.current = {
        focus: view.hasFocus,
        scrollTop: view.scrollDOM.scrollTop,
      };
    }
    view.dispatch({
      effects: editableCompartment.current.reconfigure(EditorView.editable.of(!isSaving)),
    });
    if (!isSaving && saveRestoreRef.current) {
      const restore = saveRestoreRef.current;
      saveRestoreRef.current = null;
      window.setTimeout(() => {
        view.scrollDOM.scrollTop = restore.scrollTop;
        const activeElement = document.activeElement;
        const focusStayedWithEditor =
          activeElement === document.body ||
          activeElement === document.documentElement ||
          (activeElement ? view.dom.contains(activeElement) : false);
        if (restore.focus && focusStayedWithEditor) {
          view.focus();
        }
      }, 0);
    }
  }, [isSaving]);

  function selectMode(nextMode: MarkdownEditorMode) {
    const view = viewRef.current;
    if (view) {
      modeRestoreRef.current = {
        focus: view.hasFocus,
        scrollTop: view.scrollDOM.scrollTop,
      };
    }
    setMode(nextMode);
  }

  return (
    <div
      className={`markdown-editor markdown-editor-${mode}`}
      data-mode={mode}
      data-state={status}
      aria-busy={isSaving || undefined}
    >
      {showToolbar ? (
        <div className="markdown-editor-toolbar" role="toolbar" aria-label="Markdown editor controls">
          <div className="editor-mode-toggle" role="group" aria-label="Markdown editing mode">
            {(["raw", "readable"] as const).map((candidate) => (
              <button
                type="button"
                key={candidate}
                className={mode === candidate ? "active" : undefined}
                aria-pressed={mode === candidate}
                onPointerDown={(event) => {
                  const view = viewRef.current;
                  if (view) {
                    modeRestoreRef.current = {
                      focus: view.hasFocus,
                      scrollTop: view.scrollDOM.scrollTop,
                    };
                    // Keep pointer activation from moving focus to the toolbar
                    // before the compartment reconfiguration completes.
                    event.preventDefault();
                  }
                }}
                onClick={() => selectMode(candidate)}
              >
                {candidate === "raw" ? "Raw" : "Readable"}
              </button>
            ))}
          </div>
          <div className="markdown-editor-status-actions">
            {visibleMessage ? (
              <p
                className="save-message"
                data-state={status}
                role={status === "conflict" || status === "error" ? "alert" : "status"}
              >
                {visibleMessage}
              </p>
            ) : null}
            <div className="markdown-editor-actions">
              {(status === "conflict" || status === "error") && onReload ? (
                <button type="button" onClick={onReload}>
                  Reload source
                </button>
              ) : null}
              <button type="button" onClick={onSave} disabled={isSaving || !canSave}>
                {isSaving ? "Saving" : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <div ref={hostRef} className="markdown-editor-host" />
    </div>
  );
}
