import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import {
  MAX_WIKILINK_LINE_LENGTH,
  parseCompleteNoteWikilinks,
  type CompleteNoteWikilink,
} from "./wikilinks.js";

type ReadableMarkdownRangeValue =
  | { from: number; to: number; kind: "syntax" | "strong" | "emphasis" | "code" | "link"; source: string }
  | { from: number; to: number; kind: "heading"; source: string; level: number }
  | { from: number; to: number; kind: "quote-marker" | "fence-marker" | "horizontal-rule"; source: string }
  | { from: number; to: number; kind: "unordered-marker" | "ordered-marker"; source: string }
  | { from: number; to: number; kind: "task-marker"; source: string; checked: boolean }
  | { from: number; to: number; kind: "wikilink"; source: string; wikilink: CompleteNoteWikilink };

export type ReadableMarkdownRange = ReadableMarkdownRangeValue & {
  activeFrom?: number;
  activeTo?: number;
};

interface SourceInterval {
  from: number;
  to: number;
}

const unsupportedFenceNames = new Set([
  "dataview",
  "dataviewjs",
  "mermaid",
  "query",
  "tasks",
]);
const calloutLinePattern = /^\s*(?:>\s*)+\[![^\]]+\]/;
const fenceLinePattern = /^\s*(?:>\s*)*(`{3,}|~{3,})\s*([^\s`]*)/;

function sourceInterval(state: EditorState, lineNumber: number): SourceInterval {
  const line = state.doc.line(lineNumber);
  return { from: line.from, to: line.to };
}

function blockquoteDepth(line: string): number {
  const prefix = /^\s*((?:>\s*)+)/.exec(line);
  return prefix ? (prefix[1].match(/>/g) ?? []).length : 0;
}

