// Writes the versions of the page's files into index.html: node tools/stamp.mjs
// The code (every .js and .css beside index.html) has one, the pictures (images/) another, each worked out from what is in the files, so
// each changes when, and only when, one of them does. Every address on the page carries it (?v=…: window.CODE and window.pic in hero-sky.js),
// so a browser can never put files kept from before a push together with new ones. Run it before every commit (tools/sync-preview.sh does).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/%20/g, ' '), page = join(root, 'index.html');
const all = (dir) => readdirSync(dir).filter((n) => !n.startsWith('.')).sort().flatMap((n) => { const f = join(dir, n); return statSync(f).isDirectory() ? all(f) : [f]; });
const version = (files) => { const h = createHash('sha256'); for (const f of files) h.update(f.slice(root.length)).update(readFileSync(f)); return h.digest('hex').slice(0, 8); };
const code = version(readdirSync(root).filter((n) => /\.(js|css)$/.test(n)).sort().map((n) => join(root, n))), pictures = version(all(join(root, 'images')));

const was = readFileSync(page, 'utf8');
const now = was.replace(/data-pictures="[^"]*"/, `data-pictures="${pictures}"`).replace(/((?:src|href)="[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${code}"`).replace(/(src="images\/[^"?]+)(?:\?v=\w+)?"/g, `$1?v=${pictures}"`);
if (now !== was) writeFileSync(page, now);
console.log(`${now === was ? 'unchanged' : 'stamped'}: code ${code}, pictures ${pictures}`);
