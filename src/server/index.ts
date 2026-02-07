import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { WebSocketServer } from 'ws';
import chokidar from 'chokidar';
import { build } from '../pipeline/pipeline';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function getMimeType(ext: string): string {
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function injectReloadScript(html: string, port: number): string {
  const script = `
    <script>
      (function() {
        const ws = new WebSocket('ws://localhost:${port}');
        ws.onmessage = function(event) {
          if (event.data === 'reload') {
            location.reload();
          }
        };
      })();
    </script>
  `;
  return html.replace('</body>', script + '</body>');
}

export async function startDevServer(rootDir: string, outDir: string, port: number = 3000): Promise<void> {
  // Initial build
  await build(rootDir, outDir);

  const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url!);
    const pathname = parsedUrl.pathname!;
    const filePath = path.join(outDir, pathname);

    try {
      const stat = await fs.promises.stat(filePath);
      if (stat.isDirectory()) {
        // Try index.html
        const indexPath = path.join(filePath, 'index.html');
        const indexStat = await fs.promises.stat(indexPath);
        if (indexStat.isFile()) {
          let content = await fs.promises.readFile(indexPath, 'utf8');
          content = injectReloadScript(content, port);
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(content);
          return;
        }
      } else if (stat.isFile()) {
        const ext = path.extname(filePath);
        const mimeType = getMimeType(ext);
        let content = await fs.promises.readFile(filePath);
        if (ext === '.html') {
          content = Buffer.from(injectReloadScript(content.toString('utf8'), port));
        }
        res.writeHead(200, { 'Content-Type': mimeType });
        res.end(content);
        return;
      }
    } catch (err) {
      // File not found
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  const wss = new WebSocketServer({ server });

  const clients: Set<any> = new Set();
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.on('close', () => clients.delete(ws));
  });

  function broadcastReload() {
    clients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send('reload');
      }
    });
  }

  // Watch for changes
  const watcher = chokidar.watch([
    path.join(rootDir, 'content', '**', '*.md'),
    path.join(rootDir, 'layouts', '**', '*.html'),
    path.join(rootDir, 'partials', '**', '*.html'),
    path.join(rootDir, 'assets', '**'),
    path.join(rootDir, 'site.json'),
    path.join(rootDir, 'site.yaml'),
  ], { ignoreInitial: true });

  watcher.on('change', async () => {
    console.log('Change detected, rebuilding...');
    try {
      await build(rootDir, outDir);
      console.log('Rebuild complete, reloading browsers...');
      broadcastReload();
    } catch (error) {
      console.error('Rebuild failed:', error);
    }
  });

  watcher.on('add', async () => {
    console.log('New file added, rebuilding...');
    try {
      await build(rootDir, outDir);
      broadcastReload();
    } catch (error) {
      console.error('Rebuild failed:', error);
    }
  });

  watcher.on('unlink', async () => {
    console.log('File removed, rebuilding...');
    try {
      await build(rootDir, outDir);
      broadcastReload();
    } catch (error) {
      console.error('Rebuild failed:', error);
    }
  });

  server.listen(port, () => {
    console.log(`Dev server running at http://localhost:${port}`);
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    watcher.close();
    server.close();
    process.exit(0);
  });
}