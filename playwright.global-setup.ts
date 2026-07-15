import { promises as fs } from "node:fs";
import path from "node:path";
import { reconcileDashboardIndex } from "./packages/vault-core/src/index.js";
import {
  defaultAlternateFixtureVaultPath,
  fixtureAlternateVaultPath,
  fixtureSourceVaultPath,
  fixtureVaultPath,
  fixtureWorkspacePath,
} from "./playwright.paths.js";

function assertDisposableFixtureTarget(sourcePath: string, targetPath: string) {
  const targetFromSource = path.relative(sourcePath, targetPath);
  const sourceFromTarget = path.relative(targetPath, sourcePath);
  const isInside = (relativePath: string) =>
    relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));

  if (isInside(targetFromSource) || isInside(sourceFromTarget)) {
    throw new Error("Playwright fixture source and disposable target must be separate directories");
  }
}

export default async function preparePlaywrightFixture() {
  assertDisposableFixtureTarget(fixtureSourceVaultPath, fixtureVaultPath);
  assertDisposableFixtureTarget(defaultAlternateFixtureVaultPath, fixtureAlternateVaultPath);

  const sourceStat = await fs.stat(fixtureSourceVaultPath);
  if (!sourceStat.isDirectory()) {
    throw new Error(`Playwright fixture source must be a directory: ${fixtureSourceVaultPath}`);
  }

  await fs.rm(fixtureWorkspacePath, { force: true, recursive: true });
  await fs.mkdir(fixtureWorkspacePath, { recursive: true });
  await fs.cp(fixtureSourceVaultPath, fixtureVaultPath, {
    recursive: true,
    filter: (sourcePath) => {
      const relativePath = path.relative(fixtureSourceVaultPath, sourcePath);
      return relativePath !== ".dashboard" && !relativePath.startsWith(`.dashboard${path.sep}`);
    },
  });
  await fs.cp(defaultAlternateFixtureVaultPath, fixtureAlternateVaultPath, {
    recursive: true,
    filter: (sourcePath) => {
      const relativePath = path.relative(defaultAlternateFixtureVaultPath, sourcePath);
      return relativePath !== ".dashboard" && !relativePath.startsWith(`.dashboard${path.sep}`);
    },
  });

  await reconcileDashboardIndex(fixtureVaultPath);
  await reconcileDashboardIndex(fixtureAlternateVaultPath);
}
