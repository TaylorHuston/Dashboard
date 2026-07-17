import { markdown } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";
import {
  Compartment,
  EditorState,
  Facet,
  RangeSet,
  StateEffect,
  StateField,
  type Extension,
} from "@codemirror/state";
import {
  Decoration,
  EditorView,
  GutterMarker,
  keymap,
  lineNumberMarkers,
  type DecorationSet,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { basicSetup } from "codemirror";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./components/Button/Button.js";
import {
  dashboardMarkdownExtensions,
  readableMarkdownRanges,
  rangeTouchesActiveLine,
  type ReadableMarkdownRange,
} from "./markdownPresentation.js";
import { applyMarkdownDocumentChanges } from "./markdownSource.js";
import type {
  CompleteNoteWikilink,
  WikilinkResolution,
} from "./wikilinks.js";

export type MarkdownEditorMode = "source" | "rendered";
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
  /** Parent-owned command that immediately flushes a pending autosave. */
  onFlush?: () => void;
  canFlush?: boolean;
  status?: MarkdownEditorStatus;
  message?: string;
  onRetry?: () => void;
  onReload?: () => void;
  sourceLabel?: string;
  resolveWikilink?: (wikilink: CompleteNoteWikilink) => WikilinkResolution;
  onOpenWikilink?: (path: string) => void;
  /** Changes when parent-owned note inventory resolution may have changed. */
  wikilinkResolutionKey?: string;
  /** Reports the live inset from the editor edge to CodeMirror's text column. */
  onTextInsetChange?: (inset: number) => void;
}

interface CurrentRef<T> {
  current: T;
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

class ReadableWikilinkWidget extends WidgetType {
  constructor(
    private readonly resolution: WikilinkResolution,
    private readonly onOpenRef: CurrentRef<((path: string) => void) | undefined>,
  ) {
    super();
  }

  eq(other: ReadableWikilinkWidget): boolean {
    const left = this.resolution;
    const right = other.resolution;
    return (
      left.status === right.status
      && left.displayText === right.displayText
      && left.fragment?.kind === right.fragment?.kind
      && left.fragment?.value === right.fragment?.value
      && (left.status !== "resolved" || (right.status === "resolved" && left.path === right.path))
    );
  }

  toDOM(): HTMLElement {
    if (this.resolution.status !== "resolved") {
      const unavailable = document.createElement("span");
      unavailable.className = `cm-readable-wikilink is-${this.resolution.status}`;
      unavailable.textContent = this.resolution.displayText;
      unavailable.setAttribute("aria-disabled", "true");
      unavailable.setAttribute(
        "aria-label",
        `${this.resolution.displayText}, ${this.resolution.status === "missing" ? "note not found" : "multiple matching notes"}`,
      );
      return unavailable;
    }

    const link = document.createElement("a");
    link.className = "cm-readable-wikilink is-resolved";
    link.href = "#";
    link.textContent = this.resolution.displayText;
    link.setAttribute("aria-label", `Open note ${this.resolution.displayText}`);
    const targetPath = this.resolution.path;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.onOpenRef.current?.(targetPath);
    });
    return link;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

class AccessibleTableSyntaxWidget extends WidgetType {
  constructor(private readonly source: string) {
    super();
  }

  eq(other: AccessibleTableSyntaxWidget): boolean {
    return other.source === this.source;
  }

