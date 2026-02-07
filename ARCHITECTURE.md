# Static Site Generator Architecture

## Overview

This document describes the architecture and module structure of the markdown-powered static site generator. The system is designed with a modular, functional approach where each module has a clear responsibility and minimal dependencies.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLI Entry Point                                 │
│                         (build, serve, init commands)                        │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Build Orchestrator                              │
│                        (src/build/index.ts - main entry)                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
           ┌──────────────────────────┼──────────────────────────┐
           ▼                          ▼                          ▼
┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐
│   Site Config       │   │   File System       │   │      Assets         │
│   Loader            │   │   Scanner           │   │      Pipeline       │
│ (src/config/)       │   │ (src/file-system/)  │   │   (src/assets/)     │
└─────────────────────┘   └─────────────────────┘   └─────────────────────┘
           │                          │                          │
           │                          ▼                          ▼
           │              ┌─────────────────────┐   ┌─────────────────────┐
           │              │   Frontmatter       │   │   Copy Assets       │
           │              │   Parser            │   │   Path Rewriting    │
           │              │ (src/frontmatter/)  │   │                     │
           │              └─────────────────────┘   └─────────────────────┘
           │                          │
           │                          ▼
           │              ┌─────────────────────┐
           │              │   Markdown Parser   │
           │              │   (src/parser/)     │
           │              └─────────────────────┘
           │                          │
           │                          ▼
           │              ┌─────────────────────┐
           │              │   HTML Renderer     │
           │              │ (src/html-renderer/)│
           │              └─────────────────────┘
           │                          │
           │                          ▼
           │              ┌─────────────────────┐
           │              │   Template Engine   │
           │              │   (src/template/)   │
           │              └─────────────────────┘
           │                          │
           └──────────────────────────┘
                                      │
                                      ▼
                           ┌─────────────────────┐
                           │   Output Writer     │
                           │   (writes to dist/) │
                           └─────────────────────┘
```

## Module Structure

```
src/
├── assets/              # Asset pipeline (copying, path rewriting)
├── build/               # Build orchestration
├── cli/                 # CLI commands and argument parsing
├── file-system/         # File discovery and scanning
├── frontmatter/         # YAML frontmatter parsing
├── html-renderer/       # AST to HTML conversion
├── parser/              # Markdown parsing to AST
├── server/              # Dev server with live reload
├── template/            # Template engine with layouts/partials
├── types/               # TypeScript type definitions
├── utils/               # Shared utilities
└── index.ts             # Main exports
```

## Data Flow

### Build Process

1. **Config Loading** → Load `site.json`/`site.yaml` from project root
2. **File Discovery** → Find all markdown files recursively
3. **For each file:**
   - Parse frontmatter (extract metadata)
   - Parse markdown to AST
   - Render AST to HTML fragment
   - Apply template with layout + frontmatter context
4. **Asset Pipeline** → Copy and rewrite asset paths
5. **Output** → Write all files to destination directory

### Data Types

```
Document:
├── path: string              # Original file path
├── url: string               # Generated URL
├── frontmatter: Frontmatter # Metadata from ---
├── content: string           # Raw markdown
├── ast: AstNode             # Parsed AST tree
└── rendered: string         # Final HTML
```

## Module Details

### 1. Parser (`src/parser/`)

**Purpose:** Convert markdown strings to AST

**Exports:**
```typescript
parseMarkdown(md: string): Document

interface Document {
  ast: AstNode[];
  frontmatter: Frontmatter;
}
```

**AST Node Types:**
- `heading` (level 1-6)
- `paragraph`
- `list` / `listItem`
- `codeBlock` (content, language)
- `link` (text, url)
- `image` (alt, url)
- `table` / `tableRow` / `tableCell`
- `blockquote`
- `emphasis` / `strong`

**Key Functions:**
- `parseMarkdown(content: string): AstNode[]`
- `parseHeading(line: string): AstNode | null`
- `parseList(lines: string[]): AstNode`
- `parseCodeBlock(lines: string[]): AstNode`
- `parseTable(lines: string[]): AstNode`

### 2. Template Engine (`src/template/`)

**Purpose:** Template rendering with layouts and partials

**Exports:**
```typescript
render(template: string, context: Record<string, unknown>, options?: RenderOptions): string
```

**Features:**
- Variable interpolation: `{{ variable }}` and `{{{ safeVariable }}}`
- Layouts: Base template wrapping page content
- Partials: Reusable fragments with max depth 5
- Circular include detection with clear error messages

**Key Functions:**
- `compile(template: string): CompiledTemplate`
- `render(template: string, data: DataObject): string`
- `renderPartial(name: string, data: DataObject): string`
- `applyLayout(content: string, layoutName: string, data: DataObject): string`

### 3. File System Scanner (`src/file-system/`)

**Purpose:** Discover and enumerate source files

**Exports:**
```typescript
discoverMarkdownFiles(root: string, options?: ScannerOptions): string[]
```

**Options:**
```typescript
interface ScannerOptions {
  exclude?: string[];     # Patterns to skip
  include?: string;       # Glob pattern (default: '**/*.md')
  followSymlinks?: boolean;
}
```

**Key Functions:**
- `discoverFiles(root: string, pattern: string): string[]`
- `isExcluded(path: string, patterns: string[]): boolean`
- `normalizePath(path: string): string`

### 4. Frontmatter Parser (`src/frontmatter/`)

**Purpose:** Parse YAML frontmatter from markdown files

**Exports:**
```typescript
parseFrontmatter(md: string): { content: string; frontmatter: Record<string, unknown> }
```

**Default Frontmatter:**
```typescript
{
  layout: 'default',
  slug: 'filename-without-extension'
}
```

**Key Functions:**
- `extractFrontmatter(content: string): { content: string; frontmatter: string }`
- `parseYAML(yaml: string): Record<string, unknown>`
- `mergeDefaults(frontmatter: Record<string, unknown>): Record<string, unknown>`

### 5. HTML Renderer (`src/html-renderer/`)

**Purpose:** Convert AST to HTML fragments

**Exports:**
```typescript
renderToHtml(ast: AstNode[], context: RenderContext): string
```

**Features:**
- Semantic HTML5 output
- Code blocks with language class
- Tables with alignment support
- Image and link handling

**Key Functions:**
- `renderNode(node: AstNode): string`
- `renderHeading(node: HeadingNode): string`
- `renderTable(node: TableNode): string`
- `renderCodeBlock(node: CodeBlockNode): string`

### 6. Asset Pipeline (`src/assets/`)

**Purpose:** Process and copy static assets

**Exports:**
```typescript
copyAssets(srcDir: string, outDir: string, options?: AssetOptions): Promise<void>
rewritePathsInHtml(html: string, baseUrl: string): string
```

**Asset Types:**
- CSS, JS, images (png, jpg, svg, webp, gif)
- Fonts (woff2, woff)

**Key Functions:**
- `copyDirectory(src: string, dest: string): Promise<void>`
- `rewriteCssPaths(css: string, baseUrl: string): string`
- `getMimeType(file: string): string`

### 7. Build Orchestrator (`src/build/`)

**Purpose:** Coordinate the entire build process

**Exports:**
```typescript
build(rootDir: string, outDir: string, config: SiteConfig): Promise<BuildResult>

