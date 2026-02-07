import { readdir } from 'fs/promises';
import { join, extname, relative } from 'path';

// --- BEGIN: edits by assistant (segment-based exclude + removed unused include) ---
/** Returns true if relPath should be excluded by pattern (segment or prefix match). */
function isExcluded(relPath: string, pat: string): boolean {
  if (relPath === pat) return true;
  if (relPath.startsWith(pat + '/')) return true;
  if (relPath.includes('/' + pat + '/')) return true;
  if (relPath.endsWith('/' + pat)) return true;
  return false;
}
// --- END: edits by assistant ---

export async function discoverMarkdownFiles(
  root: string,
  options: { exclude?: string[] } = {}  // include option removed (was unused)
): Promise<string[]> {
  const { exclude = [] } = options;
  const files: string[] = [];

  async function scan(dir: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      // Ignore permission errors
      return;
    }
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      const relPath = relative(root, fullPath).replace(/\\/g, '/');
      if (entry.isDirectory() && !entry.isSymbolicLink()) {
        if (!exclude.some((pat) => isExcluded(relPath, pat))) {
          await scan(fullPath);
        }
      } else if (entry.isFile() && extname(entry.name) === '.md') {
        if (!exclude.some((pat) => isExcluded(relPath, pat))) {
          files.push(relPath);
        }
      }
    }
  }

  await scan(root);
  files.sort();
  return files;
}