  toDOM(): HTMLElement {
    const syntax = document.createElement("span");
    syntax.className = "cm-readable-table-syntax-source";
    syntax.textContent = this.source;
    syntax.setAttribute("role", "group");
    syntax.setAttribute("aria-label", this.source);
    return syntax;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

type TableCellRange = Extract<ReadableMarkdownRange, { kind: "table-cell" }>;
type TableInlineRange = Extract<
  ReadableMarkdownRange,
  { kind: "syntax" | "strong" | "emphasis" | "code" | "link" | "wikilink" }
>;

interface ReadableTableCellModel {
  range: TableCellRange;
  inline: TableInlineRange[];
}

function appendReadableTableCellContent(
  cell: HTMLElement,
  model: ReadableTableCellModel,
  resolveRef: CurrentRef<(wikilink: CompleteNoteWikilink) => WikilinkResolution>,
  onOpenRef: CurrentRef<((path: string) => void) | undefined>,
) {
  const boundaries = new Set([model.range.from, model.range.to]);
  for (const range of model.inline) {
    boundaries.add(Math.max(model.range.from, range.from));
    boundaries.add(Math.min(model.range.to, range.to));
  }
  const positions = [...boundaries].sort((left, right) => left - right);
  const emittedWikilinks = new Set<number>();

  for (let index = 0; index < positions.length - 1; index += 1) {
    const from = positions[index];
    const to = positions[index + 1];
    if (to <= from) continue;
    const wikilink = model.inline.find((range) =>
      range.kind === "wikilink" && range.from <= from && range.to >= to
    );
    if (wikilink?.kind === "wikilink") {
      if (!emittedWikilinks.has(wikilink.from)) {
        cell.append(new ReadableWikilinkWidget(
          resolveRef.current(wikilink.wikilink),
          onOpenRef,
        ).toDOM());
        emittedWikilinks.add(wikilink.from);
      }
      continue;
    }
    if (model.inline.some((range) =>
      range.kind === "syntax" && range.from <= from && range.to >= to
    )) {
      continue;
    }

    const text = visuallyUnescapeTablePipes(
      model.range.source.slice(from - model.range.from, to - model.range.from),
    );
    const classes = model.inline.flatMap((range) => {
      if (range.from > from || range.to < to || range.kind === "syntax" || range.kind === "wikilink") {
        return [];
      }
      return [`cm-readable-${range.kind}`];
    });
    if (classes.length === 0) {
      cell.append(document.createTextNode(text));
    } else {
      const span = document.createElement("span");
      span.className = [...new Set(classes)].join(" ");
      span.textContent = text;
      cell.append(span);
    }
  }
}

function visuallyUnescapeTablePipes(source: string): string {
  let result = "";

  for (let index = 0; index < source.length;) {
    if (source[index] !== "\\") {
      result += source[index];
      index += 1;
      continue;
    }

    const slashFrom = index;
    while (source[index] === "\\") index += 1;
    const slashCount = index - slashFrom;
    if (source[index] === "|" && slashCount % 2 === 1) {
      result += "\\".repeat(Math.floor(slashCount / 2));
      result += "|";
      index += 1;
      continue;
    }

    result += "\\".repeat(slashCount);
  }

  return result;
}

class ReadableTableRowWidget extends WidgetType {
  private readonly signature: string;

  constructor(
    private readonly from: number,
    private readonly source: string,
    private readonly header: boolean,
    private readonly columns: number,
    private readonly cells: ReadableTableCellModel[],
    private readonly resolveRef: CurrentRef<(wikilink: CompleteNoteWikilink) => WikilinkResolution>,
    private readonly onOpenRef: CurrentRef<((path: string) => void) | undefined>,
  ) {
    super();
    this.signature = cells.map(({ range, inline }) => [
      range.column,
      range.alignment,
      range.source,
      ...inline.map((item) => {
        if (item.kind !== "wikilink") return `${item.kind}:${item.source}`;
        const resolution = resolveRef.current(item.wikilink);
        return `${item.kind}:${item.source}:${resolution.status}:${resolution.status === "resolved" ? resolution.path : ""}`;
      }),
    ].join(":")).join("|");
  }

  eq(other: ReadableTableRowWidget): boolean {
    return other.from === this.from
      && other.source === this.source
      && other.header === this.header
      && other.columns === this.columns
      && other.signature === this.signature;
  }

  toDOM(view: EditorView): HTMLElement {
    const row = document.createElement("span");
    row.className = `cm-readable-table-row${this.header ? " is-header" : ""}`;
    row.style.setProperty("--cm-table-columns", String(this.columns));
    row.dataset.source = this.source;
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", this.source);

    const source = document.createElement("span");
    source.className = "cm-readable-table-source";
    source.textContent = this.source;
    source.setAttribute("aria-hidden", "true");
    row.append(source);

    for (const model of this.cells) {
      const cell = document.createElement("span");
      cell.className = `cm-readable-table-cell${this.header ? " is-header" : ""} is-${model.range.alignment}`;
      cell.style.gridColumn = String(model.range.column + 1);
      cell.addEventListener("mousedown", (event) => {
        if ((event.target as Element).closest("a")) return;
        event.preventDefault();
        view.dispatch({ selection: { anchor: model.range.from }, scrollIntoView: true });
        view.focus();
      });
      appendReadableTableCellContent(cell, model, this.resolveRef, this.onOpenRef);
      row.append(cell);
    }
    return row;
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

function domEditorOwnsFocus(view: EditorView): boolean {
  const activeElement = view.dom.ownerDocument.activeElement;
  return activeElement !== null && view.dom.contains(activeElement);
}

function renderedEditorOwnsFocus(view: EditorView): boolean {
  const focusState = view.state.field(collapsedTableDelimiterLineNumberField, false);
  if (focusState) {
    return focusState.editorOwnsFocus;
  }
  return domEditorOwnsFocus(view);
}

function readableDecorations(
  view: EditorView,
  resolveRef: CurrentRef<(wikilink: CompleteNoteWikilink) => WikilinkResolution>,
  onOpenRef: CurrentRef<((path: string) => void) | undefined>,
): DecorationSet {
  const decorations = [];
  const ranges: ReadableMarkdownRange[] = [];

  for (const visible of view.visibleRanges) {
    for (const range of readableMarkdownRanges(view.state, visible)) {
      if (renderedEditorOwnsFocus(view) && rangeTouchesActiveLine(view.state, range)) {
        continue;
      }
      if (!rangeTouchesVisibleLine(view, range)) {
        continue;
      }

      ranges.push(range);
    }
  }

  const tableRows = ranges.filter((range): range is Extract<ReadableMarkdownRange, { kind: "table-row" }> =>
    range.kind === "table-row"
  );
  for (const row of tableRows) {
    const cells = ranges
      .filter((range): range is TableCellRange =>
        range.kind === "table-cell" && range.from >= row.from && range.to <= row.to
      )
      .map((range) => ({
        range,
        inline: ranges.filter((candidate): candidate is TableInlineRange =>
          ["syntax", "strong", "emphasis", "code", "link", "wikilink"].includes(candidate.kind)
          && candidate.from >= range.from
          && candidate.to <= range.to
        ),
      }));
    decorations.push(
      Decoration.replace({
        widget: new ReadableTableRowWidget(
          row.from,
          row.source,
          row.header,
          row.columns,
          cells,
          resolveRef,
          onOpenRef,
        ),
      }).range(row.from, row.to),
    );
  }

  for (const range of ranges) {
    const owningTableRow = tableRows.find((row) => range.from >= row.from && range.to <= row.to);
    if (owningTableRow) continue;

    const line = view.state.doc.lineAt(range.from);
    switch (range.kind) {
        case "table-row":
        case "table-cell":
        case "table-syntax":
          break;
        case "table-delimiter":
          decorations.push(
            Decoration.line({ class: "cm-readable-table-delimiter" }).range(line.from),
          );
          decorations.push(
            Decoration.replace({
              class: "cm-readable-table-syntax",
              widget: new AccessibleTableSyntaxWidget(range.source),
            }).range(range.from, range.to),
          );
          break;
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
        case "wikilink":
          decorations.push(
            Decoration.replace({
              widget: new ReadableWikilinkWidget(resolveRef.current(range.wikilink), onOpenRef),
            }).range(range.from, range.to),
          );
          break;
    }
  }

  return Decoration.set(decorations, true);
}

export function shouldRefreshRenderedDecorations(input: {
  docChanged: boolean;
  selectionSet: boolean;
  viewportChanged: boolean;
  focusChanged: boolean;
  presentationFocusChanged: boolean;
  startTree: unknown;
  currentTree: unknown;
}): boolean {
  return (
    input.docChanged ||
    input.selectionSet ||
    input.viewportChanged ||
    input.focusChanged ||
    input.presentationFocusChanged ||
    input.startTree !== input.currentTree
  );
}

const renderedDecorationRefreshObservers = Facet.define<() => void>();
const MAX_COLLAPSED_TABLE_DELIMITER_GUTTERS = 192;
interface RenderedEditorFocusState {
  contentFocused: boolean;
  editorOwnsFocus: boolean;
  refreshPresentation: boolean;
}

const renderedEditorFocus = StateEffect.define<RenderedEditorFocusState>();

class HiddenTableDelimiterLineNumber extends GutterMarker {
  eq(other: GutterMarker): boolean {
    return other instanceof HiddenTableDelimiterLineNumber;
  }

  toDOM(): Node {
    return document.createTextNode("");
  }
}

const hiddenTableDelimiterLineNumber = new HiddenTableDelimiterLineNumber();

function collapsedTableDelimiterLineNumbers(state: EditorState, editorFocused: boolean) {
  const markers: ReturnType<HiddenTableDelimiterLineNumber["range"]>[] = [];
  syntaxTree(state).iterate({
    enter(node) {
      if (
        markers.length >= MAX_COLLAPSED_TABLE_DELIMITER_GUTTERS
        || node.name !== "TableDelimiter"
        || node.node.parent?.name !== "Table"
      ) {
        return;
      }
      const line = state.doc.lineAt(node.from);
      const active = editorFocused && state.selection.ranges.some((selection) => {
        const fromLine = state.doc.lineAt(selection.from).number;
        const toLine = state.doc.lineAt(selection.to).number;
        return fromLine <= line.number && toLine >= line.number;
      });
      if (!active) {
        markers.push(hiddenTableDelimiterLineNumber.range(line.from));
      }
    },
  });
  return RangeSet.of(markers, true);
}

const collapsedTableDelimiterLineNumberField = StateField.define({
  create: (state) => ({
    contentFocused: false,
    editorOwnsFocus: false,
    markers: collapsedTableDelimiterLineNumbers(state, false),
  }),
  update: (value, transaction) => {
    let contentFocused = value.contentFocused;
    let editorOwnsFocus = value.editorOwnsFocus;
    for (const effect of transaction.effects) {
      if (effect.is(renderedEditorFocus)) {
        contentFocused = effect.value.contentFocused;
        editorOwnsFocus = effect.value.editorOwnsFocus;
      }
    }
    return {
      contentFocused,
      editorOwnsFocus,
      markers: collapsedTableDelimiterLineNumbers(transaction.state, contentFocused),
    };
  },
  provide: (field) => lineNumberMarkers.from(field, (value) => value.markers),
});

function updateRenderedEditorFocus(view: EditorView, next: RenderedEditorFocusState) {
  const current = view.state.field(collapsedTableDelimiterLineNumberField, false);
  if (
    current?.contentFocused === next.contentFocused
    && current.editorOwnsFocus === next.editorOwnsFocus
  ) {
    return;
  }
  view.dispatch({ effects: renderedEditorFocus.of(next) });
}

const renderedEditorFocusHandlers = EditorView.domEventHandlers({
  focusin(event, view) {
    const contentFocused = event.target === view.contentDOM;
    updateRenderedEditorFocus(view, {
      contentFocused,
      editorOwnsFocus: true,
      // CodeMirror's own focusChanged update refreshes presentation after
      // pointer selection settles; avoid rebuilding decorations mid-click.
      refreshPresentation: false,
    });
  },
  focusout(event, view) {
    const nextTarget = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    const editorOwnsFocus = nextTarget !== null && view.dom.contains(nextTarget);
    updateRenderedEditorFocus(view, {
      contentFocused: nextTarget === view.contentDOM,
      editorOwnsFocus,
      refreshPresentation: !editorOwnsFocus,
    });
  },
});

/** Browser/component diagnostic hook for observing real background-parser refreshes. */
export function observeRenderedDecorationRefresh(observer: () => void): Extension {
  return renderedDecorationRefreshObservers.of(observer);
}

function readablePresentation(
  resolveRef: CurrentRef<(wikilink: CompleteNoteWikilink) => WikilinkResolution>,
  onOpenRef: CurrentRef<((path: string) => void) | undefined>,
): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = readableDecorations(view, resolveRef, onOpenRef);
      }

      update(update: ViewUpdate) {
        const startTree = syntaxTree(update.startState);
        const currentTree = syntaxTree(update.state);
        const presentationFocusChanged = update.transactions.some((transaction) =>
          transaction.effects.some((effect) =>
            effect.is(renderedEditorFocus) && effect.value.refreshPresentation
          )
        );
        if (shouldRefreshRenderedDecorations({
          docChanged: update.docChanged,
          selectionSet: update.selectionSet,
          viewportChanged: update.viewportChanged,
          focusChanged: update.focusChanged,
          presentationFocusChanged,
          startTree,
          currentTree,
        })) {
          this.decorations = readableDecorations(update.view, resolveRef, onOpenRef);
          if (
            !update.docChanged &&
            !update.selectionSet &&
            !update.viewportChanged &&
            !update.focusChanged &&
            !presentationFocusChanged &&
            startTree !== currentTree
          ) {
            for (const observer of update.state.facet(renderedDecorationRefreshObservers)) {
              observer();
            }
          }
        }
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}

function modeExtensions(
  mode: MarkdownEditorMode,
  sourceLabel: string,
  resolveRef: CurrentRef<(wikilink: CompleteNoteWikilink) => WikilinkResolution>,
  onOpenRef: CurrentRef<((path: string) => void) | undefined>,
) {
  return [
    EditorView.contentAttributes.of({
      "aria-label": `${mode === "source" ? "Source" : "Rendered"} ${sourceLabel}`,
    }),
    EditorView.editorAttributes.of({
      class: mode === "source" ? "cm-markdown-source" : "cm-markdown-rendered",
    }),
    ...(mode === "rendered"
      ? [
          collapsedTableDelimiterLineNumberField,
          renderedEditorFocusHandlers,
          readablePresentation(resolveRef, onOpenRef),
        ]
      : []),
  ];
}

export function MarkdownEditor({
  value,
  onChange,
  sourceIdentity = "selected-note",
  onFlush,
  canFlush = true,
  status = "idle",
  message = "",
  onRetry,
  onReload,
  sourceLabel = "Markdown source",
  resolveWikilink = (wikilink) => ({
    status: "missing",
    displayText: wikilink.displayText,
    fragment: wikilink.fragment,
  }),
  onOpenWikilink,
  wikilinkResolutionKey = "",
  onTextInsetChange,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<MarkdownEditorMode>("rendered");
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onFlushRef = useRef(onFlush);
  const sourceIdentityRef = useRef(sourceIdentity);
  const sourceTextRef = useRef(value);
  const modeCompartment = useRef(new Compartment());
  const modeRestoreRef = useRef<{ focus: boolean; scrollTop: number } | null>(null);
  const modeRef = useRef(mode);
  const sourceLabelRef = useRef(sourceLabel);
  const resolveWikilinkRef = useRef(resolveWikilink);
  const onOpenWikilinkRef = useRef(onOpenWikilink);
  const onTextInsetChangeRef = useRef(onTextInsetChange);
  resolveWikilinkRef.current = resolveWikilink;
  onOpenWikilinkRef.current = onOpenWikilink;
  onTextInsetChangeRef.current = onTextInsetChange;
  const isSaving = status === "saving";
  const showToolbar = Boolean(onFlush || onRetry || onReload);
  const visibleMessage = message || (canFlush && status === "idle" ? "Unsaved changes." : "");

  function createEditorState(doc: string): EditorState {
    return EditorState.create({
      doc,
      extensions: [
        basicSetup,
        markdown({ extensions: dashboardMarkdownExtensions }),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ tabindex: "0" }),
        modeCompartment.current.of(modeExtensions(
          modeRef.current,
          sourceLabelRef.current,
          resolveWikilinkRef,
          onOpenWikilinkRef,
        )),
        keymap.of([
          {
            key: "Mod-s",
            preventDefault: true,
            run: () => {
              onFlushRef.current?.();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const nextValue = applyMarkdownDocumentChanges(sourceTextRef.current, update.changes);
            sourceTextRef.current = nextValue;
            onChangeRef.current(nextValue);
          }
        }),
      ],
    });
  }

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onFlushRef.current = onFlush;
  }, [onFlush]);

  useEffect(() => {
    if (!hostRef.current) {
      return;
    }

    const editor = new EditorView({
      parent: hostRef.current,
      state: createEditorState(value),
    });
    viewRef.current = editor;

    let measureFrame = 0;
    const reportTextInset = () => {
      measureFrame = 0;
      const gutters = editor.dom.querySelector<HTMLElement>(".cm-gutters");
      const content = editor.dom.querySelector<HTMLElement>(".cm-content");
      const line = editor.dom.querySelector<HTMLElement>(".cm-line");
      if (!gutters || !content || !line) {
        return;
      }

      const contentPadding = Number.parseFloat(getComputedStyle(content).paddingLeft);
      const linePadding = Number.parseFloat(getComputedStyle(line).paddingLeft);
      const inset =
        gutters.getBoundingClientRect().right - editor.dom.getBoundingClientRect().left +
        contentPadding +
        linePadding;
      if (Number.isFinite(inset)) {
        onTextInsetChangeRef.current?.(inset);
      }
    };
    const scheduleTextInsetReport = () => {
      if (measureFrame) {
        window.cancelAnimationFrame(measureFrame);
      }
      measureFrame = window.requestAnimationFrame(reportTextInset);
    };
    const resizeObserver = new ResizeObserver(scheduleTextInsetReport);
    resizeObserver.observe(editor.dom);
    const gutters = editor.dom.querySelector<HTMLElement>(".cm-gutters");
    if (gutters) {
      resizeObserver.observe(gutters);
    }
    scheduleTextInsetReport();

    return () => {
      resizeObserver.disconnect();
      if (measureFrame) {
        window.cancelAnimationFrame(measureFrame);
      }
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
      sourceTextRef.current = value;
      const hadFocus = view.hasFocus;
      setMode("rendered");
      // Reusing the view with a fresh state clears history so undo never crosses notes.
      view.setState(createEditorState(value));
      if (modeRef.current === "rendered") {
        updateRenderedEditorFocus(view, {
          contentFocused: hadFocus,
          editorOwnsFocus: hadFocus,
          refreshPresentation: true,
        });
      }
      return;
    }

    if (sourceTextRef.current === value) {
      return;
    }

    sourceTextRef.current = value;
    const hadFocus = view.hasFocus;
    const scrollTop = view.scrollDOM.scrollTop;
    // Parent-driven replacements (for example accepted reload) start a fresh
    // history and do not trigger the local update listener.
    view.setState(createEditorState(value));
    if (modeRef.current === "rendered") {
      updateRenderedEditorFocus(view, {
        contentFocused: hadFocus,
        editorOwnsFocus: hadFocus,
        refreshPresentation: true,
      });
    }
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
      effects: modeCompartment.current.reconfigure(modeExtensions(
        mode,
        sourceLabel,
        resolveWikilinkRef,
        onOpenWikilinkRef,
      )),
    });
    if (mode === "rendered") {
      updateRenderedEditorFocus(view, {
        contentFocused: view.hasFocus,
        editorOwnsFocus: domEditorOwnsFocus(view),
        refreshPresentation: true,
      });
    }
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
  }, [mode, sourceLabel, wikilinkResolutionKey]);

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
            {(["source", "rendered"] as const).map((candidate) => (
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
                {candidate === "source" ? "Source" : "Rendered"}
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
              {status === "error" && onRetry ? (
                <Button variant="primary" size="toolbar" onClick={onRetry}>
                  Retry
                </Button>
              ) : null}
              {status === "conflict" && onReload ? (
                <Button variant="secondary" size="toolbar" onClick={onReload}>
                  Reload source
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      <div ref={hostRef} className="markdown-editor-host" />
    </div>
  );
}
