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

export interface PlaywrightFixturePaths {
  fixtureSourceVaultPath: string;
  defaultAlternateFixtureVaultPath: string;
  fixtureWorkspacePath: string;
  fixtureVaultPath: string;
  fixtureAlternateVaultPath: string;
}

const defaultPlaywrightFixturePaths: PlaywrightFixturePaths = {
  fixtureSourceVaultPath,
  defaultAlternateFixtureVaultPath,
  fixtureWorkspacePath,
  fixtureVaultPath,
  fixtureAlternateVaultPath,
};

function assertDisposableFixtureTarget(sourcePath: string, targetPath: string) {
  const targetFromSource = path.relative(sourcePath, targetPath);
  const sourceFromTarget = path.relative(targetPath, sourcePath);
  const isInside = (relativePath: string) =>
    relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));

  if (isInside(targetFromSource) || isInside(sourceFromTarget)) {
    throw new Error("Playwright fixture source and disposable target must be separate directories");
  }
}

function isPathInsideOrEqual(parentPath: string, candidatePath: string) {
  const relativePath = path.relative(parentPath, candidatePath);
  return relativePath === "" || (!relativePath.startsWith("..") && !path.isAbsolute(relativePath));
}

function commonPathAncestor(candidatePaths: string[]) {
  let ancestorPath = path.resolve(candidatePaths[0]);

  while (
    !candidatePaths.every((candidatePath) =>
      isPathInsideOrEqual(ancestorPath, path.resolve(candidatePath)),
    )
  ) {
    const parentPath = path.dirname(ancestorPath);
    if (parentPath === ancestorPath) {
      return ancestorPath;
    }
    ancestorPath = parentPath;
  }

  return ancestorPath;
}

async function canonicalizePotentialPath(candidatePath: string) {
  let existingPath = path.resolve(candidatePath);
  const missingSegments: string[] = [];

  for (;;) {
    try {
      return path.join(await fs.realpath(existingPath), ...missingSegments);
    } catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") {
        throw error;
      }

      const parentPath = path.dirname(existingPath);
      if (parentPath === existingPath) {
        throw error;
      }
      missingSegments.unshift(path.basename(existingPath));
      existingPath = parentPath;
    }
  }
}

async function assertSourceOutsideDisposableWorkspace(sourcePath: string, workspacePath: string) {
  const canonicalSourcePath = await fs.realpath(sourcePath);
  const canonicalWorkspacePath = await canonicalizePotentialPath(workspacePath);

  if (
    isPathInsideOrEqual(canonicalWorkspacePath, canonicalSourcePath) ||
    isPathInsideOrEqual(canonicalSourcePath, canonicalWorkspacePath)
  ) {
    throw new Error(
      `Playwright fixture source must remain outside the disposable workspace: ${sourcePath}`,
    );
  }
}

async function assertRealDirectory(directoryPath: string, label: string) {
  const directoryStat = await fs.lstat(directoryPath);
  if (directoryStat.isSymbolicLink()) {
    throw new Error(`${label} must not be a symbolic link: ${directoryPath}`);
  }
  if (!directoryStat.isDirectory()) {
    throw new Error(`${label} must be a directory: ${directoryPath}`);
  }
}

async function assertPathHasNoSymbolicLinksBelow(
  trustedAncestorPath: string,
  candidatePath: string,
  label: string,
) {
  const relativePath = path.relative(
    path.resolve(trustedAncestorPath),
    path.resolve(candidatePath),
  );
  let currentPath = path.resolve(trustedAncestorPath);

  for (const segment of relativePath.split(path.sep).filter(Boolean)) {
    currentPath = path.join(currentPath, segment);
    try {
      const pathStat = await fs.lstat(currentPath);
      if (pathStat.isSymbolicLink()) {
        throw new Error(`${label} must not traverse a symbolic link: ${currentPath}`);
      }
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        return;
      }
      throw error;
    }
  }
}

async function assertPreparedFixtureTarget(targetPath: string, workspacePath: string) {
  await assertRealDirectory(targetPath, "Prepared Playwright fixture target");
  const canonicalTargetPath = await fs.realpath(targetPath);
  const canonicalWorkspacePath = await fs.realpath(workspacePath);

  if (
    canonicalTargetPath === canonicalWorkspacePath ||
    !isPathInsideOrEqual(canonicalWorkspacePath, canonicalTargetPath)
  ) {
    throw new Error(`Prepared Playwright fixture target escaped its workspace: ${targetPath}`);
  }
}

export async function preparePlaywrightFixtureForPaths(paths: PlaywrightFixturePaths) {
  assertDisposableFixtureTarget(paths.fixtureSourceVaultPath, paths.fixtureVaultPath);
  assertDisposableFixtureTarget(
    paths.defaultAlternateFixtureVaultPath,
    paths.fixtureAlternateVaultPath,
  );

  await assertRealDirectory(paths.fixtureSourceVaultPath, "Playwright fixture source");
  await assertRealDirectory(
    paths.defaultAlternateFixtureVaultPath,
    "Playwright alternate fixture source",
  );
  await assertSourceOutsideDisposableWorkspace(
    paths.fixtureSourceVaultPath,
    paths.fixtureWorkspacePath,
  );
  await assertSourceOutsideDisposableWorkspace(
    paths.defaultAlternateFixtureVaultPath,
    paths.fixtureWorkspacePath,
  );
  const trustedAncestorPath = commonPathAncestor([
    paths.fixtureSourceVaultPath,
    paths.defaultAlternateFixtureVaultPath,
    paths.fixtureWorkspacePath,
  ]);
  await assertPathHasNoSymbolicLinksBelow(
    trustedAncestorPath,
    paths.fixtureWorkspacePath,
    "Playwright disposable workspace",
  );

  await fs.rm(paths.fixtureWorkspacePath, { force: true, recursive: true });
  await fs.mkdir(paths.fixtureWorkspacePath, { recursive: true });
  await fs.cp(paths.fixtureSourceVaultPath, paths.fixtureVaultPath, {
    recursive: true,
    filter: (sourcePath) => {
      const relativePath = path.relative(paths.fixtureSourceVaultPath, sourcePath);
      return relativePath !== ".dashboard" && !relativePath.startsWith(`.dashboard${path.sep}`);
    },
  });
  await fs.cp(paths.defaultAlternateFixtureVaultPath, paths.fixtureAlternateVaultPath, {
    recursive: true,
    filter: (sourcePath) => {
      const relativePath = path.relative(paths.defaultAlternateFixtureVaultPath, sourcePath);
      return relativePath !== ".dashboard" && !relativePath.startsWith(`.dashboard${path.sep}`);
    },
  });

  await assertPreparedFixtureTarget(paths.fixtureVaultPath, paths.fixtureWorkspacePath);
  await assertPreparedFixtureTarget(paths.fixtureAlternateVaultPath, paths.fixtureWorkspacePath);

  await reconcileDashboardIndex(paths.fixtureVaultPath);
  await reconcileDashboardIndex(paths.fixtureAlternateVaultPath);
}

export default async function preparePlaywrightFixture() {
  await preparePlaywrightFixtureForPaths(defaultPlaywrightFixturePaths);
}
