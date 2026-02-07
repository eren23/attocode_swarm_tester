import { cp, mkdir, readdir } from 'fs/promises';
import { join, extname, relative } from 'path';

export async function copyAssets(srcDir: string, outDir: string, options: { baseUrl?: string } = {}): Promise<string[]> {
  const copied: string[] = [];

  async function copyRecursive(src: string, dest: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(src, { withFileTypes: true });
    } catch (e) {
      // If srcDir doesn't exist, just return empty
      return;
    }
    for (const entry of entries) {
      const srcPath = join(src, entry.name);
      const destPath = join(dest, entry.name);
      if (entry.isDirectory() && !entry.isSymbolicLink()) {
        await mkdir(destPath, { recursive: true });
        await copyRecursive(srcPath, destPath);
      } else if (entry.isFile() && extname(entry.name) !== '.md') {
        await cp(srcPath, destPath);
        copied.push(relative(outDir, destPath).replace(/\\/g, '/'));
      }
    }
  }

  await mkdir(outDir, { recursive: true });
  await copyRecursive(srcDir, outDir);
  return copied;
}

export function rewritePathsInHtml(html: string, baseUrl: string): string {
  return html.replace(/(href|src)="(\.\/[^"]*)"/g, (match, attr, path) => {
    return `${attr}="${baseUrl}${path.slice(2)}"`; // remove ./
  });
}