function unsupportedIntervals(
  state: EditorState,
  bounds: SourceInterval,
  tree: ReturnType<typeof syntaxTree>,
): { all: readonly SourceInterval[]; literalContexts: readonly SourceInterval[] } {
  const intervals: SourceInterval[] = [];
  const wikilinkIntervals: SourceInterval[] = [];
  let unsupportedFenceStart: number | null = null;
  let calloutDepth: number | null = null;

  if (state.doc.lines > 1 && state.doc.line(1).text.trim() === "---") {
    let foundClosingDelimiter = false;
    const frontmatterSearchLimit = Math.min(state.doc.lines, 500);
    for (let number = 2; number <= frontmatterSearchLimit; number += 1) {
      const line = state.doc.line(number);
      if (line.text.trim() === "---") {
        intervals.push({ from: 0, to: line.to });
        foundClosingDelimiter = true;
        break;
      }
    }
    if (!foundClosingDelimiter) {
      // Malformed or pathologically large frontmatter fails safe: keep the
      // document literal instead of scanning or partially interpreting it.
      intervals.push({ from: 0, to: state.doc.length });
    }
  }

  tree.iterate({
    from: bounds.from,
    to: bounds.to,
    enter(node) {
      if (node.name !== "HTMLTag" && node.name !== "HTMLBlock") {
        return;
      }

      const firstLine = state.doc.lineAt(node.from);
      const lastLine = state.doc.lineAt(Math.max(node.from, node.to - 1));
      intervals.push({ from: firstLine.from, to: lastLine.to });
      return false;
    },
  });

  for (const position of [bounds.from, Math.max(bounds.from, bounds.to - 1)]) {
    let node: ReturnType<typeof tree.resolve> | null = tree.resolve(position, 1);
    while (node) {
      if (node.name === "FencedCode") {
        const openingLine = state.doc.lineAt(node.from);
        const openingFence = fenceLinePattern.exec(openingLine.text);
        if (openingFence && unsupportedFenceNames.has(openingFence[2].toLowerCase())) {
          let owner = node;
          while (owner.parent?.name === "Blockquote") {
            owner = owner.parent;
          }
          intervals.push({ from: owner.from, to: owner.to });
        }
        break;
      }
      if (node.name === "Blockquote") {
        const openingLine = state.doc.lineAt(node.from);
        if (calloutLinePattern.test(openingLine.text)) {
          intervals.push({ from: node.from, to: node.to });
          break;
        }
      }
      node = node.parent;
    }
  }

  const firstLine = state.doc.lineAt(bounds.from).number;
  const lastLine = state.doc.lineAt(Math.max(bounds.from, bounds.to - 1)).number;
  for (let number = firstLine; number <= lastLine; number += 1) {
    const line = state.doc.line(number);
    const fence = fenceLinePattern.exec(line.text);

    if (calloutDepth !== null) {
      if (blockquoteDepth(line.text) >= calloutDepth) {
        intervals.push(sourceInterval(state, number));
        continue;
      }
      calloutDepth = null;
    }

    if (unsupportedFenceStart !== null) {
      if (fence && !fence[2]) {
        intervals.push({ from: unsupportedFenceStart, to: line.to });
        unsupportedFenceStart = null;
      }
      continue;
    }

    if (fence && unsupportedFenceNames.has(fence[2].toLowerCase())) {
      unsupportedFenceStart = line.from;
      continue;
    }

    if (calloutLinePattern.test(line.text)) {
      calloutDepth = blockquoteDepth(line.text);
      intervals.push(sourceInterval(state, number));
      continue;
    }

    if (/^\s*<[/!A-Za-z]/.test(line.text)) {
      intervals.push(sourceInterval(state, number));
    }

    if (line.text.length > MAX_WIKILINK_LINE_LENGTH) {
      intervals.push(sourceInterval(state, number));
      continue;
    }

    const wikiOpener = /!?\[\[/g;
    let wikiMatch: RegExpExecArray | null;
    while ((wikiMatch = wikiOpener.exec(line.text))) {
      const openerFrom = wikiMatch.index;
      const closeFrom = line.text.indexOf("]]", openerFrom + wikiMatch[0].length);
      const syntaxTo = closeFrom === -1 ? line.text.length : closeFrom + 2;
      wikilinkIntervals.push({
        from: line.from + openerFrom,
        to: line.from + syntaxTo,
      });
      if (closeFrom === -1) {
        break;
      }
      wikiOpener.lastIndex = syntaxTo;
    }
  }

  if (unsupportedFenceStart !== null) {
    intervals.push({ from: unsupportedFenceStart, to: bounds.to });
  }

  return {
    all: [...intervals, ...wikilinkIntervals],
    literalContexts: intervals,
  };
}

function overlaps(intervals: readonly SourceInterval[], from: number, to: number): boolean {
  return intervals.some((interval) => interval.from < to && interval.to > from);
}

function throughHorizontalSpace(state: EditorState, from: number): number {
  const line = state.doc.lineAt(from);
  let to = from;
  while (to < line.to && /[\t ]/.test(state.sliceDoc(to, to + 1))) {
    to += 1;
  }
  return to;
}

function ancestorNamed(node: { name: string; parent: typeof node | null }, name: string): boolean {
  let current: typeof node | null = node;
  while (current) {
    if (current.name === name) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function wikilinkHasLiteralTreeContext(
  tree: ReturnType<typeof syntaxTree>,
  from: number,
): boolean {
  const node = tree.resolve(from, 1);
  return ["InlineCode", "FencedCode", "CodeText", "HTMLTag", "HTMLBlock", "Image", "URL"]
    .some((name) => ancestorNamed(node, name));
}

function wikilinkIsInsideMarkdownLink(line: string, from: number, to: number): boolean {
  const outerLabelStart = line.slice(0, from).lastIndexOf("[");
  return outerLabelStart >= 0 && /^[^\]\r\n]*\]\([^\)\r\n]+\)/.test(line.slice(to));
}

export function rangeTouchesActiveLine(
  state: EditorState,
  range: Pick<ReadableMarkdownRange, "from" | "to" | "activeFrom" | "activeTo">,
): boolean {
  const activeFrom = range.activeFrom ?? range.from;
  const activeTo = range.activeTo ?? range.to;
  const rangeStartLine = state.doc.lineAt(activeFrom).number;
  const rangeEndLine = state.doc.lineAt(Math.max(activeFrom, activeTo - 1)).number;

  return state.selection.ranges.some((selection) => {
    const selectionStartLine = state.doc.lineAt(selection.from).number;
    const selectionEndLine = state.doc.lineAt(selection.to).number;
    return selectionStartLine <= rangeEndLine && selectionEndLine >= rangeStartLine;
  });
}

/**
 * Projects supported Readable presentation ranges from CodeMirror's Markdown
 * syntax tree. Every range points into the unchanged canonical document.
 */
export function readableMarkdownRanges(
  state: EditorState,
  bounds: SourceInterval = { from: 0, to: state.doc.length },
): ReadableMarkdownRange[] {
  const ranges: ReadableMarkdownRange[] = [];
  const tree = syntaxTree(state);
  const projectionBounds = {
    from: state.doc.lineAt(bounds.from).from,
    to: state.doc.lineAt(Math.max(bounds.from, bounds.to - 1)).to,
  };
  const unsupported = unsupportedIntervals(state, projectionBounds, tree);

  tree.iterate({
    from: projectionBounds.from,
    to: projectionBounds.to,
    enter(node) {
      const add = <T extends Omit<ReadableMarkdownRange, "source">>(range: T) => {
        const from = Math.max(range.from, projectionBounds.from);
        const to = Math.min(range.to, projectionBounds.to);
        if (to <= from || overlaps(unsupported.all, from, to)) {
          return;
        }
        ranges.push({
          ...range,
          from,
          to,
          source: state.sliceDoc(from, to),
        } as ReadableMarkdownRange);
      };

      if (/^(?:ATXHeading[1-6]|SetextHeading[12])$/.test(node.name)) {
        add({
          from: node.from,
          to: node.to,
          kind: "heading",
          level: Number(node.name.at(-1)),
        });
        return;
      }

      if (node.name === "HeaderMark") {
        const owner = node.node.parent;
        const activeScope = owner && /^SetextHeading[12]$/.test(owner.name)
          ? { activeFrom: owner.from, activeTo: owner.to }
          : {};
        add({
          from: node.from,
          to: throughHorizontalSpace(state, node.to),
          kind: "syntax",
          ...activeScope,
        });
        return;
      }

      if (node.name === "StrongEmphasis" || node.name === "Emphasis") {
        const delimiterLength = node.name === "StrongEmphasis" ? 2 : 1;
        add({
          from: node.from + delimiterLength,
          to: node.to - delimiterLength,
          kind: node.name === "StrongEmphasis" ? "strong" : "emphasis",
        });
        return;
      }

      if (node.name === "EmphasisMark") {
        add({ from: node.from, to: node.to, kind: "syntax" });
        return;
      }

      if (node.name === "InlineCode") {
        const cursor = node.node.cursor();
        const marks: SourceInterval[] = [];
        if (cursor.firstChild()) {
          do {
            if (cursor.name === "CodeMark") {
              marks.push({ from: cursor.from, to: cursor.to });
            }
          } while (cursor.nextSibling());
        }
        if (marks.length >= 2) {
          add({ from: marks[0].to, to: marks.at(-1)!.from, kind: "code" });
        }
        return;
      }

      if (node.name === "CodeText") {
        add({ from: node.from, to: node.to, kind: "code" });
        return;
      }

      if (node.name === "CodeMark") {
        if (ancestorNamed(node.node, "FencedCode")) {
          const line = state.doc.lineAt(node.from);
          const parent = node.node.parent;
          add({
            from: node.from,
            to: parent?.from === node.from ? line.to : node.to,
            kind: "fence-marker",
          });
        } else {
          add({ from: node.from, to: node.to, kind: "syntax" });
        }
        return;
      }

      if (node.name === "Link") {
        const children: Array<{ name: string; from: number; to: number }> = [];
        const cursor = node.node.cursor();
        if (cursor.firstChild()) {
          do {
            children.push({ name: cursor.name, from: cursor.from, to: cursor.to });
          } while (cursor.nextSibling());
        }
        const marks = children.filter((child) => child.name === "LinkMark");
        const hasInlineDestination = children.some((child) => child.name === "URL");
        if (hasInlineDestination && marks.length >= 2) {
          add({ from: marks[0].to, to: marks[1].from, kind: "link" });
          add({ from: marks[0].from, to: marks[0].to, kind: "syntax" });
          add({ from: marks[1].from, to: node.to, kind: "syntax" });
        }
        return;
      }

      if (node.name === "QuoteMark") {
        add({ from: node.from, to: throughHorizontalSpace(state, node.to), kind: "quote-marker" });
        return;
      }

      if (node.name === "HorizontalRule") {
        add({ from: node.from, to: node.to, kind: "horizontal-rule" });
        return;
      }

      if (node.name !== "ListMark") {
        return;
      }

      const line = state.doc.lineAt(node.from);
      const afterListMark = state.sliceDoc(node.to, line.to);
      const task = /^[\t ]*\[([ xX])\](?:[\t ]+|$)/.exec(afterListMark);
      if (task) {
        add({
          from: node.from,
          to: node.to + task[0].length,
          kind: "task-marker",
          checked: task[1].toLowerCase() === "x",
        });
        return;
      }

      add({
        from: node.from,
        to: throughHorizontalSpace(state, node.to),
        kind: ancestorNamed(node.node, "OrderedList") ? "ordered-marker" : "unordered-marker",
      });
    },
  });

  const firstLine = state.doc.lineAt(projectionBounds.from).number;
  const lastLine = state.doc.lineAt(Math.max(projectionBounds.from, projectionBounds.to - 1)).number;
  for (let number = firstLine; number <= lastLine; number += 1) {
    const line = state.doc.line(number);
    for (const wikilink of parseCompleteNoteWikilinks(line.text)) {
      const from = line.from + wikilink.from;
      const to = line.from + wikilink.to;
      if (
        overlaps(unsupported.literalContexts, from, to)
        || wikilinkHasLiteralTreeContext(tree, from)
        || wikilinkIsInsideMarkdownLink(line.text, wikilink.from, wikilink.to)
      ) {
        continue;
      }
      ranges.push({
        from,
        to,
        kind: "wikilink",
        source: wikilink.source,
        wikilink,
      });
    }
  }

  return ranges.sort((left, right) => left.from - right.from || right.to - left.to);
}
