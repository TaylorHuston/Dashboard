import { http, HttpResponse } from "msw";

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
  yamlProperties: [
    { name: "status", value: "active" },
    { name: "owner", value: "Taylor" },
    { name: "tags", value: ["dashboard", "planning"] },
  ],
  yamlParseError: null,
};

interface DashboardStoryOptions {
  readonly?: boolean;
}

export function dashboardHandlers(options: DashboardStoryOptions = {}) {
  const readonly = options.readonly ?? false;

  return [
    http.get("/api/vault/summary", () =>
      HttpResponse.json({
        vaultRoot: "/fixtures/storybook-vault",
        notes: notes.length,
        readonly,
        appState: {
          directoryPath: "/fixtures/storybook-vault/.dashboard",
          configPath: "/fixtures/storybook-vault/.dashboard/config.json",
          indexDatabasePath: "/fixtures/storybook-vault/.dashboard/index.sqlite",
        },
      }),
    ),
    http.get("/api/notes", () => HttpResponse.json(notes)),
    http.get("/api/notes/read", ({ request }) => {
      const path = new URL(request.url).searchParams.get("path");
      const note = notes.find((candidate) => candidate.path === path) ?? notes[0];

      return HttpResponse.json({
        ...selectedNote,
        ...note,
        content: note.path === notes[0].path ? sampleMarkdown : `# ${note.title}\n\nFixture content.`,
        yamlProperties: note.path === notes[0].path ? selectedNote.yamlProperties : [],
      });
    }),
    http.get("/api/plugins", () =>
      HttpResponse.json([
        {
          id: "core.pi-chat",
          name: "Pi Chat",
          enabled: false,
          capabilities: ["saved-note-read", "vault-search"],
        },
      ]),
    ),
    http.get("/api/layout/sidebars", () =>
      HttpResponse.json({
        leftWidth: 270,
        rightWidth: 300,
        leftCollapsed: false,
        rightCollapsed: false,
      }),
    ),
    http.put("/api/layout/sidebars", async ({ request }) =>
      HttpResponse.json(await request.json()),
    ),
    http.get("/api/search", () => HttpResponse.json([])),
  ];
}
