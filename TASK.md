# Task: Markdown-Powered Static Site Generator (TypeScript)

Build a markdown-powered static site generator in TypeScript with the following components and constraints. Implement in order where dependencies exist; parallelize independent modules.

---

## 1. Markdown Parser

- **Input**: Raw markdown string (UTF-8).
- **Output**: Structured AST (e.g. tree of nodes: `heading`, `paragraph`, `list`, `listItem`, `codeBlock`, `link`, `image`, `table`, `tableRow`, `tableCell`, `blockquote`, `emphasis`, `strong`).
- **Required support**:
  - Headings: `#`–`######` (ATX style); set heading level (1–6).
  - Lists: ordered (`1.`) and unordered (`-`, `*`, `+`); nested lists up to 3 levels.
  - Code blocks: fenced with ` ``` ` (optional language tag); preserve content and language.
  - Inline: links `[text](url)`, images `![alt](url)`, emphasis `*`/`_`, strong `**`/`__`.
  - Tables: `| a | b |` with header separator `|---|---|`; support alignment hints (`:---`, `:---:`, `---:`).
  - Blockquotes: `>`.
- **Edge cases**: Malformed tables (missing cells, inconsistent columns) must not crash; emit a best-effort AST or a single “raw” block. Empty documents return a minimal AST (e.g. single empty paragraph). Handle Windows (`\r\n`) and Unix line endings.
- **API**: `parseMarkdown(md: string): Document` (or equivalent). No dependencies on heavy markdown libs (e.g. no full Remark/Unified); a small custom parser or a single lightweight dependency is acceptable.

---

## 2. Template Engine

- **Features**:
  - **Layouts**: One base layout (e.g. `layout.html`) wrapping page content. Layout receives variables (e.g. `title`, `content`, `baseUrl`).
  - **Partials**: Reusable fragments (e.g. `header.html`, `footer.html`) injectable by name. Support partials that include other partials (max depth 5; detect circular includes and fail with a clear error).
  - **Variable interpolation**: `{{ variable }}` and optional safe HTML `{{{ variable }}}`. Missing variables render as empty string (or configurable placeholder).
- **Syntax**: Delimiters `{{` and `}}` (configurable in options). No full JS in templates; only variable substitution and partial inclusion.
- **API**: `render(template: string, context: Record<string, unknown>, options?: { partials?: Record<string, string>, layoutsDir?: string }): string`.
- **Edge cases**: Circular partials → throw with message like `Circular partial: header -> nav -> header`. Very long partial chains → respect max depth.

---

## 3. File System Scanner

- **Role**: Discover all `.md` files recursively from a given root (default: current directory or `content/`).
- **Configurable**: Root directory, exclude patterns (e.g. `node_modules`, `_drafts`), and optional include pattern (default: `**/*.md`).
- **Output**: List of paths relative to root, sorted for stable build order (e.g. alphabetical by path; optionally sort by frontmatter `date` if present).
- **API**: `discoverMarkdownFiles(root: string, options?: { exclude?: string[], include?: string }): string[]`.
- **Edge cases**: Symlinks → follow once and avoid duplicate paths. Ignore permission errors for single files and continue; report at end or via logger.

---

## 4. Frontmatter & Site Config

- **Frontmatter**: Each markdown file may have optional YAML frontmatter between `---` at the start. Parse and expose: `title`, `date`, `layout`, `slug`, `draft`, and arbitrary custom keys. If no frontmatter, use defaults (e.g. `layout: default`, `slug` from filename).
- **Site config**: Read `site.json` (or `site.yaml`) from project root: `title`, `theme`, `baseUrl`, `description`, and custom keys. Validate required fields (`title`); fail fast with clear error if missing.
- **API**: `parseFrontmatter(md: string): { content: string, frontmatter: Record<string, unknown> }`. Config loader: `loadSiteConfig(root: string): SiteConfig`.

---

## 5. HTML Renderer

- **Role**: Convert parsed markdown AST + layout + frontmatter into final HTML.
- **Flow**: AST → HTML fragment (no `<!DOCTYPE>`/`<html>`); then wrap in layout template with variables: `title`, `content`, `baseUrl`, and any frontmatter keys passed into template context.
- **Code blocks**: Wrap in `<pre><code class="language-{lang}">` and escape HTML inside. Optional: syntax highlighting placeholder (e.g. class only; no runtime highlighter required).
- **Tables**: Emit semantic `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`; support alignment via `style` or class (e.g. `text-align: right`).
- **API**: `renderToHtml(ast: Document, layoutName: string, context: Record<string, unknown>, templateEngine: TemplateEngine): string`.

---

## 6. Asset Pipeline

- **Copy**: All non-markdown assets from a source dir (e.g. `assets/` or `public/`) to output dir, preserving structure. File types: CSS, JS, images (png, jpg, svg, webp, gif), fonts (woff2, woff).
- **Path rewriting**: In HTML and CSS, rewrite relative paths so they work from the output root. E.g. `href="./style.css"` or `url('./style.css')` in CSS → prefix with `baseUrl` if configured.
- **API**: `copyAssets(srcDir: string, outDir: string, options?: { baseUrl?: string })`. Optional: `rewritePathsInHtml(html: string, baseUrl: string): string`.

---

## 7. Build Orchestration

- **Single entry**: `build(rootDir: string, outDir: string, config: SiteConfig): Promise<BuildResult>`.
- **Steps**: Load config → discover markdown → for each file: parse frontmatter → parse markdown → render to HTML with layout → write to `outDir` preserving relative path (e.g. `foo/bar.md` → `foo/bar/index.html` or `foo/bar.html`; make choice explicit). Then run asset pipeline.
- **BuildResult**: `{ pages: string[], assets: string[], errors: BuildError[] }`. Do not fail entire build on single file error; collect errors and report.

---

## 8. Dev Server with Live Reload

- **Server**: HTTP server serving `outDir` (after initial build) with correct MIME types. Default port configurable (e.g. 3000).
- **Live reload**: Watch content, layouts, partials, and assets. On change: rebuild affected parts (full rebuild acceptable for v1), then notify browser via a small injected script (e.g. WebSocket or SSE) to reload.
- **CLI**: `serve` command that runs build once, starts server, and watches.

---

## 9. CLI

- **Commands**:
  - `build`: Build site from current dir (or `--root`) to `--out` (default `dist/`). Exit code 1 on build errors.
  - `serve`: Same as build then start dev server with live reload; `--port`, `--open`.
  - `init`: Scaffold a new project: `content/`, `layouts/`, `assets/`, `site.json` with defaults, and one sample markdown page.
- **Flags**: `--config` to override config file path. Use a standard CLI lib (e.g. `commander` or `yargs`); help text for all commands and flags.

---

## 10. Testing & Quality

- **Unit tests**: Parser (sample markdown → AST), template engine (interpolation, partials, circular detection), frontmatter parsing, path rewriting.
- **Integration test**: Run `init`, then `build`, then assert output directory contains expected HTML and assets.
- **No external network** in tests; no dependency on real file system beyond temp dirs (use `fs.promises` + `os.tmpdir()` or similar).

---

## 11. Harder / Bonus (if time)

- **Incremental build**: Only rebuild pages whose source file or layout/partial changed (based on mtime or content hash).
- **Slug and URLs**: Support `slug` in frontmatter and configurable URL style (e.g. `/:slug/` vs `/:slug.html`). Sitemap or RSS not required.
- **Strict mode**: Optional `strict: true` in config: fail build on any markdown parse warning or invalid frontmatter.

---

## Tech Constraints

- **Language**: TypeScript only; emit to `dist/` or similar; runnable via `npx ts-node` or compiled `node dist/cli.js`.
- **Node**: Target Node 18+.
- **Dependencies**: Minimize; prefer small, focused packages. No React/Vue; output is static HTML.
- **Structure**: Modular packages or folders (e.g. `src/parser`, `src/template`, `src/cli`, `src/server`) with clear public APIs.

Use the config in `.attocode/swarm.yaml` and run the swarm with permission `auto-safe` and `--trace` for dashboard visibility.
