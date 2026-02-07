# Static Site Generator - Architecture

## Overview

A modern, plugin-driven static site generator built with TypeScript. Designed for simplicity, extensibility, and performance.

## Core Principles

1. **Functional style** - Prefer functions over classes, early returns for errors
2. **Small modules** - Single-responsibility modules with clear APIs
3. **Plugin architecture** - Core is minimal; features come from plugins
4. **No secrets in code** - Configuration over hardcoding

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLI / Entry Point                         │
│                    (src/cli.ts, src/index.ts)                    │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                         Configuration                            │
│                    (src/config/types.ts)                         │
│              - Load config files (JSON/YAML)                     │
│              - Validate against schema                           │
│              - Merge with defaults                               │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                          Pipeline                                │
│                     (src/pipeline.ts)                            │
│                                                                      │
│   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐      │
│   │  Input   │──▶│  Parse   │──▶│ Transform│──▶│  Render  │      │
│   └──────────┘   └──────────┘   └──────────┘   └──────────┘      │
│        │              │              │              │              │
│        ▼              ▼              ▼              ▼              │
│   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐      │
│   │  Loader  │   │  Parser  │   │  Plugin  │   │  Writer  │      │
│   │  Module  │   │  Module  │   │  Module  │   │  Module  │      │
│   └──────────┘   └──────────┘   └──────────┘   └──────────┘      │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                          Output                                  │
│                    (dist/, public/, etc.)                        │
└─────────────────────────────────────────────────────────────────┘
```

## Module Structure

```
src/
├── index.ts              # Main entry point, exports public API
├── cli.ts                # CLI interface (commander/yargs)
├── config/
│   ├── types.ts          # Type definitions for config
│   ├── loader.ts         # Load config from files
│   └── validator.ts      # Validate config against schema
├── pipeline/
│   ├── index.ts          # Main pipeline orchestrator
│   ├── load/             # Input phase
│   │   ├── fileLoader.ts
│   │   ├── glob.ts
│   │   └── frontmatter.ts
│   ├── parse/            # Parse phase
│   │   ├── markdown.ts
│   │   ├── html.ts
│   │   └── json.ts
│   ├── transform/        # Transform phase (plugin system)
│   │   ├── plugin.ts     # Plugin interface
│   │   └── registry.ts   # Plugin registry
│   └── render/           # Render phase
│       ├── template.ts   # Template engine interface
│       ├── helpers.ts    # Template helpers
│       └── writer.ts     # Write files to output
├── content/
│   ├── document.ts       # Document model
│   ├── collection.ts     # Collection management
│   └── url.ts            # URL generation / permalinks
├── assets/
│   ├── copier.ts         # Copy static assets
│   ├── processor.ts      # Asset pipeline (Sass, etc.)
│   └── fingerprint.ts    # Asset fingerprinting
├── utils/
│   ├── fs.ts             # File system utilities
│   ├── path.ts           # Path utilities
│   ├── log.ts            # Logging utilities
│   └── error.ts          # Error types
├── plugins/
│   ├── index.ts          # Built-in plugins
│   ├── markdown-it.ts    # Markdown-it plugin
│   ├── layouts.ts        # Layout plugin
│   └── sass.ts           # Sass compilation plugin
└── watch/
    ├── watcher.ts        # File watcher
    └── server.ts         # Development server
```

## Data Flow

### 1. Input Phase (Load)
```
Source Files (Markdown, HTML, etc.)
           │
           ▼
    ┌──────────────┐
    │   FileLoader │
    └──────────────┘
           │
           ▼
    ┌──────────────┐
    │ Frontmatter  │  ← Extract YAML/TOML frontmatter
    │   Parser     │
    └──────────────┘
           │
           ▼
    ┌──────────────┐
    │   Document   │  ← { content, frontmatter, path, ... }
    │   Model      │
    └──────────────┘
```

### 2. Parse Phase
```
Raw Content
           │
           ▼
    ┌──────────────┐
    │   Parser     │  ← Markdown → HTML, etc.
    │   Registry   │
    └──────────────┘
           │
           ▼
    ┌──────────────┐
    │  Parsed      │
    │  Content     │
    └──────────────┘
