import { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { shouldRefreshRenderedDecorations } from "./MarkdownEditor.js";

describe("Rendered editor lifecycle", () => {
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
        startTree,
        currentTree,
      }),
    ).toBe(true);
    expect(
      shouldRefreshRenderedDecorations({
        docChanged: false,
        selectionSet: false,
        viewportChanged: false,
        startTree,
        currentTree: startTree,
      }),
    ).toBe(false);
  });
});
