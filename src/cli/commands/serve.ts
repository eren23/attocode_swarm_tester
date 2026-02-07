import { Command } from 'commander';
import { startDevServer } from '../../server';

export function serveCommand(program: Command) {
  program
    .command('serve')
    .description('Start the development server with live reload')
    .option('--root <dir>', 'root directory', '.')
    .option('--out <dir>', 'output directory', 'dist')
    .option('--port <port>', 'port to listen on', '3000')
    .action(async (options) => {
      const port = parseInt(options.port, 10);
      await startDevServer(options.root, options.out, port);
    });
}