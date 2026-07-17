export const NOTE_QUERY_PARAMETER = "note";

export type UrlNoteResolution =
  | { kind: "resolved"; notePath: string }
  | {
      kind: "fallback";
      notePath: string | null;
      reason: "absent" | "malformed" | "unsafe" | "missing";
    };

export interface DashboardHistoryEntry {
  schema: 1;
  sessionId: string;
  rootEpoch: string;
  entryId: string;
  index: number;
  notePath: string | null;
}

export interface DashboardHistoryState {
  dashboardNote: DashboardHistoryEntry;
}

type DashboardHistoryEntryInput = Omit<DashboardHistoryEntry, "schema">;

export function createDashboardHistoryState(
  entry: DashboardHistoryEntryInput,
): DashboardHistoryState {
  return { dashboardNote: { schema: 1, ...entry } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readDashboardHistoryEntry(state: unknown): DashboardHistoryEntry | null {
  if (!isRecord(state) || !isRecord(state.dashboardNote)) return null;
  const entry = state.dashboardNote;
  if (
    entry.schema !== 1 ||
    typeof entry.sessionId !== "string" ||
    entry.sessionId === "" ||
    typeof entry.rootEpoch !== "string" ||
    entry.rootEpoch === "" ||
    typeof entry.entryId !== "string" ||
    entry.entryId === "" ||
    !Number.isSafeInteger(entry.index) ||
    (entry.index as number) < 0 ||
    !(
      entry.notePath === null ||
      (typeof entry.notePath === "string" && isSafeVaultRelativeNotePath(entry.notePath))
    )
  ) {
    return null;
  }
  return entry as unknown as DashboardHistoryEntry;
}

export type HistoryWriteRequest = Omit<DashboardHistoryEntryInput, "index"> & {
  kind: "select" | "replace";
};

export type HistoryWritePlan =
  | { kind: "none"; state: DashboardHistoryState }
  | { kind: "push" | "replace"; state: DashboardHistoryState };

export function planHistoryWrite(
  currentState: unknown,
  request: HistoryWriteRequest,
): HistoryWritePlan {
  const { kind, ...target } = request;
  const current = readDashboardHistoryEntry(currentState);
  const sameSession = current !== null && current.sessionId === request.sessionId;
  const sameEpoch = sameSession && current.rootEpoch === request.rootEpoch;
  if (kind === "select" && sameEpoch && current.notePath === request.notePath) {
    return { kind: "none", state: currentState as DashboardHistoryState };
  }
  if (kind === "select") {
    return {
      kind: "push",
      state: createDashboardHistoryState({
        ...target,
        entryId: request.entryId,
        index: sameEpoch ? current.index + 1 : 0,
      }),
    };
  }
  return {
    kind: "replace",
    state: createDashboardHistoryState({
      ...target,
      entryId: sameSession ? current.entryId : request.entryId,
      index: sameSession ? current.index : 0,
    }),
  };
}

export interface PopTransitionController {
  intentId: string;
  active: DashboardHistoryEntry;
  destination: DashboardHistoryEntry;
  delta: number;
  phase: "restoring" | "awaiting-decision" | "replaying";
}

function sameEntry(left: DashboardHistoryEntry, right: DashboardHistoryEntry): boolean {
  return left.sessionId === right.sessionId &&
    left.rootEpoch === right.rootEpoch &&
    left.entryId === right.entryId &&
    left.index === right.index;
}

export function planPopTransition(
  active: DashboardHistoryEntry,
  destination: DashboardHistoryEntry,
  intentId: string,
):
  | { kind: "outside"; reason: "session" }
  | { kind: "none" }
  | { kind: "restore"; traversalDelta: number; controller: PopTransitionController } {
  if (active.sessionId !== destination.sessionId) return { kind: "outside", reason: "session" };
  if (sameEntry(active, destination)) return { kind: "none" };
  const delta = destination.index - active.index;
  if (delta === 0) return { kind: "none" };
  return {
    kind: "restore",
    traversalDelta: -delta,
    controller: { intentId, active, destination, delta, phase: "restoring" },
  };
}

export function acknowledgePopTraversal(
  controller: PopTransitionController,
  observed: DashboardHistoryEntry,
):
  | { kind: "suppressed"; controller: PopTransitionController }
  | { kind: "adopt"; destination: DashboardHistoryEntry; controller: null }
  | { kind: "unmatched"; controller: PopTransitionController } {
  if (controller.phase === "restoring" && sameEntry(controller.active, observed)) {
    return {
      kind: "suppressed",
      controller: { ...controller, phase: "awaiting-decision" },
    };
  }
  if (controller.phase === "replaying" && sameEntry(controller.destination, observed)) {
    return { kind: "adopt", destination: controller.destination, controller: null };
  }
  return { kind: "unmatched", controller };
}

export function settlePopTransition(
  controller: PopTransitionController,
  intentId: string,
  decision: "proceed" | "cancel",
):
  | { kind: "ignored"; controller: PopTransitionController }
  | { kind: "cancel"; controller: null }
  | { kind: "replay"; traversalDelta: number; controller: PopTransitionController } {
  if (controller.intentId !== intentId || controller.phase !== "awaiting-decision") {
    return { kind: "ignored", controller };
  }
  if (decision === "cancel") return { kind: "cancel", controller: null };
  return {
    kind: "replay",
    traversalDelta: controller.delta,
    controller: { ...controller, phase: "replaying" },
  };
}

export function withNotePath(url: URL, notePath: string | null): URL {
  const next = new URL(url.href);
  if (notePath === null) {
    next.searchParams.delete(NOTE_QUERY_PARAMETER);
  } else {
    next.searchParams.set(NOTE_QUERY_PARAMETER, notePath);
  }
  return next;
}

function decodeQueryPart(value: string): string | null {
  try {
    return decodeURIComponent(value.replaceAll("+", " "));
  } catch {
    return null;
  }
}

function readRawNoteParameter(url: URL):
  | { kind: "absent" }
  | { kind: "malformed" }
  | { kind: "candidate"; notePath: string } {
  const matches: string[] = [];
  const query = url.search.startsWith("?") ? url.search.slice(1) : url.search;
  for (const field of query.split("&")) {
    if (!field) continue;
    const separator = field.indexOf("=");
    const rawKey = separator === -1 ? field : field.slice(0, separator);
    const key = decodeQueryPart(rawKey);
    if (key !== NOTE_QUERY_PARAMETER) continue;
    const rawValue = separator === -1 ? "" : field.slice(separator + 1);
    const value = decodeQueryPart(rawValue);
    if (value === null) return { kind: "malformed" };
    matches.push(value);
  }
  if (matches.length === 0) return { kind: "absent" };
  if (matches.length !== 1) return { kind: "malformed" };
  return { kind: "candidate", notePath: matches[0]! };
}

function isSafeVaultRelativeNotePath(notePath: string): boolean {
  if (!notePath || notePath.startsWith("/") || notePath.includes("\\")) return false;
  if (/^[A-Za-z]:/.test(notePath) || /[\u0000-\u001f\u007f]/.test(notePath)) return false;
  const segments = notePath.split("/");
  return segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

export function resolveUrlNote(url: URL, inventory: readonly string[]): UrlNoteResolution {
  const parsed = readRawNoteParameter(url);
  const fallback = inventory[0] ?? null;
  if (parsed.kind === "absent") return { kind: "fallback", notePath: fallback, reason: "absent" };
  if (parsed.kind === "malformed") {
    return { kind: "fallback", notePath: fallback, reason: "malformed" };
  }
  if (!isSafeVaultRelativeNotePath(parsed.notePath)) {
    return { kind: "fallback", notePath: fallback, reason: "unsafe" };
  }
  if (!inventory.includes(parsed.notePath)) {
    return { kind: "fallback", notePath: fallback, reason: "missing" };
  }
  return { kind: "resolved", notePath: parsed.notePath };
}
