import { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTreeAvailable } from "@codemirror/language";
import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import {
  dashboardMarkdownExtensions,
  readableMarkdownRanges,
  rangeTouchesActiveLine,
} from "./markdownPresentation.js";

function stateFor(source: string, anchor = 0, head = anchor) {
  return EditorState.create({
    doc: source,
    selection: EditorSelection.single(anchor, head),
    extensions: [markdown({ extensions: dashboardMarkdownExtensions })],
  });
}

describe("DASH-E001/DASH-004 readable Markdown projection", () => {
  it("R3-S7 projects valid GFM table rows, cells, and declared alignment from exact source offsets", () => {
    const source = [
      "| Name | Status | Score |",
      "| :--- | :---: | ---: |",
      "| Alpha | Ready | 42 |",
    ].join("\n");

    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "table-row", source: "| Name | Status | Score |", header: true, columns: 3 }),
      expect.objectContaining({ kind: "table-cell", source: "Name", header: true, column: 0, alignment: "left" }),
      expect.objectContaining({ kind: "table-cell", source: "Status", header: true, column: 1, alignment: "center" }),
      expect.objectContaining({ kind: "table-cell", source: "Score", header: true, column: 2, alignment: "right" }),
      expect.objectContaining({ kind: "table-cell", source: "Alpha", header: false, column: 0, alignment: "left" }),
      expect.objectContaining({ kind: "table-cell", source: "Ready", header: false, column: 1, alignment: "center" }),
      expect.objectContaining({ kind: "table-cell", source: "42", header: false, column: 2, alignment: "right" }),
    ]));
    for (const range of ranges) {
      expect(range.source).toBe(source.slice(range.from, range.to));
    }
  });

  it("R3-S8 identifies every table range on an active or selected logical row", () => {
    const source = [
      "| Name | Status |",
      "| :--- | ---: |",
      "| Alpha \\| Beta | **Ready** |",
    ].join("\n");
    const bodyFrom = source.indexOf("Alpha");
    const state = stateFor(source, bodyFrom, source.indexOf("Ready") + 3);
    const bodyLine = state.doc.lineAt(bodyFrom);
    const bodyRanges = readableMarkdownRanges(state).filter((range) =>
      range.kind.startsWith("table-") && range.from >= bodyLine.from && range.to <= bodyLine.to
    );

    expect(bodyRanges.length).toBeGreaterThan(0);
    expect(bodyRanges.every((range) => rangeTouchesActiveLine(state, range))).toBe(true);
  });

  it("R3-S9 preserves parser-owned sparse, escaped, inline, wikilink, short, excess, and container cells", () => {
    const source = [
      "| First | Second | Third |",
      "| :--- | :---: | ---: |",
      "| one \\| two | **ready** [[Today]] | 42 |",
      "| alpha || omega |",
      "| short | row |",
      "| one | two | three | excess |",
      "",
      "> | Left | Right |",
      "> | :--- | ---: |",
      "> | Alpha | 42 |",
      "",
      "- | Left | Right |",
      "  | :--- | ---: |",
      "  | Alpha | 42 |",
    ].join("\n");
    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "table-cell", source: "one \\| two", column: 0 }),
      expect.objectContaining({ kind: "table-cell", source: "**ready** [[Today]]", column: 1, alignment: "center" }),
      expect.objectContaining({ kind: "strong", source: "ready" }),
      expect.objectContaining({ kind: "wikilink", source: "[[Today]]" }),
      expect.objectContaining({ kind: "table-cell", source: "omega", column: 2, alignment: "right" }),
      expect.objectContaining({ kind: "table-row", source: "| short | row |", columns: 3 }),
      expect.objectContaining({ kind: "table-cell", source: "three", column: 2, alignment: "right" }),
      expect.objectContaining({ kind: "table-cell", source: "Alpha", column: 0, alignment: "left" }),
      expect.objectContaining({ kind: "table-cell", source: "42", column: 1, alignment: "right" }),
    ]));
    expect(ranges).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "table-cell", source: "excess" }),
    ]));
  });

  it("R3-S9 treats a complete wikilink alias pipe as cell content", () => {
    const source = [
      "| Item | State | Score |",
      "| :--- | :---: | ---: |",
      "| **Alpha** | [[Today|Ready]] | 42 |",
    ].join("\n");

    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "table-cell",
        source: "[[Today|Ready]]",
        column: 1,
        alignment: "center",
      }),
      expect.objectContaining({
        kind: "table-cell",
        source: "42",
        column: 2,
        alignment: "right",
      }),
    ]));

    for (const unsupported of ["[[Today|unfinished", "![[Chart|wide.png]]"]) {
      const unsupportedSource = [
        "| Item | State | Score |",
        "| :--- | :---: | ---: |",
        `| Alpha | ${unsupported} | 42 |`,
      ].join("\n");
      const bodyFrom = unsupportedSource.lastIndexOf("| Alpha");
      expect(readableMarkdownRanges(stateFor(unsupportedSource)).filter((range) =>
        range.from >= bodyFrom && range.kind.startsWith("table-")
      )).toEqual([]);
    }
  });

  it("R3-S9 retains explicit empty cells in their declared columns", () => {
    const source = [
      "| First | Second | Third |",
      "| --- | --- | --- |",
      "| | Alpha | |",
      "| | | |",
    ].join("\n");
    const bodyFrom = source.lastIndexOf("| | Alpha");
    const cells = readableMarkdownRanges(stateFor(source)).filter((range) =>
      range.kind === "table-cell" && range.from >= bodyFrom
    );

    expect(cells).toEqual([
      expect.objectContaining({ kind: "table-cell", source: "", column: 0 }),
      expect.objectContaining({ kind: "table-cell", source: "Alpha", column: 1 }),
      expect.objectContaining({ kind: "table-cell", source: "", column: 2 }),
      expect.objectContaining({ kind: "table-cell", source: "", column: 0 }),
      expect.objectContaining({ kind: "table-cell", source: "", column: 1 }),
      expect.objectContaining({ kind: "table-cell", source: "", column: 2 }),
    ]);
  });

  it("R3-S9 keeps malformed and over-budget table-like rows literal", () => {
    const malformed = "| First | Second |\n| --- |\n| one | two |";
    expect(readableMarkdownRanges(stateFor(malformed)).filter((range) => range.kind.startsWith("table-")))
      .toEqual([]);

    const hugeCell = `${"x".repeat(16_400)} [[Today]] **strong**`;
    const source = `| First | Second |\n| --- | --- |\n| ${hugeCell} | value |`;
    const bodyFrom = source.indexOf(hugeCell);
    const ranges = readableMarkdownRanges(stateFor(source));
    expect(ranges.filter((range) => range.from >= bodyFrom)).toEqual([]);

    const decoratedCells = Array.from({ length: 64 }, (_, index) => `**cell ${index}**`);
    const decorationHeavy = [
      `| ${decoratedCells.map((_, index) => `H${index}`).join(" | ")} |`,
      `| ${decoratedCells.map(() => "---").join(" | ")} |`,
      `| ${decoratedCells.join(" | ")} |`,
    ].join("\n");
    const decoratedBodyFrom = decorationHeavy.lastIndexOf("| **cell 0**");
    expect(readableMarkdownRanges(stateFor(decorationHeavy)).filter((range) =>
      range.from >= decoratedBodyFrom
    )).toEqual([]);

    const pathologicalCells = "|".repeat(4_000);
    const pathological = `| A | B |\n| --- | --- |\n${pathologicalCells}`;
    const startedAt = performance.now();
    expect(readableMarkdownRanges(stateFor(pathological)).filter((range) =>
      range.from >= pathological.indexOf(pathologicalCells)
    )).toEqual([]);
    expect(performance.now() - startedAt).toBeLessThan(500);
  });

  it("R3-S9 distinguishes parser-valid table containers and plugin-owned literal syntax", () => {
    const source = [
      "> | Quote left | Quote right |",
      "> | --- | ---: |",
      "> | Quote alpha | 42 |",
      "",
      "- | List left | List right |",
      "  | --- | ---: |",
      "  | List alpha | 84 |",
      "",
      "> [!note] Plugin-owned callout",
      "> | Literal left | Literal right |",
      "> | --- | --- |",
      "> | Literal alpha | 126 |",
    ].join("\n");
    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "table-cell", source: "Quote alpha" }),
      expect.objectContaining({ kind: "table-cell", source: "List alpha" }),
    ]));
    const literalFrom = source.indexOf("| Literal left");
    expect(ranges.filter((range) => range.from >= literalFrom && range.kind.startsWith("table-")))
      .toEqual([]);
  });

  it("R3-S10 bounds table projection to requested visible rows", () => {
    const source = [
      "| Name | Status |",
      "| --- | --- |",
      ...Array.from({ length: 500 }, (_, index) => `| row ${index + 1} | ready |`),
    ].join("\n");
    const state = stateFor(source);
    const target = state.doc.line(402);
    const ranges = readableMarkdownRanges(state, { from: target.from, to: target.to });

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "table-row", source: target.text }),
    ]));
    expect(ranges.every((range) => range.from >= target.from && range.to <= target.to)).toBe(true);
  });

  it("R3-S10 projects late visible rows after the background parser advances without rescanning the table", () => {
    const rows = Array.from({ length: 20_000 }, (_, index) => `| row ${index} | ready |`).join("\n");
    const source = `| Name | Status |\n| --- | --- |\n${rows}`;
    const state = stateFor(source);

    expect(syntaxTreeAvailable(state, state.doc.length)).toBe(false);
    expect(ensureSyntaxTree(state, state.doc.length, 10_000)).not.toBeNull();
    expect(syntaxTreeAvailable(state, state.doc.length)).toBe(true);
    const firstVisible = source.indexOf("| row 19900");
    const startedAt = performance.now();
    const ranges = readableMarkdownRanges(state, { from: firstVisible, to: source.length });

    expect(ranges).toContainEqual(expect.objectContaining({
      kind: "table-row",
      source: "| row 19999 | ready |",
    }));
    expect(performance.now() - startedAt).toBeLessThan(500);
  });

  it("R3-S1 projects supported standard Markdown from exact syntax-tree offsets", () => {
    const source = [
      "## Heading",
      "",
      "Setext heading",
      "==============",
      "",
      "*emphasis* and **strong** with `code` and [link](https://example.com)",
      "> quoted",
      "",
      "---",
      "",
      "```js",
      "const answer = 42;",
      "```",
    ].join("\n");

    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "heading", source: "## Heading", level: 2 }),
      expect.objectContaining({ kind: "heading", source: "Setext heading\n==============", level: 1 }),
      expect.objectContaining({ kind: "emphasis", source: "emphasis" }),
      expect.objectContaining({ kind: "strong", source: "strong" }),
      expect.objectContaining({ kind: "code", source: "code" }),
      expect.objectContaining({ kind: "link", source: "link" }),
      expect.objectContaining({ kind: "quote-marker", source: "> " }),
      expect.objectContaining({ kind: "horizontal-rule", source: "---" }),
      expect.objectContaining({ kind: "fence-marker", source: "```js" }),
      expect.objectContaining({ kind: "fence-marker", source: "```" }),
    ]));
  });

  it("R3-S3 preserves exact unordered, ordered, and task marker source", () => {
    const source = "- dash\n* star\n+ plus\n\n3) ordered\n\n- [ ] open\n* [x] done\n- [ ]\n1. [x]";

    expect(readableMarkdownRanges(stateFor(source))).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "unordered-marker", source: "- " }),
      expect.objectContaining({ kind: "unordered-marker", source: "* " }),
      expect.objectContaining({ kind: "unordered-marker", source: "+ " }),
      expect.objectContaining({ kind: "ordered-marker", source: "3) " }),
      expect.objectContaining({ kind: "task-marker", source: "- [ ] ", checked: false }),
      expect.objectContaining({ kind: "task-marker", source: "* [x] ", checked: true }),
      expect.objectContaining({ kind: "task-marker", source: "- [ ]", checked: false }),
      expect.objectContaining({ kind: "task-marker", source: "1. [x]", checked: true }),
    ]));
  });

  it("R3-S2 reveals both Setext lines when either line is active", () => {
    const source = "Setext heading\n==============\n\nBody";

    for (const anchor of [source.indexOf("Setext"), source.indexOf("====")]) {
      const state = stateFor(source, anchor);
      const activeRanges = readableMarkdownRanges(state).filter((range) =>
        rangeTouchesActiveLine(state, range));

      expect(activeRanges).toEqual(expect.arrayContaining([
        expect.objectContaining({ kind: "heading", level: 1 }),
        expect.objectContaining({ kind: "syntax", source: "==============" }),
      ]));
    }
  });

  it("R3-S2 reveals every line touched by a caret or multi-line selection", () => {
    const source = "# First\n\n**second**\n\n- [ ] third";
    const state = stateFor(source, source.indexOf("First"), source.indexOf("third") + 2);
    const projected = readableMarkdownRanges(state);

    expect(projected.filter((range) => rangeTouchesActiveLine(state, range))).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "heading" }),
        expect.objectContaining({ kind: "strong" }),
        expect.objectContaining({ kind: "task-marker" }),
      ]),
    );
  });

  it("R3-S4 leaves escaped, Obsidian, plugin, HTML, and diagram syntax literal", () => {
    const source = [
      "\\*literal* [[#Same note]] ![[Embed.png]]",
      "> [!NOTE] callout",
      "```dataview",
      "TABLE file.mtime",
      "```",
      "```mermaid",
      "graph TD",
      "```",
      "<section>literal html</section>",
      "Text <span>**literal inline html**</span> tail",
    ].join("\n");
    const ranges = readableMarkdownRanges(stateFor(source));

    expect(ranges).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "emphasis", source: "literal" }),
    ]));

    for (const literal of ["[[#Same note]]", "![[Embed.png]]", "[!NOTE]", "```dataview", "```mermaid", "<section>", "**literal inline html**"]) {
      const from = source.indexOf(literal);
      const to = from + literal.length;
      expect(ranges.filter((range) => range.from < to && range.to > from)).toEqual([]);
    }
  });

  it("R3-S6 projects complete note wikilinks as one source-preserving range", () => {
    const source = "See [[Today|today note]] and [[Areas/Alpha#Plan]].";

    expect(readableMarkdownRanges(stateFor(source))).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "wikilink",
        source: "[[Today|today note]]",
        wikilink: expect.objectContaining({ target: "Today", displayText: "today note" }),
      }),
      expect.objectContaining({
        kind: "wikilink",
        source: "[[Areas/Alpha#Plan]]",
        wikilink: expect.objectContaining({ target: "Areas/Alpha", fragment: { kind: "heading", value: "Plan" } }),
      }),
    ]));
  });

  it("R3-S4 keeps wikilinks literal in excluded contexts and for unsupported forms", () => {
    const source = [
      "---",
      "related: '[[Today]]'",
      "---",
      "`[[Today]]`",
      "[ordinary [[Today]] label](https://example.com)",
      "> [!NOTE] [[Today]]",
      "```dataview",
      "LIST FROM [[Today]]",
      "```",
      "Text <span>[[Today]]</span> tail",
      "![[Today]] [[#Same]] [[unfinished",
    ].join("\n");

    expect(readableMarkdownRanges(stateFor(source)).filter((range) => range.kind === "wikilink"))
      .toEqual([]);
  });

  it("keeps leading YAML frontmatter literal and editable", () => {
    const source = [
      "---",
      "title: Project Atlas",
      "tags:",
      "  - dashboard",
      "---",
      "",
      "# Body heading",
    ].join("\n");
    const ranges = readableMarkdownRanges(stateFor(source));
    const frontmatterEnd = source.indexOf("\n---", 3) + 4;

    expect(ranges.filter((range) => range.from < frontmatterEnd)).toEqual([]);
    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "heading", source: "# Body heading" }),
    ]));
  });

  it("keeps unclosed frontmatter and multiline Obsidian callouts fully literal", () => {
    const unclosedFrontmatter = "---\ntitle: Project Atlas\n# Still frontmatter";
    expect(readableMarkdownRanges(stateFor(unclosedFrontmatter))).toEqual([]);

    const callout = "> [!NOTE] Callout\n> **literal continuation**\n> - [ ] literal task";
    expect(readableMarkdownRanges(stateFor(callout))).toEqual([]);

    const nestedCallout = "> > [!NOTE] Nested\n> > **literal continuation**\n> > - [ ] literal task";
    expect(readableMarkdownRanges(stateFor(nestedCallout))).toEqual([]);

    const nestedAfterQuote = "> ordinary quote\n> > [!NOTE] Nested\n> > **literal continuation**\n> > - [ ] literal task";
    expect(readableMarkdownRanges(stateFor(nestedAfterQuote))).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "quote-marker", source: "> " }),
    ]));
    expect(
      readableMarkdownRanges(stateFor(nestedAfterQuote)).filter((range) => range.from >= nestedAfterQuote.indexOf("> > [!NOTE]")),
    ).toEqual([]);

    const quotedPluginFence = "> ```dataview\n> TABLE file.mtime\n> ```";
    expect(readableMarkdownRanges(stateFor(quotedPluginFence))).toEqual([]);
  });

  it("keeps incomplete wiki and embed openers literal through the end of the line", () => {
    const source = [
      "[[Wiki](https://example.com)",
      "[[unfinished [[Today]]",
      "![[unfinished **strong** source",
    ].join("\n");

    expect(readableMarkdownRanges(stateFor(source))).toEqual([]);
  });

  it("bounds pathological visible lines and keeps nested siblings literal", () => {
    const source = `${"a".repeat(65_536)} [[Today]]\n[[outer [[Today]] [[Other]] tail]]`;
    expect(readableMarkdownRanges(stateFor(source)).filter((range) => range.kind === "wikilink"))
      .toEqual([]);
  });

  it("emits non-overlapping replacement ranges", () => {
    const source = "## **Heading**\n- [x] task\n---\n`code`";
    const replacements = readableMarkdownRanges(stateFor(source))
      .filter((range) => ["syntax", "quote-marker", "fence-marker", "horizontal-rule", "unordered-marker", "ordered-marker", "task-marker"].includes(range.kind))
      .sort((left, right) => left.from - right.from || left.to - right.to);

    for (let index = 1; index < replacements.length; index += 1) {
      expect(replacements[index].from).toBeGreaterThanOrEqual(replacements[index - 1].to);
    }
  });

  it("bounds syntax-tree projection to the requested document window", () => {
    const source = Array.from({ length: 200 }, (_, index) => `## Section ${index + 1}`).join("\n");
    const state = stateFor(source);
    const targetLine = state.doc.line(150);
    const ranges = readableMarkdownRanges(state, { from: targetLine.from, to: targetLine.to });

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "heading", source: "## Section 150" }),
    ]));
    expect(ranges.some((range) => range.source.includes("Section 1") && range.source !== "## Section 150")).toBe(false);
    expect(ranges.some((range) => range.source.includes("Section 200"))).toBe(false);
  });

  it("clips a large fenced-code node to the requested visible line window", () => {
    const source = [
      "```text",
      ...Array.from({ length: 2_000 }, (_, index) => `fenced line ${index + 1}`),
      "```",
    ].join("\n");
    const state = stateFor(source);
    const targetLine = state.doc.line(1_002);
    const ranges = readableMarkdownRanges(state, { from: targetLine.from, to: targetLine.to });

    expect(ranges).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "code", source: "fenced line 1001" }),
    ]));
    for (const range of ranges) {
      expect(range.from).toBeGreaterThanOrEqual(targetLine.from);
      expect(range.to).toBeLessThanOrEqual(targetLine.to);
    }
  });
});
