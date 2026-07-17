import { describe, expect, it } from "vitest";
import {
  createDashboardHistoryState,
  acknowledgePopTraversal,
  planHistoryWrite,
  planPopTransition,
  readDashboardHistoryEntry,
  resolveUrlNote,
  settlePopTransition,
  withNotePath,
} from "./browserHistory.js";

describe("DASH-E001/DASH-002 URL-backed note history", () => {
  it("R3-S1/R3-S8 encodes the complete vault-relative path without disturbing other URL state", () => {
    const current = new URL("http://127.0.0.1:5175/?panel=files#editor");

    const next = withNotePath(current, "Areas/Deep/Résumé #1?.md");

    expect(next.href).toBe(
      "http://127.0.0.1:5175/?panel=files&note=Areas%2FDeep%2FR%C3%A9sum%C3%A9+%231%3F.md#editor",
    );
    expect(current.href).toBe("http://127.0.0.1:5175/?panel=files#editor");
  });

  it("R3-S4 resolves a decoded URL note only by exact inventory membership", () => {
    const url = withNotePath(
      new URL("http://127.0.0.1:5175/?panel=files#editor"),
      "Areas/Deep/Résumé #1?.md",
    );

    expect(resolveUrlNote(url, ["Alpha.md", "Areas/Deep/Résumé #1?.md"])).toEqual({
      kind: "resolved",
      notePath: "Areas/Deep/Résumé #1?.md",
    });
  });

  it.each([
    ["absent", "http://127.0.0.1:5175/"],
    ["malformed", "http://127.0.0.1:5175/?note=%E0%A4%A"],
    ["unsafe", "http://127.0.0.1:5175/?note=../Private.md"],
    ["missing", "http://127.0.0.1:5175/?note=Missing.md"],
    ["missing", "http://127.0.0.1:5175/?note=alpha.md"],
  ])("R3-S5 canonicalizes a %s URL without accepting an inexact path", (reason, href) => {
    expect(resolveUrlNote(new URL(href), ["Alpha.md", "Today.md"])).toEqual({
      kind: "fallback",
      notePath: "Alpha.md",
      reason,
    });
  });

  it("R3-S5 uses an honest no-note fallback for an empty inventory", () => {
    expect(resolveUrlNote(new URL("http://127.0.0.1:5175/?note=Missing.md"), [])).toEqual({
      kind: "fallback",
      notePath: null,
      reason: "missing",
    });
  });

  it("R3-S8 creates and recognizes only minimal Dashboard-owned entry metadata", () => {
    const state = createDashboardHistoryState({
      sessionId: "session-1",
      rootEpoch: "epoch-1",
      entryId: "entry-4",
      index: 4,
      notePath: "Areas/Deep/Roadmap.md",
    });

    expect(state).toEqual({
      dashboardNote: {
        schema: 1,
        sessionId: "session-1",
        rootEpoch: "epoch-1",
        entryId: "entry-4",
        index: 4,
        notePath: "Areas/Deep/Roadmap.md",
      },
    });
    expect(readDashboardHistoryEntry(state)).toEqual(state.dashboardNote);
    expect(JSON.stringify(state)).not.toMatch(/vaultRoot|content|version|file:\/\//i);
  });

  it("R3-S1/R3-S6 pushes a different note, ignores the same note, and replaces canonical state", () => {
    const current = createDashboardHistoryState({
      sessionId: "session-1",
      rootEpoch: "epoch-1",
      entryId: "entry-2",
      index: 2,
      notePath: "Alpha.md",
    });

    expect(planHistoryWrite(current, {
      kind: "select",
      sessionId: "session-1",
      rootEpoch: "epoch-1",
      entryId: "entry-3",
      notePath: "Beta.md",
    })).toEqual(expect.objectContaining({
      kind: "push",
      state: expect.objectContaining({
        dashboardNote: expect.objectContaining({ entryId: "entry-3", index: 3, notePath: "Beta.md" }),
      }),
    }));
    expect(planHistoryWrite(current, {
      kind: "select",
      sessionId: "session-1",
      rootEpoch: "epoch-1",
      entryId: "unused",
      notePath: "Alpha.md",
    })).toEqual({ kind: "none", state: current });
    expect(planHistoryWrite(current, {
      kind: "replace",
      sessionId: "session-1",
      rootEpoch: "epoch-1",
      entryId: "unused",
      notePath: "Renamed.md",
    })).toEqual(expect.objectContaining({
      kind: "replace",
      state: expect.objectContaining({
        dashboardNote: expect.objectContaining({ entryId: "entry-2", index: 2, notePath: "Renamed.md" }),
      }),
    }));
  });

  it("DASH-005 R3-S11 restores a popped entry, suppresses restoration, and replays once after approval", () => {
    const active = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-3", index: 3, notePath: "Three.md",
    }).dashboardNote;
    const destination = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-1", index: 1, notePath: "One.md",
    }).dashboardNote;

    const started = planPopTransition(active, destination, "intent-1");
    expect(started).toEqual(expect.objectContaining({ kind: "restore", traversalDelta: 2 }));
    if (started.kind !== "restore") throw new Error("Expected owned pop restoration");

    const restored = acknowledgePopTraversal(started.controller, active);
    expect(restored).toEqual(expect.objectContaining({ kind: "suppressed" }));
    if (restored.kind !== "suppressed") throw new Error("Expected suppressed restore");

    const approved = settlePopTransition(restored.controller, "intent-1", "proceed");
    expect(approved).toEqual(expect.objectContaining({ kind: "replay", traversalDelta: -2 }));
    if (approved.kind !== "replay") throw new Error("Expected replay");

    expect(acknowledgePopTraversal(approved.controller, destination)).toEqual({
      kind: "adopt",
      destination,
      controller: null,
    });
  });

  it("DASH-005 R3-S11 ignores stale settlements after a newer pop intent supersedes them", () => {
    const active = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-3", index: 3, notePath: "Three.md",
    }).dashboardNote;
    const destination = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-2", index: 2, notePath: "Two.md",
    }).dashboardNote;
    const newer = planPopTransition(active, destination, "intent-2");
    if (newer.kind !== "restore") throw new Error("Expected owned pop restoration");

    expect(settlePopTransition(newer.controller, "intent-1", "proceed")).toEqual({
      kind: "ignored",
      controller: newer.controller,
    });
  });

  it("DASH-002 R3-S7 guards a prior opaque root epoch using the session-global index", () => {
    const active = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-2", entryId: "entry-4", index: 4, notePath: "Same.md",
    }).dashboardNote;
    const oldRootEntry = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-2", index: 2, notePath: "Same.md",
    }).dashboardNote;

    expect(planPopTransition(active, oldRootEntry, "intent-root")).toEqual(
      expect.objectContaining({ kind: "restore", traversalDelta: 2 }),
    );
  });

  it("DASH-002 R3-S7 preserves the session-global index when replacing a root epoch", () => {
    const current = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-4", index: 4, notePath: "Old.md",
    });

    expect(planHistoryWrite(current, {
      kind: "replace",
      sessionId: "session-1",
      rootEpoch: "epoch-2",
      entryId: "unused",
      notePath: null,
    })).toEqual(expect.objectContaining({
      kind: "replace",
      state: expect.objectContaining({
        dashboardNote: expect.objectContaining({ entryId: "entry-4", index: 4, rootEpoch: "epoch-2" }),
      }),
    }));
  });

  it("DASH-005 R3-S11 cancels a restored pop without replaying it", () => {
    const active = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-2", index: 2, notePath: "Two.md",
    }).dashboardNote;
    const destination = createDashboardHistoryState({
      sessionId: "session-1", rootEpoch: "epoch-1", entryId: "entry-1", index: 1, notePath: "One.md",
    }).dashboardNote;
    const planned = planPopTransition(active, destination, "intent-cancel");
    if (planned.kind !== "restore") throw new Error("Expected owned pop restoration");
    const restored = acknowledgePopTraversal(planned.controller, active);
    if (restored.kind !== "suppressed") throw new Error("Expected suppressed restore");

    expect(settlePopTransition(restored.controller, "intent-cancel", "cancel")).toEqual({
      kind: "cancel",
      controller: null,
    });
  });
});
