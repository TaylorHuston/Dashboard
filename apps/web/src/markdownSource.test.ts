import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { applyMarkdownDocumentChanges } from "./markdownSource.js";

function edit(source: string, from: number, to: number, insert: string): string {
  const state = EditorState.create({ doc: source });
  const transaction = state.update({ changes: { from, to, insert } });
  return applyMarkdownDocumentChanges(source, transaction.changes);
}

describe("DASH-E001/DASH-004 exact Markdown source changes", () => {
  it("R2-S2 preserves CRLF separators outside a small edit", () => {
    const source = "alpha\r\nbeta\r\ngamma\r\n";
    const from = EditorState.create({ doc: source }).doc.toString().indexOf("beta") + 4;

    expect(edit(source, from, from, " edited")).toBe(
      "alpha\r\nbeta edited\r\ngamma\r\n",
    );
  });

  it("R2-S2 preserves CR and mixed separators outside a small edit", () => {
    const crSource = "alpha\rbeta\rgamma\r";
    expect(edit(crSource, 5, 5, "!")).toBe("alpha!\rbeta\rgamma\r");

    const mixedSource = "alpha\r\nbeta\ngamma\rdelta";
    expect(edit(mixedSource, 2, 2, "!")).toBe("al!pha\r\nbeta\ngamma\rdelta");
  });

  it("R2-S2 uses the adjacent separator for newly inserted lines", () => {
    const source = "alpha\r\nbeta\r\n";
    expect(edit(source, 5, 5, "\nnew")).toBe("alpha\r\nnew\r\nbeta\r\n");
  });

  it("R2-S2 does not coalesce independent CR and LF separators at an edit boundary", () => {
    const source = "a\rb\nc";

    expect(edit(source, 2, 3, "")).toBe("a\r\r\nc");
    expect(edit(source, 2, 3, "\n")).toBe("a\r\r\n\nc");

    const replaced = edit(source, 2, 3, "\n");
    expect(EditorState.create({ doc: replaced }).doc.toString()).toBe("a\n\n\nc");
  });
});
