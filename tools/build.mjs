// Bundles src/main.js with Three.js and the fonts into one offline HTML file.
// Usage: node tools/build.mjs [--debug] [out.html]
//   default output: release/Deadshire.html (minified, the shipped game)
//   --debug: unminified, exposes globalThis.__DS.ev(expr) so headless tests can
//            read and drive game state. Never ship a debug build.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const debug = args.includes('--debug');
const out = resolve(args.find((a) => !a.startsWith('--')) || join(root, 'release/Deadshire.html'));
const src = join(root, 'src');
let entry = join(src, 'main.js');
if (debug) {
  entry = join(src, '.debug-entry.js');
  writeFileSync(entry, readFileSync(join(src, 'main.js'), 'utf8') + '\nglobalThis.__DS = { ev: (s) => eval(s) };\n');
}
let result;
try {
  result = await build({
    entryPoints: [entry],
    minify: !debug,
    bundle: true,
    write: false,
    logLevel: 'error',
    // Recorded sound effects are inlined as Uint8Arrays (src/sfx-data.js).
    loader: { '.opus': 'binary' },
  });
} finally {
  if (debug) rmSync(entry);
}
let html = readFileSync(join(src, 'template.html'), 'utf8'),
  credits = '';
for (const [tag, name, w] of [
  ['BEBAS', 'bebas-neue', 400],
  ['PLEX', 'ibm-plex-mono', 500],
]) {
  const d = join(root, 'node_modules/@fontsource', name);
  html = html.replace(tag, readFileSync(join(d, 'files', name + '-latin-' + w + '-normal.woff2')).toString('base64'));
  credits += name + '\n' + readFileSync(join(d, 'LICENSE'), 'utf8') + '\n';
}
credits += 'Three.js\n' + readFileSync(join(root, 'node_modules/three/LICENSE'), 'utf8');
const code = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html.replace('CREDITS', () => credits).replace('GAMECODE', () => code));
console.log((debug ? 'debug ' : '') + 'build -> ' + out);
