// Stamps the service worker with a hash of the build, so every release gets a fresh cache.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const h = createHash('sha256'); const walk = d => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f !== 'sw.js') { h.update(path.relative('dist', p).replaceAll('\\', '/')); h.update(fs.readFileSync(p)); } } };
walk('dist'); const v = h.digest('hex').slice(0, 10);
fs.writeFileSync('dist/sw.js', fs.readFileSync('tools/sw.js', 'utf8').replace('__V__', v)); console.log('service worker', v);
