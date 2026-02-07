#!/usr/bin/env node

import { Command } from 'commander';
import { buildCommand } from './commands/build';
import { serveCommand } from './commands/serve';
import { initCommand } from './commands/init';

const program = new Command();

program
  .name('sitegen')
  .description('Markdown-powered static site generator')
  .version('1.0.0');

program.addCommand(buildCommand);
program.addCommand(serveCommand);
program.addCommand(initCommand);

program.parse();