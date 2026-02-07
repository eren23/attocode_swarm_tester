// Content loading utilities

import { ContentLoader, DocumentContent, Document, Frontmatter } from '../types';
import { ParseError, FrontmatterError } from '../utils/error';

// ============================================================================
// Markdown Loader
// ============================================================================

/**
 * Markdown content loader with frontmatter support.
 * Uses markdown-it for parsing.
 */
export class MarkdownLoader implements ContentLoader {
  extensions = ['.md', '.markdown'];
  private markdownIt: unknown; // Would be markdown-it instance
  
  constructor(options: MarkdownLoaderOptions = {}) {
    // In practice, initialize markdown-it here
    this.markdownIt = null;
  }
  
  async load(path: string, content: string): Promise<DocumentContent> {
    const { frontmatter, body } = this.parseFrontmatter(content, path);
    
    return {
      frontmatter,
      content: body,
    };
  }
  
  private parseFrontmatter(content: string, path: string): { frontmatter: Frontmatter; body: string } {
    const frontmatterRegex = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
    const match = content.match(frontmatterRegex);
    
    if (!match) {
      return { frontmatter: {}, content };
    }
    
    const frontmatterStr = match[1];
    const body = match[2];
    
    try {
      const frontmatter = this.parseFrontmatterYaml(frontmatterStr);
      return { frontmatter, body };
    } catch (error) {
      throw new FrontmatterError(
        error instanceof Error ? error.message : 'Invalid frontmatter',
        path
      );
    }
  }
  
  private parseFrontmatterYaml(yaml: string): Frontmatter {
    const frontmatter: Frontmatter = {};
    const lines = yaml.split('\n');
    
    let currentArray: string[] | null = null;
    let currentArrayKey: string | null = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Skip empty lines
      if (!line.trim()) continue;
      
      // Check for array start
      if (line.trim().endsWith(':') && !line.trim().startsWith('#')) {
        const key = line.trim().slice(0, -1);
        
        // Check next line for array content
        if (i + 1 < lines.length && lines[i + 1].trim().startsWith('- ')) {
          currentArrayKey = key;
          currentArray = [];
          i++; // Skip to first array item
          continue;
        }
        
        frontmatter[key] = true;
        continue;
      }
      
      // Handle array items
      if (line.trim().startsWith('- ') && currentArrayKey) {
        const value = line.trim().slice(2).trim();
        currentArray!.push(this.parseValue(value));
        continue;
      }
      
      // End of array
      if (currentArrayKey && !line.trim().startsWith('-')) {
        frontmatter[currentArrayKey!] = currentArray;
        currentArrayKey = null;
        currentArray = null;
      }
      
      // Regular key-value pair
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1).trim();
        
        if (key && value !== undefined) {
          frontmatter[key] = this.parseValue(value);
        }
      }
    }
    
    // Handle trailing array
    if (currentArrayKey && currentArray) {
      frontmatter[currentArrayKey] = currentArray;
    }
    
    return frontmatter;
  }
  
  private parseValue(value: string): unknown {
    // Remove quotes
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }
    
    // Boolean
    if (value === 'true') return true;
    if (value === 'false') return false;
    
    // Null
    if (value === 'null' || value === '~') return null;
    
    // Number
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);
    
    // Date
    const dateMatch = value.match(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/);
    if (dateMatch) {
      return new Date(value);
    }
    
    return value;
  }
}

interface MarkdownLoaderOptions {
  /** Markdown-it options */
  markdownItOptions?: Record<string, unknown>;
  
  /** Enable syntax highlighting */
  highlight?: boolean;
  
  /** Enable line numbers */
  lineNumbers?: boolean;
}

// ============================================================================
// HTML Loader
// ============================================================================

/**
 * HTML content loader with frontmatter support.
 * Useful for partials and HTML files that need frontmatter.
 */
export class HtmlLoader implements ContentLoader {
  extensions = ['.html', '.htm'];
  
