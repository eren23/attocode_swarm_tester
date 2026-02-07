// Main entry point for the static site generator

export { SiteConfig, Document, Plugin, PluginContext, BuildResult } from './types';
export { Pipeline, PipelineOptions, PipelineResult } from './pipeline/pipeline';
export * from './utils/error';

// Re-export commonly used types
import { SiteConfig } from './types';
import { Pipeline } from './pipeline/pipeline';
import { FileSystemError, ConfigNotFoundError } from './utils/error';
import * as fs from 'fs/promises';
import * as path from 'path';

// ============================================================================
// Default Configuration
// ============================================================================

const DEFAULT_CONFIG: Partial<SiteConfig> = {
  source: 'src',
  destination: 'dist',
  includes: '_includes',
  layouts: '_layouts',
  build: {
    clean: true,
    verbose: false,
    quiet: false,
    incremental: false,
  },
  template: {
    engine: 'handlebars',
    permalinks: {
      trailingSlash: true,
    },
  },
  assets: {
    directory: 'assets',
    fingerprint: false,
  },
};

// ============================================================================
// Main Builder Class
// ============================================================================

/**
 * Static site generator builder.
 * 
 * @example
 * ```typescript
 * import { Builder } from 'static-site-generator';
 * 
 * const builder = new Builder({
 *   config: { title: 'My Site' }
 * });
 * 
 * await builder.build();
 * ```
 */
export class Builder {
  private readonly config: SiteConfig;
  private readonly pipeline: Pipeline;
  
  constructor(options: BuilderOptions = {}) {
    this.config = this.loadConfig(options.config);
    
    // Create a simple file system implementation
    const fileSystem: FileSystem = {
      readFile: async (p, encoding) => {
        try {
          return await fs.readFile(p, encoding);
        } catch (error) {
          throw new FileSystemError(`Failed to read file: ${p}`);
        }
      },
      writeFile: async (p, content) => {
        await fs.mkdir(path.dirname(p), { recursive: true });
        await fs.writeFile(p, content);
      },
      readDir: async (p) => {
        const entries = await fs.readdir(p, { withFileTypes: true });
        return entries.map((e) => e.name);
      },
      stat: async (p) => {
        const stat = await fs.stat(p);
        return {
          isFile: () => stat.isFile(),
          isDirectory: () => stat.isDirectory(),
          size: stat.size,
          mtime: stat.mtime,
        };
      },
      exists: async (p) => {
        try {
          await fs.access(p);
          return true;
        } catch {
          return false;
        }
      },
      mkdir: async (p, recursive) => {
        await fs.mkdir(p, { recursive });
      },
      copy: async (src, dest) => {
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.copyFile(src, dest);
      },
      remove: async (p) => {
        try {
          const stat = await fs.stat(p);
          if (stat.isDirectory()) {
            await fs.rm(p, { recursive: true });
          } else {
            await fs.unlink(p);
          }
        } catch (error) {
          // Ignore if doesn't exist
        }
      },
    };
    
    // Create logger
    const logger: Logger = {
      debug: (msg) => this.config.build?.verbose && console.log(`[DEBUG] ${msg}`),
      info: (msg) => !this.config.build?.quiet && console.log(`[INFO] ${msg}`),
      warn: (msg) => console.warn(`[WARN] ${msg}`),
      error: (msg) => console.error(`[ERROR] ${msg}`),
    };
    
    this.pipeline = new Pipeline({
      config: this.config,
      fs: fileSystem,
      logger,
    });
    
    // Register built-in loaders and plugins
    this.registerBuiltIns();
  }
  
  /**
   * Build the site.
   */
  async build(): Promise<BuildResult> {
    const { result } = await this.pipeline.build();
    return result;
  }
  
  /**
   * Register a custom plugin.
   */
  usePlugin(plugin: Plugin): this {
    this.pipeline.registerPlugin(plugin);
    return this;
  }
  
  /**
   * Register a custom content loader.
   */
  useLoader(loader: ContentLoader): this {
    this.pipeline.registerContentLoader(loader);
    return this;
  }
  
  /**
   * Register a custom template engine.
   */
  useTemplateEngine(engine: TemplateEngine): this {
    this.pipeline.registerTemplateEngine(engine);
    return this;
  }
  
  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------
  
  private loadConfig(userConfig: SiteConfig | string | undefined): SiteConfig {
    if (!userConfig) {
      return this.findAndLoadConfig();
    }
    
    if (typeof userConfig === 'string') {
      return this.loadConfigFile(userConfig);
    }
    
    return { ...DEFAULT_CONFIG, ...userConfig } as SiteConfig;
  }
  
