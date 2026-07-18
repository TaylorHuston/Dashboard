import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPiSdkChatAgentService,
  type PiChatAgentRunRequest,
} from "../../../plugins/core/pi-chat/server/agent.js";

const sdkMocks = vi.hoisted(() => ({
  createAgentSession: vi.fn(),
  createExtensionRuntime: vi.fn(() => ({ kind: "empty-extension-runtime" })),
  inMemory: vi.fn(() => ({ kind: "in-memory-session" })),
  settingsInMemory: vi.fn(() => ({ kind: "in-memory-settings" })),
}));

vi.mock("@earendil-works/pi-coding-agent", () => ({
  createAgentSession: sdkMocks.createAgentSession,
  createExtensionRuntime: sdkMocks.createExtensionRuntime,
  SessionManager: { inMemory: sdkMocks.inMemory },
  SettingsManager: { inMemory: sdkMocks.settingsInMemory },
}));

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, reject, resolve };
}

function createSession(promptPromise: Promise<void> = Promise.resolve()) {
  return {
    abort: vi.fn(async () => {}),
    dispose: vi.fn(),
    prompt: vi.fn(() => promptPromise),
    subscribe: vi.fn(() => vi.fn()),
  };
}

function createRunRequest(
  options: {
    readSelectedNote?: PiChatAgentRunRequest["tools"]["readSelectedNote"];
    signal?: AbortSignal;
  } = {},
): PiChatAgentRunRequest {
  return {
    prompt: "Summarize",
    vaultRoot: "/fixture-vault",
    selectedNotePath: null,
    readonly: true,
    tools: {
      readSelectedNote: options.readSelectedNote ?? (async () => null),
      async readNote() {
        throw new Error("not used");
      },
      async search() {
        return [];
      },
    },
    emit: vi.fn(),
    signal: options.signal ?? new AbortController().signal,
  };
}

describe("createPiSdkChatAgentService", () => {
  beforeEach(() => {
    sdkMocks.createAgentSession.mockReset();
    sdkMocks.createExtensionRuntime.mockClear();
    sdkMocks.inMemory.mockClear();
    sdkMocks.settingsInMemory.mockClear();
  });

  it("reserves the active run before async setup and rejects a concurrent run", async () => {
    const context = deferred<null>();
    const prompt = deferred<void>();
    const session = createSession(prompt.promise);
    sdkMocks.createAgentSession.mockResolvedValue({ session });
    const service = createPiSdkChatAgentService();

    const firstRun = service.run(createRunRequest({
      readSelectedNote: () => context.promise,
    }));

    expect(service.status().running).toBe(true);
    await expect(service.run(createRunRequest())).rejects.toThrow(
      "Pi chat is already responding.",
    );

    context.resolve(null);
    await vi.waitFor(() => expect(session.prompt).toHaveBeenCalledOnce());
    expect(sdkMocks.createAgentSession).toHaveBeenCalledWith(expect.objectContaining({
      noTools: "all",
      tools: [],
      settingsManager: { kind: "in-memory-settings" },
      resourceLoader: expect.objectContaining({
        getAgentsFiles: expect.any(Function),
        getExtensions: expect.any(Function),
        getSkills: expect.any(Function),
      }),
    }));
    const [{ resourceLoader }] = sdkMocks.createAgentSession.mock.calls[0]!;
    expect(resourceLoader.getAgentsFiles()).toEqual({ agentsFiles: [] });
    expect(resourceLoader.getExtensions()).toMatchObject({ extensions: [], errors: [] });
    expect(resourceLoader.getSkills()).toEqual({ skills: [], diagnostics: [] });
    prompt.resolve();
    await firstRun;

    expect(service.status().running).toBe(false);
    expect(session.dispose).toHaveBeenCalledOnce();
  });

  it("retains an abort requested during setup until the owning run clears state", async () => {
    const sessionSetup = deferred<{ session: ReturnType<typeof createSession> }>();
    const session = createSession();
    sdkMocks.createAgentSession.mockReturnValue(sessionSetup.promise);
    const service = createPiSdkChatAgentService();

    const firstRun = service.run(createRunRequest());
    await vi.waitFor(() => expect(sdkMocks.createAgentSession).toHaveBeenCalledOnce());

    await service.abort();
    expect(service.status().running).toBe(true);
    await expect(service.run(createRunRequest())).rejects.toThrow(
      "Pi chat is already responding.",
    );

    sessionSetup.resolve({ session });
    await expect(firstRun).rejects.toThrow("Pi chat response aborted.");

    expect(session.abort).toHaveBeenCalledOnce();
    expect(session.prompt).not.toHaveBeenCalled();
    expect(session.dispose).toHaveBeenCalledOnce();
    expect(service.status().running).toBe(false);
  });
});