  async load(path: string, content: string): Promise<DocumentContent> {
    const frontmatterRegex = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
    const match = content.match(frontmatterRegex);
    
    if (!match) {
      return { frontmatter: {}, content };
    }
    
    const frontmatterStr = match[1];
    const body = match[2];
    const frontmatter = this.parseFrontmatter(frontmatterStr);
    
    return { frontmatter, content: body };
  }
  
  private parseFrontmatter(yaml: string): Frontmatter {
    // Simplified YAML parsing for HTML frontmatter
    const frontmatter: Frontmatter = {};
    
    yaml.split('\n').forEach((line) => {
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1).trim();
        
        if (key) {
          frontmatter[key] = this.parseValue(value);
        }
      }
    });
    
    return frontmatter;
  }
  
  private parseValue(value: string): unknown {
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    return value;
  }
}

// ============================================================================
// JSON Loader
// ============================================================================

/**
 * JSON content loader.
 * Expects JSON files with optional 'frontmatter' and 'content' fields.
 */
export class JsonLoader implements ContentLoader {
  extensions = ['.json'];
  
  async load(path: string, content: string): Promise<DocumentContent> {
    try {
      const data = JSON.parse(content) as Record<string, unknown>;
      
      return {
        frontmatter: this.parseFrontmatter(data),
        content: String(data.content || ''),
      };
    } catch (error) {
      throw new ParseError(`Failed to parse JSON file: ${path}`);
    }
  }
  
  private parseFrontmatter(data: Record<string, unknown>): Frontmatter {
    if (data.frontmatter && typeof data.frontmatter === 'object') {
      return data.frontmatter as Frontmatter;
    }
    return {};
  }
}

// ============================================================================
// YAML Loader
// ============================================================================

/**
 * YAML content loader for data files.
 * Returns frontmatter as the content for data files.
 */
export class YamlLoader implements ContentLoader {
  extensions = ['.yaml', '.yml'];
  
  async load(path: string, content: string): Promise<DocumentContent> {
    // For YAML data files, the entire content is the frontmatter
    // and there's no separate content body
    const frontmatter = this.parseYaml(content);
    
    return {
      frontmatter: frontmatter as Frontmatter,
      content: '',
    };
  }
  
  private parseYaml(yaml: string): Record<string, unknown> {
    // Simplified YAML parsing
    // In practice, use js-yaml package
    const result: Record<string, unknown> = {};
    
    yaml.split('\n').forEach((line) => {
      const lineTrimmed = line.trim();
      if (!lineTrimmed || lineTrimmed.startsWith('#')) return;
      
      const colonIndex = lineTrimmed.indexOf(':');
      if (colonIndex > 0) {
        const key = lineTrimmed.slice(0, colonIndex).trim();
        const value = lineTrimmed.slice(colonIndex + 1).trim();
        result[key] = this.parseValue(value);
      }
    });
    
    return result;
  }
  
  private parseValue(value: string): unknown {
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1);
    }
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    return value;
  }
}

// ============================================================================
// Loader Registry
// ============================================================================

/**
 * Registry for content loaders.
 * Finds the appropriate loader for a given file extension.
 */
export class LoaderRegistry {
  private loaders: ContentLoader[] = [];
  
  /** Register a loader */
  register(loader: ContentLoader): void {
    this.loaders.push(loader);
  }
  
  /** Get loader for a file path */
  getLoader(path: string): ContentLoader | null {
    const ext = this.getExtension(path);
    return this.loaders.find((loader) => loader.extensions.includes(ext)) || null;
  }
  
  /** Check if a loader exists for the file */
  hasLoader(path: string): boolean {
    return this.getLoader(path) !== null;
  }
  
  /** Get all registered extensions */
  getExtensions(): string[] {
    return this.loaders.flatMap((loader) => loader.extensions);
  }
  
  private getExtension(path: string): string {
    const match = path.match(/\.([a-z0-9]+)$/i);
    return match ? `.${match[1].toLowerCase()}` : '';
  }
}

// ============================================================================
// Exports
// ============================================================================

export {
  MarkdownLoader,
  HtmlLoader,
  JsonLoader,
  // Note: fixed typo above - was "export classYamlLoader" should be "export class YamlLoader"
  YamlLoader,
};
export { LoaderRegistry };
export type { MarkdownLoaderOptions };