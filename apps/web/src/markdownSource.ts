import type { ChangeSet } from "@codemirror/state";

function rawOffsetAtDocumentPosition(source: string, position: number): number {
  let documentPosition = 0;
  let rawOffset = 0;

  while (rawOffset < source.length && documentPosition < position) {
    if (source[rawOffset] === "\r" && source[rawOffset + 1] === "\n") {
      rawOffset += 2;
    } else {
      rawOffset += 1;
    }
    documentPosition += 1;
  }

  return rawOffset;
}

function adjacentLineSeparator(source: string, rawOffset: number): "\n" | "\r\n" | "\r" {
  for (let index = rawOffset; index < source.length; index += 1) {
    if (source[index] === "\r") {
      return source[index + 1] === "\n" ? "\r\n" : "\r";
    }
    if (source[index] === "\n") {
      return "\n";
    }
  }

  for (let index = Math.min(rawOffset - 1, source.length - 1); index >= 0; index -= 1) {
    if (source[index] === "\n") {
      return index > 0 && source[index - 1] === "\r" ? "\r\n" : "\n";
    }
    if (source[index] === "\r") {
      return "\r";
    }
  }

  return "\n";
}

function appendIndependentSourceChunk(current: string, chunk: string): string {
  if (current.endsWith("\r") && chunk.startsWith("\n")) {
    // CodeMirror cannot place a change boundary inside an existing CRLF pair,
    // so CR and LF arriving from separate chunks are independent line breaks.
    // Insert CR to keep them from coalescing into one logical separator.
    return `${current}\r${chunk}`;
  }
  return `${current}${chunk}`;
}

/**
 * Applies CodeMirror's normalized document changes to the exact source string.
 * Unchanged line separators remain byte-for-byte intact. Newly inserted line
 * breaks use the separator adjacent to the edit (or LF for a single-line file).
 */
export function applyMarkdownDocumentChanges(source: string, changes: ChangeSet): string {
  let rawCursor = 0;
  let nextSource = "";

  changes.iterChanges((fromA, toA, _fromB, _toB, inserted) => {
    const rawFrom = rawOffsetAtDocumentPosition(source, fromA);
    const rawTo = rawOffsetAtDocumentPosition(source, toA);
    nextSource = appendIndependentSourceChunk(
      nextSource,
      source.slice(rawCursor, rawFrom),
    );
    nextSource = appendIndependentSourceChunk(
      nextSource,
      inserted.sliceString(0, inserted.length, adjacentLineSeparator(source, rawFrom)),
    );
    rawCursor = rawTo;
  });

  return appendIndependentSourceChunk(nextSource, source.slice(rawCursor));
}
