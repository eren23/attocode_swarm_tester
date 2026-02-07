// Site Config Loader Module - Load site configuration from project root
// =====================================================================

import { readFile } from 'fs/promises';
import { join } from 'path';
import { load as loadYAML } from 'js-yaml';

export interface SiteConfig {
  /** Site title */
  title?: string;
  
  /** Site description */
  description?: string;
  
  /** Base URL for the site */
  baseUrl?: string;
  
  /** Build configuration */
  build?: {
    /** Source directory (default: 'src') */
    srcDir?: string;
    
    /** Output directory (default: 'dist') */
    outDir?: string;
    
    /** Files to exclude from build */
    exclude?: string[];
  };
  
  /** Additional custom config */
  [key: string]: unknown;
}

/**
 * Load site configuration from project root
 * Looks for site.json or site.yaml (yaml takes precedence)
 * @param rootDir - Project root directory (default: process.cwd())
 * @returns Promise resolving to site config
 */
export async function loadSiteConfig(rootDir = process.cwd()): Promise<SiteConfig> {
  const jsonPath = join(rootDir, 'site.json');
  const yamlPath = join(rootDir, 'site.yaml');
  
  let config: SiteConfig = {};
  
  try {
    // Try YAML first
    config = loadYAML(await readFile(yamlPath, 'utf-8')) as SiteConfig;
  } catch {
    try {
      // Fall back to JSON
      const jsonContent = await readFile(jsonPath, 'utf-8');
      config = JSON.parse(jsonContent);
    } catch {
      // No config file found, use defaults
      config = {};
    }
  }
  
  return config;
}

/**
 * Get default site config values
 * @returns Default site config
 */
export function getDefaultSiteConfig(): SiteConfig {
  return {
    title: 'My Site',
    baseUrl: '/',
    build: {
      srcDir: 'src',
      outDir: 'dist',
      exclude: ['node_modules/**', '.git/**']
    }
  };
}