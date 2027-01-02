// Stamps the service worker with a hash of the build, so every release gets a fresh cache.
/* the preview can be put on the home screen next to the game */ import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
if (process.env.PREVIEW) { const f = 'dist/manifest.webmanifest', m = JSON.parse(fs.readFileSync(f, 'utf8')); m.name = 'Alpha Z Preview'; m.short_name = 'AZ Preview'; fs.writeFileSync(f, JSON.stringify(m)); }
const h = createHash('sha256'); const walk = d => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f !== 'sw.js') { h.update(path.relative('dist', p).replaceAll('\\', '/')); h.update(fs.readFileSync(p)); } } };
walk('dist'); const v = h.digest('hex').slice(0, 10);
fs.writeFileSync('dist/sw.js', fs.readFileSync('tools/sw.js', 'utf8').replace('__V__', v)); console.log('service worker', v);