```

### 3. Transform Phase (Plugins)
```
Parsed Content
           │
           ▼
    ┌──────────────┐
    │   Plugin     │  ← Apply plugins in order
    │  Registry    │    - Syntax highlighting
    │              │    - Image processing
    │              │    - Custom transforms
    └──────────────┘
           │
           ▼
    ┌──────────────┐
    │  Transformed │
    │  Content     │
    └──────────────┘
```

### 4. Render Phase
```
Transformed Content + Templates
           │
           ▼
    ┌──────────────┐
    │   Template   │  ← Render with data
    │   Engine     │
    └──────────────┘
           │
           ▼
    ┌──────────────┐
    │    Writer    │  ← Write to output directory
    └──────────────┘
```

## Configuration Schema

```typescript
interface SiteConfig {
  // Site metadata
  title: string;
  description?: string;
  url?: string;
  language?: string;
  
  // Paths
  source: string;
  destination: string;
  includes?: string;
  layouts?: string;
  
  // Build options
  verbose?: boolean;
  quiet?: boolean;
  incremental?: boolean;
  
  // Plugins
  plugins?: PluginConfig[];
  
  // Template options
  templateEngine?: string;
  permalinks?: PermalinkOptions;
  
  // Asset options
  assets?: AssetOptions;
}

interface PluginConfig {
  name: string;
  options?: Record<string, unknown>;
}
```

## Key Interfaces

### Document Model
```typescript
interface Document {
  id: string;
  path: string;
  url: string;
  content: string;
  rendered?: string;
  frontmatter: Frontmatter;
  data: Record<string, unknown>;
  collection?: string;
  date?: Date;
  template?: string;
}
```

### Plugin Interface
```typescript
interface Plugin {
  name: string;
  version: string;
  
  // Lifecycle hooks
  onLoad?(context: PluginContext): Promise<void> | void;
  onParse?(document: Document): Promise<Document> | Document;
  onTransform?(document: Document): Promise<Document> | Document;
  onRender?(document: Document): Promise<Document> | Document;
  onFinish?(output: BuildOutput): Promise<void> | void;
}
```

### Loader Interface
```typescript
interface ContentLoader {
  extensions: string[];
  load(path: string): Promise<DocumentContent>;
}
```

## Plugin System

Plugins extend functionality through lifecycle hooks:

1. **onLoad** - Before parsing, for content loading/filtering
2. **onParse** - Transform raw content (e.g., markdown → HTML)
3. **onTransform** - Modify parsed content (e.g., syntax highlighting)
4. **onRender** - Before writing, for final template rendering
5. **onFinish** - After build completes (e.g., sitemap generation)

## Directory Structure (Generated Site)

```
dist/
├── index.html
├── about/
│   └── index.html
├── blog/
│   ├── index.html
│   ├── post-1/
│   │   └── index.html
│   └── post-2/
│       └── index.html
├── assets/
│   ├── css/
│   │   ├── main.css
│   │   └── main.css.map
│   └── js/
│       ├── app.js
│       └── app.js.map
├── sitemap.xml
└── robots.txt
```

## Error Handling

All errors extend from a base `StaticSiteError`:

```typescript
class StaticSiteError extends Error {
  code: string;
  context?: Record<string, unknown>;
}

class ConfigError extends StaticSiteError { /* ... */ }
class PluginError extends StaticSiteError { /* ... */ }
class RenderError extends StaticSiteError { /* ... */ }
```

## Performance Considerations

1. **Incremental builds** - Only rebuild changed files
2. **Parallel processing** - Process files concurrently
3. **Lazy loading** - Load plugins and parsers on demand
4. **Caching** - Cache parsed content between builds
5. **Asset fingerprinting** - Long-term caching for immutable assets

## Dependencies

- **TypeScript** - Language
- **Globby** - File globbing
- **Front-matter** - Frontmatter parsing
- **Markdown-it** - Markdown parsing
- **Handlebars** - Templating (or Liquid, EJS, etc.)
- **Chokidar** - File watching
- **Sass** - SCSS compilation (optional)