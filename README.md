# Static Site Generator

A modern, markdown-powered static site generator built with TypeScript. Features a modular architecture, template engine with layouts/partials, asset pipeline, and a development server with live reload.

## Features

- 📝 **Markdown Processing** - Full markdown parsing with AST-based rendering
- 🎨 **Template Engine** - Layouts, partials, and variable interpolation
- 📦 **Asset Pipeline** - Automatic asset copying and path rewriting
- 🔧 **CLI Tool** - Commands for init, build, and serve
- 🚀 **Dev Server** - Live reload during development
- ⚙️ **Configurable** - JSON/YAML configuration support
- 🧩 **Plugin System** - Extensible architecture with custom loaders and plugins

## Installation

```bash
npm install attocode-swarm-tester
```

## Quick Start

### Initialize a New Site

```bash
npx static-site-generator init my-site
cd my-site
```

### Create Content

Create markdown files in your `content/` directory:

```markdown
---
title: My First Post
layout: default
---

# Hello World

This is my first blog post!
```

### Build Your Site

```bash
npx static-site-generator build
```

Your site will be built in the `dist/` directory.

### Development Server

```bash
npx static-site-generator serve
```

Visit `http://localhost:3000` to see your site with live reload.

## Project Structure

```
my-site/
├── content/           # Markdown content files
│   ├── index.md
│   └── blog/
│       └── first-post.md
├── layouts/           # HTML templates
│   └── default.html
├── assets/            # Static assets (CSS, JS, images)
└── site.config.json   # Site configuration
```

## Configuration

Create a `site.config.json` file in your project root:

```json
{
  "title": "My Site",
  "source": "content",
  "destination": "dist",
  "layouts": "_layouts",
  "includes": "_includes",
  "assets": "assets",
  "build": {
    "clean": true,
    "verbose": false
  },
  "template": {
    "engine": "handlebars",
    "permalinks": {
      "trailingSlash": true
    }
  }
}
```

## Templates

### Layouts

Layouts wrap your content with a common structure:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>{{title}}</title>
</head>
<body>
  <main>
    {{{content}}}
  </main>
</body>
</html>
```

### Partials

Include reusable fragments in your templates:

```html
{{> header}}
{{{content}}}
{{> footer}}
```

### Variables

- `{{variable}}` - Escaped output
- `{{{variable}}}` - Raw output (for HTML content)

## Frontmatter

Add metadata to your markdown files:

```markdown
---
title: Post Title
layout: post
date: 2024-01-01
tags: [tag1, tag2]
---

Content goes here...
```

## CLI Commands

### `init [directory]`

Initialize a new site in the specified directory.

```bash
npx static-site-generator init my-site
```

### `build [options]`

Build the static site.

```bash
npx static-site-generator build
npx static-site-generator build --config custom.config.json
npx static-site-generator build --verbose
```

### `serve [options]`

Start the development server.

```bash
npx static-site-generator serve
npx static-site-generator serve --port 8080
npx static-site-generator serve --watch
```

## Programmatic Usage

You can also use the generator as a library:

```typescript
import { Builder } from 'static-site-generator';

const builder = new Builder({
  config: {
    title: 'My Site',
    source: 'content',
    destination: 'dist'
  }
});

// Register custom plugin
builder.usePlugin({
  name: 'my-plugin',
  beforeBuild: async (context) => {
    console.log('Building...');
  }
});

// Build the site
await builder.build();
```

## Architecture

The generator is built with a modular architecture:

- **Parser** (`src/parser/`) - Markdown to AST conversion
- **HTML Renderer** (`src/html-renderer/`) - AST to HTML conversion
- **Template Engine** (`src/template/`) - Layouts and partials
- **File System** (`src/file-system/`) - File discovery and scanning
- **Frontmatter** (`src/frontmatter/`) - YAML metadata parsing
- **Assets** (`src/assets/`) - Asset pipeline
- **Pipeline** (`src/pipeline/`) - Build orchestration

See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed documentation.

## Example

Check out the `example/` directory for a complete working example:

```bash
npm run example:ts
```

## License

MIT

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.

---

**Fun Fact:** This entire project was generated 99% by [attocodeswarms](https://github.com/attocodeswarms), with only the last few miles of debugging done in Cursor because... well, I was a bit lazy :D
