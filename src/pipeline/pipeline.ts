import { discoverMarkdownFiles } from '../file-system';
import { parseFrontmatter } from '../frontmatter';
import { parseMarkdown } from '../parser';
import { renderToHtml } from '../html-renderer';
import { copyAssets, rewritePathsInHtml } from './assets';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname, basename } from 'path';
import { SiteConfig, BuildResult, BuildError, FrontmatterData } from '../types';

export async function build(rootDir: string, outDir: string, config: SiteConfig): Promise<BuildResult> {
  const errors: BuildError[] = [];
  const pages: string[] = [];
  const assets: string[] = [];

  // Discover
  let mdFiles: string[];
  try {
    mdFiles = await discoverMarkdownFiles(join(rootDir, 'content'), { exclude: ['node_modules', '_drafts'] });
  } catch (e) {
    errors.push({ message: `Failed to discover files: ${e.message}` });
    return { pages, assets, errors };
  }

  // Parse fm for sorting and draft
  const fileInfos: { path: string, fm: FrontmatterData, content: string }[] = [];
  for (const file of mdFiles) {
    try {
      const fullPath = join(rootDir, 'content', file);
      const fileContent = await readFile(fullPath, 'utf8');
      const { content, frontmatter } = parseFrontmatter(fileContent);
      fileInfos.push({ path: file, fm: frontmatter, content });
    } catch (e) {
      errors.push({ file, message: `Failed to parse frontmatter: ${e.message}` });
    }
  }

  // Filter drafts
  const validFiles = fileInfos.filter(info => !info.fm.draft);

  // Sort by date desc if date, else alpha
  validFiles.sort((a, b) => {
    const aDate = a.fm.date ? new Date(a.fm.date as string) : null;
    const bDate = b.fm.date ? new Date(b.fm.date as string) : null;
    if (aDate && bDate) {
      return bDate.getTime() - aDate.getTime();
    } else if (aDate) {
      return -1;
    } else if (bDate) {
      return 1;
    } else {
      return a.path.localeCompare(b.path);
    }
  });

  // Process
  for (const { path, fm, content: mdContent } of validFiles) {
    try {
      const ast = parseMarkdown(mdContent);
      const layout = fm.layout || 'default';
      const context = { title: fm.title || basename(path, '.md'), baseUrl: config.baseUrl || '', ...fm };
      const html = await renderToHtml(ast, layout, context, join(rootDir, 'layouts'));
      // Output: content/foo/bar.md -> dist/foo/bar/index.html
      const outPath = join(outDir, path.replace(/\.md$/, ''), 'index.html');
      await mkdir(dirname(outPath), { recursive: true });
      await writeFile(outPath, html);
      pages.push(outPath);
    } catch (e) {
      errors.push({ file: path, message: e.message });
    }
  }

  // Assets
  try {
    const assetList = await copyAssets(join(rootDir, 'assets'), join(outDir, 'assets'), { baseUrl: config.baseUrl });
    assets.push(...assetList);
  } catch (e) {
    errors.push({ message: `Asset copy failed: ${e.message}` });
  }

  return { pages, assets, errors };
}