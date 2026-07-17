export interface CompleteNoteWikilink {
  from: number;
  to: number;
  source: string;
  target: string;
  alias: string | null;
  displayText: string;
  fragment: WikilinkFragment | null;
}

export interface WikilinkFragment {
  kind: "heading" | "block";
  value: string;
}

export interface WikilinkNoteSummary {
  path: string;
  title: string;
}

export type WikilinkResolution =
  | {
      status: "resolved";
      path: string;
      displayText: string;
      fragment: WikilinkFragment | null;
    }
  | {
      status: "missing" | "ambiguous";
      displayText: string;
      fragment: WikilinkFragment | null;
    };

const MAX_WIKILINK_TOKEN_LENGTH = 4096;
export const MAX_WIKILINK_LINE_LENGTH = 65_536;

function splitFragment(value: string): {
  target: string;
  fragment: WikilinkFragment | null;
} {
  const headingIndex = value.indexOf("#");
  const blockIndex = value.indexOf("^");
  const candidates = [headingIndex, blockIndex].filter((index) => index >= 0);
  const fragmentIndex = candidates.length > 0 ? Math.min(...candidates) : -1;

  if (fragmentIndex < 0) {
    return { target: value, fragment: null };
  }

  return {
    target: value.slice(0, fragmentIndex).trim(),
    fragment: {
      kind: value[fragmentIndex] === "#" ? "heading" : "block",
      value: value.slice(fragmentIndex + 1).trim(),
    },
  };
}

function hasUnsupportedPrefix(line: string, from: number): boolean {
  if (line[from - 1] === "!") {
    return true;
  }

  let slashCount = 0;
  for (let index = from - 1; index >= 0 && line[index] === "\\"; index -= 1) {
    slashCount += 1;
  }
  return slashCount % 2 === 1;
}

function isSafeVaultTarget(target: string): boolean {
  if (
    target.length === 0
    || target.startsWith("/")
    || target.startsWith("~")
    || target.includes("\\")
    || /[\u0000-\u001f\u007f]/.test(target)
    || /^[a-z][a-z0-9+.-]*:/i.test(target)
  ) {
    return false;
  }

  return target.split("/").every((segment) =>
    segment.length > 0 && segment !== "." && segment !== ".."
  );
}

export function parseCompleteNoteWikilinks(line: string): CompleteNoteWikilink[] {
  const links: CompleteNoteWikilink[] = [];
  if (line.length > MAX_WIKILINK_LINE_LENGTH) {
    return links;
  }

  let cursor = 0;
  while (cursor < line.length) {
    const from = line.indexOf("[[", cursor);
    if (from < 0) {
      break;
    }
    const boundedEnd = Math.min(line.length, from + MAX_WIKILINK_TOKEN_LENGTH + 1);
    const closeOffset = line.slice(from + 2, boundedEnd).indexOf("]]" );
    if (closeOffset < 0) {
      // An incomplete or overlong opener owns the remainder of the line, so
      // an apparent inner token must never become an independent action.
      break;
    }
    const to = from + 2 + closeOffset + 2;
    const source = line.slice(from, to);
    const inner = source.slice(2, -2);
    cursor = to;
    if (source.length > MAX_WIKILINK_TOKEN_LENGTH || inner.includes("[[")) {
      // A nested opener makes ownership of every following close uncertain.
      // Fail the remainder of the line literal instead of promoting siblings
      // that may still belong to the malformed outer construct.
      break;
    }
    if (/[\[\]\u0000-\u001f\u007f]/.test(inner) || hasUnsupportedPrefix(line, from)) {
      continue;
    }

    const parts = inner.split("|");
    if (parts.length > 2 || (parts.length === 2 && parts[1].trim().length === 0)) {
      continue;
    }

    const [rawTarget, rawAlias] = parts;
    const { target, fragment } = splitFragment(rawTarget.trim());
    const alias = rawAlias?.trim() || null;
    if (!isSafeVaultTarget(target) || (fragment !== null && fragment.value.length === 0)) {
      continue;
    }

    links.push({
      from,
      to,
      source,
      target,
      alias,
      displayText: alias ?? target,
      fragment,
    });
  }

  return links;
}

function withoutMarkdownExtension(value: string): string {
  return value.endsWith(".md") ? value.slice(0, -3) : value;
}

export function resolveCompleteNoteWikilink(
  link: CompleteNoteWikilink,
  notes: readonly WikilinkNoteSummary[],
): WikilinkResolution {
  if (link.target.includes("/")) {
    const expectedPath = withoutMarkdownExtension(link.target);
    const match = notes.find((note) =>
      withoutMarkdownExtension(note.path) === expectedPath
    );
    if (match) {
      return {
        status: "resolved",
        path: match.path,
        displayText: link.displayText,
        fragment: link.fragment,
      };
    }
  } else {
    const expectedStem = withoutMarkdownExtension(link.target);
    const matches = notes.filter((note) => {
      const filename = note.path.slice(note.path.lastIndexOf("/") + 1);
      return withoutMarkdownExtension(filename) === expectedStem;
    });
    if (matches.length === 1) {
      return {
        status: "resolved",
        path: matches[0].path,
        displayText: link.displayText,
        fragment: link.fragment,
      };
    }
    if (matches.length > 1) {
      return {
        status: "ambiguous",
        displayText: link.displayText,
        fragment: link.fragment,
      };
    }
  }

  return {
    status: "missing",
    displayText: link.displayText,
    fragment: link.fragment,
  };
}
