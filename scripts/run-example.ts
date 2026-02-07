/**
 * Run the static site generator on the example site.
 * Uses the pipeline's build() directly (content/ + layouts/ + assets/ under example/).
 *
 * Run: npm run example:ts   (or: npx tsx scripts/run-example.ts)
 */
import { build } from '../src/pipeline/pipeline';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const rootDir = join(__dirname, '..', 'example');
const outDir = join(rootDir, 'dist');

const config = {
  title: 'Example Site',
  baseUrl: '/',
};

async function main() {
  console.log('Building example site...');
  console.log('  root:  ', rootDir);
  console.log('  output:', outDir);

  const result = await build(rootDir, outDir, config);

  if (result.errors.length > 0) {
    console.error('Errors:');
    result.errors.forEach((e) => console.error('  -', e.file ?? '', e.message));
    process.exitCode = 1;
  } else {
    console.log('Pages:', result.pages.length);
    result.pages.forEach((p) => console.log('  ', p));
    console.log('Assets:', result.assets.length);
    console.log('Done. Open example/dist/index/index.html and example/dist/blog/first-post/index.html in a browser.');
  }
}

main();
