import { delay, http, HttpResponse } from "msw";

export const sampleMarkdown = `---
status: active
owner: Taylor
tags:
  - dashboard
  - planning
---
# Project Atlas

This note keeps the **current direction** close to the work.

## Next steps

- [x] Establish the local workspace
- [ ] Refine the editing flow
- [ ] Verify narrow-screen behavior
`;

const notes = [
  {
    path: "Projects/Project Atlas.md",
    title: "Project Atlas",
    updatedAt: "2026-07-14T18:00:00.000Z",
  },
  {
    path: "Projects/Reference Notes.md",
    title: "Reference Notes",
    updatedAt: "2026-07-13T20:30:00.000Z",
  },
  {
    path: "Daily/2026-07-14.md",
    title: "2026-07-14",
    updatedAt: "2026-07-14T12:00:00.000Z",
  },
];

const selectedNote = {
  ...notes[0],
  content: sampleMarkdown,
  version: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  yamlProperties: [
    { name: "status", value: "active" },
    { name: "owner", value: "Taylor" },
    { name: "tags", value: ["dashboard", "planning"] },
  ],
  yamlParseError: null,
};

interface DashboardStoryOptions {
  readonly?: boolean;
  notes?: typeof notes;
  plugins?: Array<{
    id: string;
    name: string;
    enabled: boolean;
    capabilities: string[];
  }>;
  yamlParseError?: string | null;
  yamlProperties?: typeof selectedNote.yamlProperties;
  selectedContent?: string;
  searchResults?: Array<{
    path: string;
    title: string;
    snippet: string | null;
    mtimeIso: string;
  }>;
  searchError?: string;
  searchDelay?: number | "infinite";
  saveError?: string;
  saveConflict?: boolean;
  piAgentStatus?: {
    pluginId: string;
    available: boolean;
    running: boolean;
    message: string;
  };
  streamPiResponse?: boolean;
  piPromptError?: string;
}

export function dashboardHandlers(options: DashboardStoryOptions = {}) {
  const readonly = options.readonly ?? false;
  const fixtureNotes = options.notes ?? notes;
  const fixturePlugins =
    options.plugins ??
    [
      {
        id: "core.pi-chat",
        name: "Pi Chat",
        enabled: false,
        capabilities: ["saved-note-read", "vault-search"],
      },
    ];

  return [
    http.get("/api/vault/summary", () =>
      HttpResponse.json({
        vaultRoot: "/fixtures/storybook-vault",
        notes: fixtureNotes.length,
        readonly,
        appState: {
          directoryPath: "/fixtures/storybook-vault/.dashboard",
          configPath: "/fixtures/storybook-vault/.dashboard/config.json",
          indexDatabasePath: "/fixtures/storybook-vault/.dashboard/index.sqlite",
        },
      }),
    ),
    http.get("/api/notes", () => HttpResponse.json(fixtureNotes)),
    http.get("/api/notes/read", ({ request }) => {
      const path = new URL(request.url).searchParams.get("path");
      const note = fixtureNotes.find((candidate) => candidate.path === path) ?? fixtureNotes[0] ?? notes[0];

      return HttpResponse.json({
        ...selectedNote,
        ...note,
        content:
          note.path === notes[0].path
            ? (options.selectedContent ?? sampleMarkdown)
            : `# ${note.title}\n\nFixture content.`,
        version: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        yamlProperties:
          note.path === notes[0].path
            ? (options.yamlProperties ?? selectedNote.yamlProperties)
            : [],
        yamlParseError: options.yamlParseError ?? null,
      });
    }),
    http.get("/api/plugins", () => HttpResponse.json(fixturePlugins)),
    http.get("/api/layout/sidebars", () =>
      HttpResponse.json({
        leftWidth: 320,
        rightWidth: 320,
        leftCollapsed: false,
        rightCollapsed: false,
      }),
    ),
    http.put("/api/layout/sidebars", async ({ request }) => {
      const payload = await request.json() as {
        layout: {
          leftWidth: number;
          rightWidth: number;
          leftCollapsed: boolean;
          rightCollapsed: boolean;
        };
      };
      return HttpResponse.json(payload.layout);
    }),
    http.get("/api/search", async () => {
      if (options.searchDelay !== undefined) {
        await delay(options.searchDelay);
      }

      return options.searchError
        ? HttpResponse.json({ error: options.searchError }, { status: 503 })
        : HttpResponse.json(options.searchResults ?? []);
    }),
    http.put("/api/notes/write", async ({ request }) => {
      if (options.saveConflict) {
        return HttpResponse.json(
          {
            error: "Note changed on disk",
            code: "note_version_conflict",
            expectedVersion: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            currentVersion: "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
          },
          { status: 409 },
        );
      }

      if (options.saveError) {
        return HttpResponse.json({ error: options.saveError }, { status: 500 });
      }

      const body = (await request.json()) as { path: string; content: string };
      const note = fixtureNotes.find((candidate) => candidate.path === body.path) ?? notes[0];
      return HttpResponse.json({
        ...selectedNote,
        ...note,
        content: body.content,
        version: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
        yamlParseError: null,
      });
    }),
    http.get("/api/agent/status", () =>
      HttpResponse.json(
        options.piAgentStatus ?? {
          pluginId: "core.pi-chat",
          available: true,
          running: false,
          message: "Pi agent ready",
        },
      ),
    ),
    http.post("/api/agent/prompt", () => {
      if (options.piPromptError) {
        return HttpResponse.json({ error: options.piPromptError }, { status: 503 });
      }

      if (!options.streamPiResponse) {
        return HttpResponse.text("Fixture Pi response");
      }

      return new HttpResponse(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("Working"));
          },
        }),
      );
    }),
    http.post("/api/agent/abort", () => HttpResponse.json({ aborted: true })),
  ];
}
