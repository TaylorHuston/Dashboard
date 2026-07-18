export type AutosaveEligibility = "ready" | "read-only" | "unavailable" | "invalid";
export type AutosaveStatus =
  | "clean"
  | "pending"
  | "saving"
  | "saved"
  | "error"
  | "conflict"
  | "blocked";

export interface AutosaveSource {
  identity: string;
  vaultRoot: string;
  path: string;
  content: string;
  version: string;
  eligibility: AutosaveEligibility;
}

export interface AutosaveWriteRequest {
  sourceIdentity: string;
  expectedVaultRoot: string;
  path: string;
  content: string;
  expectedVersion: string;
  generation: number;
}

export interface AutosaveSavedSource {
  content: string;
  version: string;
}

export type AutosaveWriteResult<TSaved extends AutosaveSavedSource = AutosaveSavedSource> =
  | { kind: "saved"; saved: TSaved }
  | { kind: "conflict"; message: string }
  | { kind: "error"; message: string };

export interface AutosaveSnapshot {
  sourceIdentity: string | null;
  vaultRoot: string | null;
  path: string | null;
  draft: string;
  baseline: string;
  version: string | null;
  generation: number;
  eligibility: AutosaveEligibility | null;
  status: AutosaveStatus;
  message: string;
}

export interface AutosaveCoordinatorOptions<
  TSaved extends AutosaveSavedSource = AutosaveSavedSource,
> {
  delayMs?: number;
  write: (request: AutosaveWriteRequest) => Promise<AutosaveWriteResult<TSaved>>;
  onSnapshot?: (snapshot: AutosaveSnapshot) => void;
  onSaved?: (saved: TSaved, request: AutosaveWriteRequest) => void;
}

export interface AutosaveCoordinator {
  open: (source: AutosaveSource | null) => void;
  edit: (content: string) => void;
  flush: () => Promise<void>;
  retry: () => Promise<void>;
  prepareTransition: () => Promise<"proceed" | "guard">;
  setEligibility: (eligibility: AutosaveEligibility) => void;
  rebindPath: (path: string) => void;
  getSnapshot: () => AutosaveSnapshot;
  dispose: () => void;
}

export function createAutosaveCoordinator<
  TSaved extends AutosaveSavedSource = AutosaveSavedSource,