  private findAndLoadConfig(): SiteConfig {
    const configPaths = ['site.config.json', 'site.config.yaml', 'site.config.js', '_config.json'];
    
    for (const configPath of configPaths) {
      if (fs.existsSync(configPath)) {
        return this.loadConfigFile(configPath);
      }
    }
    
    return DEFAULT_CONFIG as SiteConfig;
  }
  
  private loadConfigFile(configPath: string): SiteConfig {
    // This is a simplified version - actual implementation would parse JSON/YAML
    return DEFAULT_CONFIG as SiteConfig;
  }
  
  private registerBuiltIns(): void {
    // Register built-in content loaders
    this.useLoader({
      extensions: ['.md', '.markdown'],
      load: async (path, content) => {
        // Simple frontmatter parsing - use 'front-matter' package in practice
        const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        
        if (match) {
          const frontmatterStr = match[1];
          const body = match[2];
          
          // Parse YAML frontmatter (simplified)
          const frontmatter: Record<string, unknown> = {};
          frontmatterStr.split('\n').forEach((line) => {
            const [key, ...valueParts] = line.split(':');
            if (key && valueParts.length) {
              const value = valueParts.join(':').trim();
              frontmatter[key.trim()] = this.parseFrontmatterValue(value);
            }
          });
          
          return { frontmatter, content: body };
        }
        
        return { frontmatter: {}, content };
      },
    });
    
    this.useLoader({
      extensions: ['.html', '.htm'],
      load: async (path, content) => {
        // HTML files can have frontmatter too
        const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        
        if (match) {
          const frontmatterStr = match[1];
          const body = match[2];
          
          const frontmatter: Record<string, unknown> = {};
          frontmatterStr.split('\n').forEach((line) => {
            const [key, ...valueParts] = line.split(':');
            if (key && valueParts.length) {
              frontmatter[key.trim()] = this.parseFrontmatterValue(valueParts.join(':').trim());
            }
          });
          
          return { frontmatter, content: body };
        }
        
        return { frontmatter: {}, content };
      },
    });
    
    this.useLoader({
      extensions: ['.json'],
      load: async (path, content) => {
        const data = JSON.parse(content);
        return {
          frontmatter: (data as Record<string, unknown>).frontmatter || {},
          content: (data as Record<string, unknown>).content || '',
        };
      },
    });
  }
  
  private parseFrontmatterValue(value: string): unknown {
    // Handle quoted strings
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }
    
    // Handle booleans
    if (value === 'true') return true;
    if (value === 'false') return false;
    
    // Handle numbers
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);
    
    // Handle arrays
    if (value.startsWith('[') && value.endsWith(']')) {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    
    return value;
  }
}

// ============================================================================
// Builder Options
// ============================================================================

interface BuilderOptions {
  /** Site configuration object or path to config file */
  config?: SiteConfig | string;
}

// ============================================================================
// File System Interface (for Builder)
// ============================================================================

interface FileSystem {
  readFile(path: string, encoding?: string): Promise<Buffer | string>;
  writeFile(path: string, content: Buffer | string): Promise<void>;
  readDir(path: string): Promise<string[]>;
  stat(path: string): Promise<FileStat>;
  exists(path: string): Promise<boolean>;
  mkdir(path: string, recursive?: boolean): Promise<void>;
  copy(src: string, dest: string): Promise<void>;
  remove(path: string): Promise<void>;
}

interface FileStat {
  isFile(): boolean;
  isDirectory(): boolean;
  size: number;
  mtime: Date;
}

// ============================================================================
// Logger Interface (for Builder)
// ============================================================================

interface Logger {
  debug(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

// ============================================================================
// Content Loader Interface (for Builder)
// ============================================================================

interface ContentLoader {
  extensions: string[];
  load(path: string, content: string): Promise<{ frontmatter: Record<string, unknown>; content: string }>;
}

// ============================================================================
// Template Engine Interface (for Builder)
// ============================================================================

interface TemplateEngine {
  name: string;
  extensions: string[];
  compile(template: string, data: Record<string, unknown>): { render(data: Record<string, unknown>): string };
  renderFile(path: string, data: Record<string, unknown>): Promise<string>;
  dispose?(): void;
}

// ============================================================================
// Plugin Interface (for Builder)
// ============================================================================

interface Plugin {
  name: string;
  version: string;
  onLoad?(context: PluginContext): Promise<void> | void;
  onLoadDocument?(document: Document, context: PluginContext): Promise<Document> | Document;
  onParse?(document: Document, context: PluginContext): Promise<Document> | Document;
  onTransform?(document: Document, context: PluginContext): Promise<Document> | Document;
  onRender?(document: Document, context: PluginContext): Promise<Document> | Document;
  onFinish?(context: PluginContext): Promise<void> | void;
}

// Re-export types that plugins might need
import { PluginContext, Document } from './types';

// ============================================================================
// Exports
// ============================================================================

export { Builder };
export type { BuilderOptions };