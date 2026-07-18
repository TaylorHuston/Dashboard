import { describe, expect, it } from "vitest";
import {
  parseCompleteNoteWikilinks,
  resolveCompleteNoteWikilink,
} from "./wikilinks.js";

const notes = [
  { path: "Note.md", title: "Note" },
  { path: "Folder/Note.md", title: "Note" },
  { path: "Folder/Unique.md", title: "Unique" },
  { path: "Folder/Upper.MD", title: "Upper" },
];

function parseOne(source: string) {
  const [link] = parseCompleteNoteWikilinks(source);
  if (!link) {
    throw new Error(`Expected one supported wikilink in ${source}`);
  }
  return link;
}

describe("DASH-E001/DASH-004 complete-note wikilinks", () => {
  it("R3-S6 parses complete target and alias tokens from one line", () => {
    expect(parseCompleteNoteWikilinks("See [[Target]] and [[Folder/Note|Readable name]]."))
      .toEqual([
        {
          from: 4,
          to: 14,
          source: "[[Target]]",
          target: "Target",
          alias: null,
          displayText: "Target",
          fragment: null,
        },
        {
          from: 19,
          to: 48,
          source: "[[Folder/Note|Readable name]]",
          target: "Folder/Note",
          alias: "Readable name",
          displayText: "Readable name",
          fragment: null,
        },
      ]);
  });

  it("R3-S6 separates cross-note heading and block fragments from the target", () => {
    expect(parseCompleteNoteWikilinks("[[Guide#Install|Setup]] [[Notes/Item^block-id]]"))
      .toEqual([
        expect.objectContaining({
          target: "Guide",
          alias: "Setup",
          displayText: "Setup",
          fragment: { kind: "heading", value: "Install" },
        }),
        expect.objectContaining({
          target: "Notes/Item",
          alias: null,
          displayText: "Notes/Item",
          fragment: { kind: "block", value: "block-id" },
        }),
      ]);
  });

  it("R3-S4 leaves embeds, same-note fragments, incomplete, external, escaped, and unsafe forms unsupported", () => {
    const line = [
      "![[Embed]]",
      "[[#Heading]]",
      "[[^block]]",
      "[[https://example.com]]",
      "[[../Secret]]",
      "[[/Absolute]]",
      "\\[[Escaped]]",
      "[[Incomplete",
    ].join(" ");

    expect(parseCompleteNoteWikilinks(line)).toEqual([]);
  });

  it("R3-S4 bounds token work and rejects control characters", () => {
    expect(parseCompleteNoteWikilinks(`[[${"a".repeat(4096)}]]`)).toEqual([]);
    expect(parseCompleteNoteWikilinks(`${"a".repeat(65_536)} [[Today]]`)).toEqual([]);
    expect(parseCompleteNoteWikilinks("[[Today|unsafe\talias]]")).toEqual([]);
  });

  it("R3-S4 never promotes an inner token from an incomplete or nested opener", () => {
    expect(parseCompleteNoteWikilinks("[[unfinished [[Today]]")).toEqual([]);
    expect(parseCompleteNoteWikilinks("[[outer [[Today]] tail]]")).toEqual([]);
    expect(parseCompleteNoteWikilinks("![[outer [[Today]]]]")).toEqual([]);
    expect(parseCompleteNoteWikilinks("[[outer [[Today]] [[Other]] tail]]")).toEqual([]);
    expect(parseCompleteNoteWikilinks("![[outer [[Today]] [[Other]] tail]]")).toEqual([]);
  });

  it("R3-S6 resolves only an exact qualified vault-relative path with optional .md", () => {
    expect(resolveCompleteNoteWikilink(parseOne("[[Folder/Note]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Note.md",
        displayText: "Folder/Note",
        fragment: null,
      });
    expect(resolveCompleteNoteWikilink(parseOne("[[Folder/Note.md|Nested]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Note.md",
        displayText: "Nested",
        fragment: null,
      });
    expect(resolveCompleteNoteWikilink(parseOne("[[Folder/Upper.md]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Upper.MD",
        displayText: "Folder/Upper.md",
        fragment: null,
      });
  });

  it("R3-S6 resolves an unqualified filename stem only when it is unique", () => {
    expect(resolveCompleteNoteWikilink(parseOne("[[Unique]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Unique.md",
        displayText: "Unique",
        fragment: null,
      });
    expect(resolveCompleteNoteWikilink(parseOne("[[Note]]"), notes))
      .toEqual({
        status: "ambiguous",
        displayText: "Note",
        fragment: null,
      });
    expect(resolveCompleteNoteWikilink(parseOne("[[Upper]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Upper.MD",
        displayText: "Upper",
        fragment: null,
      });
  });

  it("R3-S6 returns missing without fallback and retains cross-note fragment metadata", () => {
    expect(resolveCompleteNoteWikilink(parseOne("[[Missing]]"), notes)).toEqual({
      status: "missing",
      displayText: "Missing",
      fragment: null,
    });
    expect(resolveCompleteNoteWikilink(parseOne("[[Folder/Unique#Plan|Roadmap]]"), notes))
      .toEqual({
        status: "resolved",
        path: "Folder/Unique.md",
        displayText: "Roadmap",
        fragment: { kind: "heading", value: "Plan" },
      });
    expect(resolveCompleteNoteWikilink(parseOne("[[Missing/Unique]]"), notes)).toEqual({
      status: "missing",
      displayText: "Missing/Unique",
      fragment: null,
    });
  });
});
