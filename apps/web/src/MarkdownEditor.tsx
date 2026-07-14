import { basicSetup, EditorView } from "codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { useEffect, useRef } from "react";
import {
  Decoration,
  type DecorationSet,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  presentationMode?: "raw" | "rendered";
}

class TaskCheckboxWidget extends WidgetType {
  constructor(private readonly checked: boolean) {
    super();
  }

  toDOM() {
    const checkbox = document.createElement("span");
    checkbox.className = this.checked ? "cm-task-checkbox checked" : "cm-task-checkbox";
    checkbox.setAttribute("aria-hidden", "true");
    return checkbox;
  }
}

class BulletListMarkerWidget extends WidgetType {
  toDOM() {
    const marker = document.createElement("span");
    marker.className = "cm-rendered-bullet";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = "•";
    return marker;
  }
}

function renderedMarkdownDecorations(view: EditorView): DecorationSet {
  const decorations = [];
  const text = view.state.doc.toString();
  const frontmatterEnd = text.startsWith("---\n") ? text.indexOf("\n---", 4) : -1;

  for (const { from, to } of view.visibleRanges) {
    let position = from;

    while (position <= to) {
      const line = view.state.doc.lineAt(position);
      const lineText = line.text;
      const isFrontmatter =
        frontmatterEnd !== -1 && line.from <= frontmatterEnd + 4;
      const heading = /^(#{1,6})\s+/.exec(lineText);

      if (isFrontmatter) {
        decorations.push(Decoration.line({ class: "cm-rendered-frontmatter" }).range(line.from));
      } else if (heading) {
        decorations.push(
          Decoration.line({ class: `cm-rendered-heading cm-rendered-h${heading[1].length}` }).range(
            line.from,
          ),
        );
        decorations.push(
          Decoration.replace({ class: "cm-rendered-markdown-token" }).range(
            line.from,
            line.from + heading[0].length,
          ),
        );
      }

      for (const match of lineText.matchAll(/\*\*([^*\n]+)\*\*/g)) {
        if (match.index !== undefined) {
          const start = line.from + match.index;
          const end = start + match[0].length;
          decorations.push(
            Decoration.mark({ class: "cm-rendered-strong" }).range(
              start + 2,
              end - 2,
            ),
          );
          decorations.push(Decoration.replace({ class: "cm-rendered-markdown-token" }).range(start, start + 2));
          decorations.push(Decoration.replace({ class: "cm-rendered-markdown-token" }).range(end - 2, end));
        }
      }

      for (const match of lineText.matchAll(/`([^`\n]+)`/g)) {
        if (match.index !== undefined) {
          const start = line.from + match.index;
          const end = start + match[0].length;
          decorations.push(
            Decoration.mark({ class: "cm-rendered-code" }).range(
              start + 1,
              end - 1,
            ),
          );
          decorations.push(Decoration.replace({ class: "cm-rendered-markdown-token" }).range(start, start + 1));
          decorations.push(Decoration.replace({ class: "cm-rendered-markdown-token" }).range(end - 1, end));
        }
      }

      for (const match of lineText.matchAll(/(^|\s)- \[([ xX])\]/g)) {
        if (match.index !== undefined) {
          const checkboxStart = line.from + match.index + match[1].length + 2;
          decorations.push(
            Decoration.replace({
              widget: new TaskCheckboxWidget(match[2].toLowerCase() === "x"),
            }).range(checkboxStart, checkboxStart + 3),
          );
        }
      }

      const bulletListItem = /^(\s*)- (?!\[[ xX]\]\s)/.exec(lineText);
      if (bulletListItem && !isFrontmatter) {
        const markerStart = line.from + bulletListItem[1].length;
        decorations.push(
          Decoration.replace({ widget: new BulletListMarkerWidget() }).range(markerStart, markerStart + 2),
        );
      }

      if (line.to + 1 > to) {
        break;
      }
      position = line.to + 1;
    }
  }

  return Decoration.set(decorations, true);
}

const renderedMarkdownPreview = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = renderedMarkdownDecorations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = renderedMarkdownDecorations(update.view);
      }
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
  },
);

export function MarkdownEditor({ value, onChange, presentationMode = "raw" }: MarkdownEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const editor = new EditorView({
      parent: hostRef.current,
      doc: value,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": presentationMode === "rendered" ? "Rendered Markdown source" : "Raw Markdown source",
        }),
        ...(presentationMode === "rendered" ? [renderedMarkdownPreview] : []),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    editorRef.current = editor;

    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, [presentationMode]);

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor || editor.state.doc.toString() === value) {
      return;
    }

    editor.dispatch({
      changes: {
        from: 0,
        to: editor.state.doc.length,
        insert: value,
      },
    });
  }, [value]);

  return (
    <div
      ref={hostRef}
      className={
        presentationMode === "rendered"
          ? "markdown-editor markdown-editor-rendered"
          : "markdown-editor markdown-editor-raw"
      }
    />
  );
}