interface BuildResult {
  pages: string[];
  assets: string[];
  errors: BuildError[];
  duration: number;
}
```

**Build Steps:**
1. Load site configuration
2. Discover markdown files
3. Process each file (frontmatter → markdown → HTML → template)
4. Run asset pipeline
5. Write all output files

**Key Functions:**
- `build(rootDir: string, options: BuildOptions): Promise<BuildResult>`
- `processDocument(file: string, config: SiteConfig): Promise<Document>`
- `writeOutput(documents: Document[], outDir: string): Promise<void>`

### 8. CLI (`src/cli/`)

**Purpose:** Command-line interface

**Commands:**
- `build [--root] [--out] [--config]` - Build the site
- `serve [--port] [--open]` - Start dev server with live reload
- `init [--name]` - Scaffold new project

**Key Files:**
- `index.ts` - Commander/yargs setup
- `commands/` - Command implementations

### 9. Dev Server (`src/server/`)

**Purpose:** Development server with live reload

**Exports:**
```typescript
serve(port: number, root: string): Promise<Server>
```

**Features:**
- Static file serving from output directory
- WebSocket/SSE for live reload
- File watching with debouncing
- Rebuild on changes

**Key Functions:**
- `createServer(port: number, root: string): http.Server`
- `setupWatcher(root: string, onChange: () => void): void`
- `notifyReload(): void`

### 10. Types (`src/types/`)

**Purpose:** Shared TypeScript type definitions

**Key Types:**
- `SiteConfig` - Site configuration
- `Document` - Document model
- `Frontmatter` - Frontmatter metadata
- `AstNode` - AST node base type
- `BuildResult` - Build output
- `BuildError` - Error information
- `Logger` - Logging interface

## Configuration

### Site Configuration (`site.json`)

```json
{
  "title": "My Site",
  "description": "A static site",
  "url": "https://example.com",
  "source": "content",
  "destination": "dist",
  "includes": "_includes",
  "layouts": "_layouts",
  "assets": "assets",
  "template": {
    "engine": "handlebars",
    "permalinks": {
      "pattern": ":year/:month/:day/:title",
      "trailingSlash": true
    }
  }
}
```

## Error Handling

### Build Errors

```typescript
interface BuildError {
  code: string;
  message: string;
  file?: string;
  line?: number;
}
```

**Error Codes:**
- `E_PARSE` - Markdown parsing error
- `E_FRONTmatter` - Frontmatter parsing error
- `E_TEMPLATE` - Template rendering error
- `E_FILE_READ` - File read error
- `E_FILE_WRITE` - File write error
- `E_CIRCULAR_PARTIAL` - Circular partial inclusion
- `E_CONFIG_INVALID` - Invalid configuration

## Plugin System

Plugins can hook into the build process:

```typescript
interface Plugin {
  name: string;
  version: string;
  onLoad?(context: PluginContext): void;
  onParse?(document: Document): Document;
  onTransform?(document: Document): Document;
  onRender?(document: Document): Document;
  onFinish?(context: PluginContext): void;
}
```

## Performance Considerations

1. **Incremental Builds** - Track mtime/content hash to rebuild only changed files
2. **Parallel Processing** - Process multiple files concurrently
3. **Memory Management** - Dispose compiled templates after use
4. **File Watching** - Debounce rebuilds to avoid excessive builds

## Extensibility

- **Custom Loaders** - Add support for new file types
- **Custom Engines** - Plug in alternative template engines
- **Custom Plugins** - Extend build pipeline with hooks
