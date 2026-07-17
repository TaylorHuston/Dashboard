import { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { shouldRefreshRenderedDecorations } from "./MarkdownEditor.js";
import {
  dashboardMarkdownExtensions,
  readableMarkdownRanges,
} from "./markdownPresentation.js";

describe("Rendered editor lifecycle", () => {
  it("refreshes decorations when editor focus changes", () => {
    const tree = {};

    expect(shouldRefreshRenderedDecorations({
      docChanged: false,
      selectionSet: false,
      viewportChanged: false,
      focusChanged: true,
      presentationFocusChanged: false,
      startTree: tree,
      currentTree: tree,
    })).toBe(true);
  });

  it("refreshes decorations when background parsing advances without another editor update", () => {
    const state = EditorState.create({
      doc: Array.from({ length: 2_000 }, (_, index) => `## Section ${index}\n\nText.`).join("\n"),
      extensions: [markdown()],
    });
    const startTree = syntaxTree(state);
    const currentTree = ensureSyntaxTree(state, state.doc.length, 1_000);

    expect(currentTree).not.toBeNull();
    expect(currentTree).not.toBe(startTree);

    expect(
      shouldRefreshRenderedDecorations({
        docChanged: false,
        selectionSet: false,
        viewportChanged: false,
        focusChanged: false,
        presentationFocusChanged: false,
        startTree,
        currentTree,
      }),
    ).toBe(true);
    expect(
      shouldRefreshRenderedDecorations({
        docChanged: false,
        selectionSet: false,
        viewportChanged: false,
        focusChanged: false,
        presentationFocusChanged: false,
        startTree,
        currentTree: startTree,
      }),
    ).toBe(false);
  });

  it("projects a late table row when background parsing advances without an editor update", () => {
    const source = [
      "| Name | Status |",
      "| --- | --- |",
      ...Array.from({ length: 20_000 }, (_, index) => `| row ${index} | ready |`),
    ].join("\n");
    const state = EditorState.create({
      doc: source,
      extensions: [markdown({ extensions: dashboardMarkdownExtensions })],
    });
    const startTree = syntaxTree(state);
    const currentTree = ensureSyntaxTree(state, state.doc.length, 10_000);
    const firstVisible = source.indexOf("| row 19900");

    expect(currentTree).not.toBeNull();
    expect(currentTree).not.toBe(startTree);
    expect(shouldRefreshRenderedDecorations({
      docChanged: false,
      selectionSet: false,
      viewportChanged: false,
      focusChanged: false,
      presentationFocusChanged: false,
      startTree,
      currentTree: currentTree!,
    })).toBe(true);
    expect(readableMarkdownRanges(state, { from: firstVisible, to: source.length }))
      .toContainEqual(expect.objectContaining({
        kind: "table-row",
        source: "| row 19999 | ready |",
      }));
  });
});
