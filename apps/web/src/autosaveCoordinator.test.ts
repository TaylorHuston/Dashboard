import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createAutosaveCoordinator,
  type AutosaveSource,
  type AutosaveWriteRequest,
  type AutosaveWriteResult,
} from "./autosaveCoordinator.js";

function source(overrides: Partial<AutosaveSource> = {}): AutosaveSource {
  return {
    identity: "vault:note.md",
    vaultRoot: "/vault",
    path: "note.md",
    content: "original",
    version: "version-1",
    eligibility: "ready",
    ...overrides,
  };
}

function saved(request: AutosaveWriteRequest, version = "version-2"): AutosaveWriteResult {
  return {
    kind: "saved",
    saved: { content: request.content, version },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((currentResolve) => {
    resolve = currentResolve;
  });
  return { promise, resolve };
}

describe("autosave coordinator", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes the latest exact draft 750ms after the last eligible edit", async () => {
    vi.useFakeTimers();
    const write = vi.fn(async (request: AutosaveWriteRequest) => saved(request));
    const coordinator = createAutosaveCoordinator({ write });

    coordinator.open(source());
    coordinator.edit("first draft");
    await vi.advanceTimersByTimeAsync(400);
    coordinator.edit("latest **exact** draft");
    await vi.advanceTimersByTimeAsync(749);

    expect(write).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);

    expect(write).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledWith({
      sourceIdentity: "vault:note.md",
      expectedVaultRoot: "/vault",
      path: "note.md",
      content: "latest **exact** draft",
      expectedVersion: "version-1",
      generation: 2,
    });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "saved",
      draft: "latest **exact** draft",
      baseline: "latest **exact** draft",
      version: "version-2",
    });
  });

  it("flushes the latest pending generation immediately", async () => {
    vi.useFakeTimers();
    const write = vi.fn(async (request: AutosaveWriteRequest) => saved(request));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("keyboard draft");

    await coordinator.flush();

    expect(write).toHaveBeenCalledOnce();
    expect(write.mock.calls[0]?.[0].content).toBe("keyboard draft");
    await vi.advanceTimersByTimeAsync(1000);
    expect(write).toHaveBeenCalledOnce();
  });

  it("keeps one request in flight and queues a newer dirty generation", async () => {
    vi.useFakeTimers();
    const first = deferred<AutosaveWriteResult>();
    const write = vi
      .fn<(request: AutosaveWriteRequest) => Promise<AutosaveWriteResult>>()
      .mockImplementationOnce(() => first.promise)
      .mockImplementation(async (request) => saved(request, "version-3"));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("first saved generation");
    await vi.advanceTimersByTimeAsync(750);

    coordinator.edit("newer visible draft");
    await vi.advanceTimersByTimeAsync(750);
    expect(write).toHaveBeenCalledOnce();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "saving",
      draft: "newer visible draft",
      baseline: "original",
    });

    first.resolve(saved(write.mock.calls[0]![0]));
    await vi.advanceTimersByTimeAsync(0);

    expect(write).toHaveBeenCalledTimes(2);
    expect(write.mock.calls[1]?.[0]).toMatchObject({
      content: "newer visible draft",
      expectedVersion: "version-2",
      generation: 2,
    });
    expect(coordinator.getSnapshot().draft).toBe("newer visible draft");
  });

  it("makes an in-flight keyboard flush queue the follow-up immediately", async () => {
    vi.useFakeTimers();
    const first = deferred<AutosaveWriteResult>();
    const write = vi
      .fn<(request: AutosaveWriteRequest) => Promise<AutosaveWriteResult>>()
      .mockImplementationOnce(() => first.promise)
      .mockImplementation(async (request) => saved(request, "version-3"));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("first");
    await vi.advanceTimersByTimeAsync(750);
    coordinator.edit("second");

    const flushed = coordinator.flush();
    expect(write).toHaveBeenCalledOnce();
    first.resolve(saved(write.mock.calls[0]![0]));
    await flushed;

    expect(write).toHaveBeenCalledTimes(2);
    expect(write.mock.calls[1]?.[0].content).toBe("second");
  });

  it("pauses after failure and retries the latest draft only when commanded", async () => {
    vi.useFakeTimers();
    const write = vi
      .fn<(request: AutosaveWriteRequest) => Promise<AutosaveWriteResult>>()
      .mockResolvedValueOnce({ kind: "error", message: "Disk unavailable" })
      .mockImplementation(async (request) => saved(request));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("failed draft");
    await vi.advanceTimersByTimeAsync(750);

    coordinator.edit("newer retry draft");
    await vi.advanceTimersByTimeAsync(5000);
    expect(write).toHaveBeenCalledOnce();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "error",
      message: "Disk unavailable",
      draft: "newer retry draft",
    });

    await coordinator.retry();

    expect(write).toHaveBeenCalledTimes(2);
    expect(write.mock.calls[1]?.[0]).toMatchObject({
      content: "newer retry draft",
      expectedVersion: "version-1",
    });
  });

  it("pauses on conflict and never retries automatically", async () => {
    vi.useFakeTimers();
    const write = vi.fn(async () => ({
      kind: "conflict" as const,
      message: "Source changed externally.",
    }));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("local conflict draft");
    await vi.advanceTimersByTimeAsync(750);
    coordinator.edit("still local");
    await coordinator.retry();
    await vi.advanceTimersByTimeAsync(5000);

    expect(write).toHaveBeenCalledOnce();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "conflict",
      draft: "still local",
      baseline: "original",
    });
  });

  it("treats a saved response with different content as an external conflict", async () => {
    vi.useFakeTimers();
    const write = vi.fn(async () => ({
      kind: "saved" as const,
      saved: { content: "external content", version: "external-version" },
    }));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("local draft");

    await coordinator.flush();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "conflict",
      message: "Source changed externally. Your draft is retained.",
      draft: "local draft",
      baseline: "original",
      version: "version-1",
    });
  });

  it.each(["read-only", "unavailable", "invalid"] as const)(
    "blocks writes while the source is %s",
    async (eligibility) => {
      vi.useFakeTimers();
      const write = vi.fn(async (request: AutosaveWriteRequest) => saved(request));
      const coordinator = createAutosaveCoordinator({ write });
      coordinator.open(source({ eligibility }));
      coordinator.edit("blocked draft");
      await coordinator.flush();
      await vi.advanceTimersByTimeAsync(5000);

      expect(write).not.toHaveBeenCalled();
      expect(coordinator.getSnapshot().status).toBe("blocked");
    },
  );

  it("ignores a completed request after a different source identity opens", async () => {
    vi.useFakeTimers();
    const oldWrite = deferred<AutosaveWriteResult>();
    const newWrite = deferred<AutosaveWriteResult>();
    const write = vi
      .fn<(request: AutosaveWriteRequest) => Promise<AutosaveWriteResult>>()
      .mockImplementationOnce(() => oldWrite.promise)
      .mockImplementationOnce(() => newWrite.promise);
    const snapshots: string[] = [];
    const coordinator = createAutosaveCoordinator({
      write,
      onSnapshot: (snapshot) => snapshots.push(snapshot.sourceIdentity ?? "none"),
    });
    coordinator.open(source());
    coordinator.edit("old source draft");
    await vi.advanceTimersByTimeAsync(750);

    coordinator.open(
      source({
        identity: "vault:other.md",
        path: "other.md",
        content: "other source",
        version: "other-version",
      }),
    );
    coordinator.edit("other source draft");
    let newFlushSettled = false;
    const newFlush = coordinator.flush().then(() => {
      newFlushSettled = true;
    });
    expect(write).toHaveBeenCalledTimes(2);
    oldWrite.resolve({
      kind: "saved",
      saved: { content: "old source draft", version: "stale-version" },
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(newFlushSettled).toBe(false);
    expect(coordinator.getSnapshot()).toMatchObject({
      sourceIdentity: "vault:other.md",
      status: "saving",
      draft: "other source draft",
      baseline: "other source",
    });

    newWrite.resolve(saved(write.mock.calls[1]![0], "other-saved-version"));
    await newFlush;

    expect(coordinator.getSnapshot()).toMatchObject({
      sourceIdentity: "vault:other.md",
      path: "other.md",
      draft: "other source draft",
      baseline: "other source draft",
      version: "other-saved-version",
      status: "saved",
    });
    expect(snapshots.at(-1)).toBe("vault:other.md");
  });

  it("flushes and waits before an eligible transition, but guards paused drafts", async () => {
    vi.useFakeTimers();
    const write = vi.fn(async (request: AutosaveWriteRequest) => saved(request));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("transition draft");

    await expect(coordinator.prepareTransition()).resolves.toBe("proceed");
    expect(write).toHaveBeenCalledOnce();

    coordinator.open(source());
    coordinator.edit("blocked transition draft");
    coordinator.setEligibility("read-only");
    await expect(coordinator.prepareTransition()).resolves.toBe("guard");
    expect(write).toHaveBeenCalledOnce();
  });

  it("waits for a compensating save when the draft reverts during an in-flight write", async () => {
    vi.useFakeTimers();
    const firstWrite = deferred<AutosaveWriteResult>();
    const write = vi
      .fn<(request: AutosaveWriteRequest) => Promise<AutosaveWriteResult>>()
      .mockImplementationOnce(() => firstWrite.promise)
      .mockImplementation(async (request) => saved(request, "version-2"));
    const coordinator = createAutosaveCoordinator({ write });
    coordinator.open(source());
    coordinator.edit("temporary draft");
    await vi.advanceTimersByTimeAsync(750);

    coordinator.edit("original");
    let transitionSettled = false;
    const transition = coordinator.prepareTransition().then((result) => {
      transitionSettled = true;
      return result;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(transitionSettled).toBe(false);

    firstWrite.resolve({
      kind: "saved",
      saved: { content: "temporary draft", version: "version-1" },
    });

    await expect(transition).resolves.toBe("proceed");
    expect(write).toHaveBeenCalledTimes(2);
    expect(write.mock.calls[1]?.[0]).toMatchObject({
      content: "original",
      expectedVersion: "version-1",
    });
    expect(coordinator.getSnapshot()).toMatchObject({
      draft: "original",
      baseline: "original",
      version: "version-2",
      status: "saved",
    });
  });
});
