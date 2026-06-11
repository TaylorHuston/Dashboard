export interface MarkdownNoteTreeFileNode {
  kind: "file";
  name: string;
  path: string;
}

export interface MarkdownNoteTreeDirectoryNode {
  kind: "directory";
  name: string;
  path: string;
  children: MarkdownNoteTreeNode[];
}

export type MarkdownNoteTreeNode = MarkdownNoteTreeDirectoryNode | MarkdownNoteTreeFileNode;

export function buildMarkdownNoteTree(notePaths: readonly string[]): MarkdownNoteTreeNode[] {
  const root: MarkdownNoteTreeDirectoryNode = {
    kind: "directory",
    name: "",
    path: "",
    children: [],
  };
  const directories = new Map<string, MarkdownNoteTreeDirectoryNode>([["", root]]);

  for (const notePath of notePaths) {
    const segments = notePath.split(/[\\/]+/).filter(Boolean);

    if (segments.length === 0) {
      continue;
    }

    let parent = root;
    let directoryPath = "";

    for (const segment of segments.slice(0, -1)) {
      directoryPath = directoryPath ? `${directoryPath}/${segment}` : segment;

      let directory = directories.get(directoryPath);

      if (!directory) {
        directory = {
          kind: "directory",
          name: segment,
          path: directoryPath,
          children: [],
        };
        directories.set(directoryPath, directory);
        parent.children.push(directory);
      }

      parent = directory;
    }

    parent.children.push({
      kind: "file",
      name: segments[segments.length - 1],
      path: notePath,
    });
  }

  sortMarkdownNoteTreeNodes(root.children);
  return root.children;
}

function sortMarkdownNoteTreeNodes(nodes: MarkdownNoteTreeNode[]): void {
  nodes.sort(compareMarkdownNoteTreeNodes);

  for (const node of nodes) {
    if (node.kind === "directory") {
      sortMarkdownNoteTreeNodes(node.children);
    }
  }
}

function compareMarkdownNoteTreeNodes(
  left: MarkdownNoteTreeNode,
  right: MarkdownNoteTreeNode,
): number {
  const byName = left.name.localeCompare(right.name, undefined, { sensitivity: "base" });

  if (byName !== 0) {
    return byName;
  }

  const byExactName = left.name.localeCompare(right.name);

  if (byExactName !== 0) {
    return byExactName;
  }

  if (left.kind !== right.kind) {
    return left.kind === "directory" ? -1 : 1;
  }

  return left.path.localeCompare(right.path);
}
