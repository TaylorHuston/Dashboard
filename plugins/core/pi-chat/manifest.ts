export interface DashboardPluginManifest {
  id: string;
  name: string;
  kind: "core";
  version: string;
  defaultEnabled: boolean;
  capabilities: string[];
  contributes: {
    rightSidebarPanels?: string[];
    serverRoutes?: string[];
    serverTools?: string[];
    settingsSections?: string[];
  };
}

export const piChatPluginManifest = {
  id: "core.pi-chat",
  name: "Pi Chat",
  kind: "core",
  version: "0.1.0",
  defaultEnabled: false,
  capabilities: [
    "agent.chat",
    "vault.selected-note.read",
    "vault.index.search",
  ],
  contributes: {
    rightSidebarPanels: ["pi-chat"],
    serverRoutes: [
      "/api/agent/status",
      "/api/agent/prompt",
      "/api/agent/abort",
    ],
    serverTools: [
      "dashboard.selectedNoteContext",
      "dashboard.readNote",
      "dashboard.searchIndex",
    ],
    settingsSections: ["pi-chat"],
  },
} satisfies DashboardPluginManifest;
