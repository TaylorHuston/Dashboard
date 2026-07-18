import { afterEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { preparePlaywrightFixtureForPaths } from "../../../playwright.global-setup.js";
import { resolveExplicitFixtureSource } from "../../../playwright.paths.js";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((temporaryRoot) =>
      fs.rm(temporaryRoot, { force: true, recursive: true }),
    ),
  );
});

async function createTemporaryRoot() {
  const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), "dashboard-playwright-fixture-"));
  temporaryRoots.push(temporaryRoot);
  return temporaryRoot;
}

describe("Playwright fixture safety", () => {
  it("ignores ambient runtime vault configuration unless the explicit fixture override is set", () => {
    expect(resolveExplicitFixtureSource({
      DASHBOARD_VAULT_PATH: "/private/ambient-vault",
    })).toBeNull();
    expect(resolveExplicitFixtureSource({
      DASHBOARD_VAULT_PATH: "/private/ambient-vault",
      PLAYWRIGHT_FIXTURE_SOURCE_PATH: "test-fixtures/explicit-vault",
    })).toBe(path.resolve("test-fixtures/explicit-vault"));
  });

  it("rejects a symlinked fixture source without mutating the source", async () => {
    const temporaryRoot = await createTemporaryRoot();
    const sourcePath = path.join(temporaryRoot, "source");
    const sourceLinkPath = path.join(temporaryRoot, "source-link");
    const alternateSourcePath = path.join(temporaryRoot, "alternate-source");
    const workspacePath = path.join(temporaryRoot, "workspace");
    const sourceNotePath = path.join(sourcePath, "Source.md");

    await fs.mkdir(sourcePath);
    await fs.mkdir(alternateSourcePath);
    await fs.writeFile(sourceNotePath, "# Source\n", "utf8");
    await fs.writeFile(path.join(alternateSourcePath, "Alternate.md"), "# Alternate\n", "utf8");
    await fs.symlink(sourcePath, sourceLinkPath, "dir");

    await expect(
      preparePlaywrightFixtureForPaths({
        fixtureSourceVaultPath: sourceLinkPath,
        defaultAlternateFixtureVaultPath: alternateSourcePath,
        fixtureWorkspacePath: workspacePath,
        fixtureVaultPath: path.join(workspacePath, "vault"),
        fixtureAlternateVaultPath: path.join(workspacePath, "alternate-vault"),
      }),
    ).rejects.toThrow(/symbolic link/i);

    await expect(fs.readFile(sourceNotePath, "utf8")).resolves.toBe("# Source\n");
    await expect(fs.stat(path.join(sourcePath, ".dashboard"))).rejects.toThrow();
  });

  it("rejects a fixture source inside the disposable workspace before cleanup", async () => {
    const temporaryRoot = await createTemporaryRoot();
    const workspacePath = path.join(temporaryRoot, "workspace");
    const sourcePath = path.join(workspacePath, "source");
    const alternateSourcePath = path.join(temporaryRoot, "alternate-source");
    const sourceNotePath = path.join(sourcePath, "Source.md");

    await fs.mkdir(sourcePath, { recursive: true });
    await fs.mkdir(alternateSourcePath);
    await fs.writeFile(sourceNotePath, "# Source\n", "utf8");
    await fs.writeFile(path.join(alternateSourcePath, "Alternate.md"), "# Alternate\n", "utf8");

    await expect(
      preparePlaywrightFixtureForPaths({
        fixtureSourceVaultPath: sourcePath,
        defaultAlternateFixtureVaultPath: alternateSourcePath,
        fixtureWorkspacePath: workspacePath,
        fixtureVaultPath: path.join(workspacePath, "vault"),
        fixtureAlternateVaultPath: path.join(workspacePath, "alternate-vault"),
      }),
    ).rejects.toThrow(/disposable workspace/i);

    await expect(fs.readFile(sourceNotePath, "utf8")).resolves.toBe("# Source\n");
  });

  it("rejects a disposable workspace reached through a symbolic link", async () => {
    const temporaryRoot = await createTemporaryRoot();
    const sourcePath = path.join(temporaryRoot, "source");
    const alternateSourcePath = path.join(temporaryRoot, "alternate-source");
    const actualWorkspacePath = path.join(temporaryRoot, "actual-workspace");
    const workspaceLinkPath = path.join(temporaryRoot, "workspace-link");
    const sourceNotePath = path.join(sourcePath, "Source.md");

    await fs.mkdir(sourcePath);
    await fs.mkdir(alternateSourcePath);
    await fs.mkdir(actualWorkspacePath);
    await fs.writeFile(sourceNotePath, "# Source\n", "utf8");
    await fs.writeFile(path.join(alternateSourcePath, "Alternate.md"), "# Alternate\n", "utf8");
    await fs.symlink(actualWorkspacePath, workspaceLinkPath, "dir");

    await expect(
      preparePlaywrightFixtureForPaths({
        fixtureSourceVaultPath: sourcePath,
        defaultAlternateFixtureVaultPath: alternateSourcePath,
        fixtureWorkspacePath: workspaceLinkPath,
        fixtureVaultPath: path.join(workspaceLinkPath, "vault"),
        fixtureAlternateVaultPath: path.join(workspaceLinkPath, "alternate-vault"),
      }),
    ).rejects.toThrow(/symbolic link/i);

    await expect(fs.readFile(sourceNotePath, "utf8")).resolves.toBe("# Source\n");
  });

  it("copies real sources into real disposable targets without mutating the sources", async () => {
    const temporaryRoot = await createTemporaryRoot();
    const sourcePath = path.join(temporaryRoot, "source");
    const alternateSourcePath = path.join(temporaryRoot, "alternate-source");
    const workspacePath = path.join(temporaryRoot, "workspace");
    const fixtureVaultPath = path.join(workspacePath, "vault");
    const fixtureAlternateVaultPath = path.join(workspacePath, "alternate-vault");
    const sourceNotePath = path.join(sourcePath, "Source.md");

    await fs.mkdir(sourcePath);
    await fs.mkdir(alternateSourcePath);
    await fs.writeFile(sourceNotePath, "# Source\n", "utf8");
    await fs.writeFile(path.join(alternateSourcePath, "Alternate.md"), "# Alternate\n", "utf8");

    await preparePlaywrightFixtureForPaths({
      fixtureSourceVaultPath: sourcePath,
      defaultAlternateFixtureVaultPath: alternateSourcePath,
      fixtureWorkspacePath: workspacePath,
      fixtureVaultPath,
      fixtureAlternateVaultPath,
    });

    expect((await fs.lstat(fixtureVaultPath)).isSymbolicLink()).toBe(false);
    expect((await fs.lstat(fixtureAlternateVaultPath)).isSymbolicLink()).toBe(false);
    await expect(fs.stat(path.join(fixtureVaultPath, ".dashboard", "index.sqlite"))).resolves.toBeDefined();
    await expect(
      fs.stat(path.join(fixtureAlternateVaultPath, ".dashboard", "index.sqlite")),
    ).resolves.toBeDefined();
    await expect(fs.readFile(sourceNotePath, "utf8")).resolves.toBe("# Source\n");
    await expect(fs.stat(path.join(sourcePath, ".dashboard"))).rejects.toThrow();
  });
});
