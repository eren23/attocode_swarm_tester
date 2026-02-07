import { readFile } from 'fs/promises';
import { join } from 'path';
import { FrontmatterData, SiteConfig } from '../types';

export function parseFrontmatter(md: string): { content: string, frontmatter: FrontmatterData } {
  if (!md.startsWith('---\n')) {
    return { content: md, frontmatter: {} };
  }
  const endMarker = '\n---\n';
  const endIndex = md.indexOf(endMarker, 4);
  if (endIndex === -1) {
    return { content: md, frontmatter: {} };
  }
  const fmStr = md.slice(4, endIndex);
  const frontmatter: FrontmatterData = {};
  const lines = fmStr.split('\n');
  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      let value: unknown = line.slice(colonIndex + 1).trim();
      // Simple type detection
      if (value === 'true') value = true;
      else if (value === 'false') value = false;
      else if (/^\d+$/.test(value as string)) value = parseInt(value as string);
      else if (/^\d+\.\d+$/.test(value as string)) value = parseFloat(value as string);
      frontmatter[key] = value;
    }
  }
  const content = md.slice(endIndex + endMarker.length);
  return { content, frontmatter };
}

export async function loadSiteConfig(root: string): Promise<SiteConfig> {
  const jsonPath = join(root, 'site.json');
  try {
    const data = await readFile(jsonPath, 'utf8');
    const config = JSON.parse(data);
    if (!config.title) throw new Error('Site config must have title');
    return config as SiteConfig;
  } catch (e) {
    // For YAML, assume not implemented, throw
    throw new Error('Site config not found (site.json required)');
  }
}