>({
  delayMs = 750,
  write,
  onSnapshot,
  onSaved,
}: AutosaveCoordinatorOptions<TSaved>): AutosaveCoordinator {
  let source: AutosaveSource | null = null;
  let draft = "";
  let baseline = "";
  let generation = 0;
  let status: AutosaveStatus = "clean";
  let message = "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlightEpoch: number | null = null;
  let flushRequested = false;
  let lastEditAt = 0;
  let sourceEpoch = 0;
  let disposed = false;
  let settleWaiters: Array<{ epoch: number; resolve: () => void }> = [];

  function getSnapshot(): AutosaveSnapshot {
    return {
      sourceIdentity: source?.identity ?? null,
      vaultRoot: source?.vaultRoot ?? null,
      path: source?.path ?? null,
      draft,
      baseline,
      version: source?.version ?? null,
      generation,
      eligibility: source?.eligibility ?? null,
      status,
      message,
    };
  }

  function notify() {
    if (!disposed) {
      onSnapshot?.(getSnapshot());
    }
  }

  function clearPendingTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function settleFlushes(epoch?: number) {
    const matching =
      epoch === undefined ? settleWaiters : settleWaiters.filter((waiter) => waiter.epoch === epoch);
    settleWaiters =
      epoch === undefined ? [] : settleWaiters.filter((waiter) => waiter.epoch !== epoch);
    for (const waiter of matching) {
      waiter.resolve();
    }
  }

  function isPaused() {
    return status === "error" || status === "conflict";
  }

  function isDirty() {
    return Boolean(source && draft !== baseline);
  }

  function hasCurrentWrite() {
    return inFlightEpoch === sourceEpoch;
  }

  function schedule(delay: number) {
    clearPendingTimer();
    if (!source || source.eligibility !== "ready" || !isDirty() || isPaused() || hasCurrentWrite()) {
      return;
    }
    status = "pending";
    message = "";
    timer = setTimeout(() => {
      timer = null;
      void startWrite();
    }, delay);
    notify();
  }

  async function startWrite() {
    if (
      disposed ||
      !source ||
      source.eligibility !== "ready" ||
      !isDirty() ||
      isPaused() ||
      hasCurrentWrite()
    ) {
      settleFlushes(sourceEpoch);
      return;
    }

    clearPendingTimer();
    const epoch = sourceEpoch;
    const request: AutosaveWriteRequest = {
      sourceIdentity: source.identity,
      expectedVaultRoot: source.vaultRoot,
      path: source.path,
      content: draft,
      expectedVersion: source.version,
      generation,
    };
    inFlightEpoch = epoch;
    status = "saving";
    message = "Saving…";
    notify();

    let result: AutosaveWriteResult<TSaved>;
    try {
      result = await write(request);
    } catch (error) {
      result = {
        kind: "error",
        message: error instanceof Error ? error.message : "Failed to save note",
      };
    }

    if (inFlightEpoch === epoch) {
      inFlightEpoch = null;
    }
    if (disposed || epoch !== sourceEpoch || source?.identity !== request.sourceIdentity) {
      settleFlushes(epoch);
      return;
    }

    if (result.kind === "conflict") {
      flushRequested = false;
      status = "conflict";
      message = result.message;
      notify();
      settleFlushes(epoch);
      return;
    }

    if (result.kind === "error") {
      flushRequested = false;
      status = "error";
      message = result.message;
      notify();
      settleFlushes(epoch);
      return;
    }

    if (result.saved.content !== request.content) {
      flushRequested = false;
      status = "conflict";
      message = "Source changed externally. Your draft is retained.";
      notify();
      settleFlushes(epoch);
      return;
    }

    baseline = request.content;
    source.version = result.saved.version;
    onSaved?.(result.saved, request);

    if (!isDirty()) {
      flushRequested = false;
      status = "saved";
      message = "Saved";
      notify();
      settleFlushes(epoch);
      return;
    }

    if (source.eligibility !== "ready") {
      flushRequested = false;
      status = "blocked";
      message = "";
      notify();
      settleFlushes(epoch);
      return;
    }

    if (flushRequested) {
      status = "pending";
      message = "";
      notify();
      await startWrite();
      return;
    }

    const remainingDelay = Math.max(0, lastEditAt + delayMs - Date.now());
    schedule(remainingDelay);
  }

  function open(nextSource: AutosaveSource | null) {
    clearPendingTimer();
    sourceEpoch += 1;
    source = nextSource ? { ...nextSource } : null;
    draft = nextSource?.content ?? "";
    baseline = nextSource?.content ?? "";
    generation = 0;
    flushRequested = false;
    message = "";
    status = nextSource && nextSource.eligibility !== "ready" ? "blocked" : "clean";
    settleFlushes();
    notify();
  }

  function edit(content: string) {
    if (!source || disposed) {
      return;
    }
    draft = content;
    generation += 1;
    lastEditAt = Date.now();
    clearPendingTimer();

    if (isPaused()) {
      notify();
      return;
    }
    if (!isDirty()) {
      status = hasCurrentWrite() ? "saving" : "clean";
      message = hasCurrentWrite() ? "Saving…" : "";
      notify();
      return;
    }
    if (source.eligibility !== "ready") {
      status = "blocked";
      message = "";
      notify();
      return;
    }
    if (hasCurrentWrite()) {
      status = "saving";
      notify();
      return;
    }
    schedule(delayMs);
  }

  async function flush() {
    clearPendingTimer();
    if (
      !source ||
      (!isDirty() && !hasCurrentWrite()) ||
      source.eligibility !== "ready" ||
      isPaused()
    ) {
      return;
    }
    flushRequested = true;
    const settled = new Promise<void>((resolve) =>
      settleWaiters.push({ epoch: sourceEpoch, resolve }),
    );
    if (!hasCurrentWrite()) {
      void startWrite();
    }
    await settled;
  }

  async function retry() {
    if (status !== "error" || !source || source.eligibility !== "ready" || !isDirty()) {
      return;
    }
    status = "pending";
    message = "";
    notify();
    await flush();
  }

  async function prepareTransition(): Promise<"proceed" | "guard"> {
    if (!isDirty() && !hasCurrentWrite()) {
      return "proceed";
    }
    if (!source || source.eligibility !== "ready" || isPaused()) {
      return "guard";
    }
    await flush();
    return isDirty() ? "guard" : "proceed";
  }

  function setEligibility(eligibility: AutosaveEligibility) {
    if (!source) {
      return;
    }
    source.eligibility = eligibility;
    if (eligibility !== "ready") {
      clearPendingTimer();
      if (!hasCurrentWrite()) {
        status = "blocked";
        message = "";
        settleFlushes(sourceEpoch);
      }
      notify();
      return;
    }
    if (isDirty() && !isPaused() && !hasCurrentWrite()) {
      schedule(delayMs);
    } else {
      notify();
    }
  }

  function rebindPath(path: string) {
    if (source) {
      source.path = path;
      notify();
    }
  }

  function dispose() {
    disposed = true;
    clearPendingTimer();
    sourceEpoch += 1;
    settleFlushes();
  }

  return {
    open,
    edit,
    flush,
    retry,
    prepareTransition,
    setEligibility,
    rebindPath,
    getSnapshot,
    dispose,
  };
}
