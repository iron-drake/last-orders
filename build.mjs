// Bundles the game into dist/. The scripts lie in a folder with a new name for each build, so that the phone may keep them.
// "node build.mjs" makes the version for the website: it sends nothing anywhere. "node build.mjs --test" makes the test version: it sends every turn to its server and says so on the first page.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
const test = process.argv.includes('--test'), site = test ? 'https://irondrake.dev' : '', version = Date.now().toString(36), read = (f) => existsSync(f) ? readFileSync(f, 'utf8') : '';
await build({ bundle: true, format: 'esm', target: 'es2022', legalComments: 'none', logLevel: 'info', minifyWhitespace: true, minifySyntax: true, loader: { '.txt': 'text' }, define: { TEST: String(test) }, entryPoints: { main: 'src/main.ts', worker: 'src/worker.ts' }, outdir: `dist/${version}` });
const drawing = (name) => (read(`places/${name}.svg`).replace(/<\?xml[^>]*\?>|<!--[\s\S]*?-->/g, '').trim() || `<svg viewBox="0 0 390 520" xmlns="http://www.w3.org/2000/svg"><rect width="390" height="520" fill="#1c3352"/><g class="who"><g class="waits"><circle cx="300" cy="300" r="60" fill="#8aa"/></g><g class="likes"><circle cx="300" cy="300" r="60" fill="#8c8"/></g><g class="fears"><circle cx="300" cy="300" r="60" fill="#c88"/></g></g></svg>`).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
writeFileSync('dist/index.html', read('src/index.html').replace('/*STYLE*/', () => [read('src/style.css'), read('places/inn.css'), read('places/motion.css'), read('places/cat.css')].join('\n')).replace(/<!--DRAWING (\w+)-->/g, (_, n) => drawing(n)).replace(test ? /<!--\/?TEST-->/g : /<!--TEST-->[\s\S]*?<!--\/TEST-->/g, '').replaceAll('href="SITE', `href="${site}`).replace('src="main.js"', `src="${version}/main.js"`));
// who has written the parts that are not ours
writeFileSync('dist/licenses.txt', `${read('licenses.txt')}${read('node_modules/bitgpu/LICENSE').trim()}\n\n\n${read('node_modules/bitgpu/THIRD_PARTY_LICENSES.md').trim()}\n`);
// a phone that has an older page open may still ask for its scripts
for (const old of readdirSync('dist', { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort().slice(0, -4)) rmSync(`dist/${old}`, { recursive: true });
