import { Command } from 'commander';
import * as fs from 'fs/promises';
import * as path from 'path';

export const initCommand = new Command('init')
  .description('Initialize new site project')
  .option('-d, --dir <directory>', 'target directory (default: current)', '.')
  .option('--title <title>', 'site title', 'My Static Site')
  .option('--description <desc>', 'site description', 'A static site')
  .option('--url <url>', 'site URL')
  .action(async (options) => {
    const targetDir = path.resolve(options.dir);
    
    try {
      // Create directories
      await fs.mkdir(path.join(targetDir, 'content'), { recursive: true });
      await fs.mkdir(path.join(targetDir, '_layouts'), { recursive: true });
      await fs.mkdir(path.join(targetDir, '_includes'), { recursive: true });
      await fs.mkdir(path.join(targetDir, 'assets'), { recursive: true });
      
      // Create site.json
      const siteConfig = {
        title: options.title,
        description: options.description,
        url: options.url || undefined,
        source: 'content',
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
      
      await fs.writeFile(
        path.join(targetDir, 'site.config.json'),
        JSON.stringify(siteConfig, null, 2)
      );
      
      // Create default layout
      const defaultLayout = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{ title }} | {{ site.title }}</title>
  <meta name="description" content="{{ description || site.description }}">
  <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
  <header>
    <h1>{{ site.title }}</h1>
    <nav>
      <a href="/">Home</a>
    </nav>
  </header>
  <main>
    {{{ content }}}
  </main>
  <footer>
    <p>&copy; 2024 {{ site.title }}</p>
  </footer>
</body>
</html>`;
      
      await fs.writeFile(
        path.join(targetDir, '_layouts', 'default.html'),
        defaultLayout
      );
      
      // Create sample page
      const samplePage = `---
title: Welcome to Your Site
date: ${new Date().toISOString().split('T')[0]}
layout: default
---

# Welcome

This is your first page! Edit this file in \`content/index.md\` to get started.

## Features

- Markdown-powered content
- Template layouts
- Static asset handling
- Fast builds

## Next Steps

1. Add more pages to \`content/\`
2. Customize layouts in \`_layouts/\`
3. Add styles to \`assets/style.css\`
4. Run \`npm run build\` to generate your site`;
      
      await fs.writeFile(
        path.join(targetDir, 'content', 'index.md'),
        samplePage
      );
      
      // Create sample CSS
      const sampleCss = `body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.6;
  color: #333;
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem;
}

header {
  border-bottom: 1px solid #eee;
  padding-bottom: 1rem;
  margin-bottom: 2rem;
}

nav a {
  margin-right: 1rem;
  color: #007acc;
  text-decoration: none;
}

nav a:hover {
  text-decoration: underline;
}

main {
  margin-bottom: 2rem;
}

footer {
  border-top: 1px solid #eee;
  padding-top: 1rem;
  margin-top: 2rem;
  color: #666;
  font-size: 0.9rem;
}

code {
  background: #f4f4f4;
  padding: 0.2rem 0.4rem;
  border-radius: 3px;
  font-family: 'Monaco', 'Menlo', monospace;
}

pre code {
  background: none;
  padding: 0;
}`;
      
      await fs.writeFile(
        path.join(targetDir, 'assets', 'style.css'),
        sampleCss
      );
      
      console.log(`Site initialized in ${targetDir}`);
      console.log('');
      console.log('Project structure:');
      console.log('├── content/          # Markdown pages');
      console.log('├── _layouts/         # Template layouts');
      console.log('├── _includes/        # Reusable partials');
      console.log('├── assets/           # Static assets (CSS, JS, images)');
      console.log('└── site.config.json  # Site configuration');
      console.log('');
      console.log('Next steps:');
      console.log('1. cd into the directory');
      console.log('2. Run "npm run build" to build your site');
      console.log('3. Serve the dist/ directory to preview');
    } catch (error) {
      console.error('Failed to initialize site:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });