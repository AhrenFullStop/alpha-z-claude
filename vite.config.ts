import { defineConfig } from 'vite';
import fs from 'node:fs'; import purr from '@purrnet/vite';
// dev only: lets the in-game baker write light probes back into the project
const saver = { name: 'saver', configureServer(s: any) { s.middlewares.use('/__save', (q: any, r: any) => {
  const n = new URL(q.url, 'http://x').searchParams.get('n') || ''; if (!/^[\w-]+\.(bin|png|jpg|json)$/.test(n)) { r.statusCode = 400; return r.end(); }
  const c: any[] = []; q.on('data', (d: any) => c.push(d)); q.on('end', () => { const R = s.config.root; fs.mkdirSync(R + '/public/a/bake', { recursive: true }); fs.writeFileSync((n.endsWith('.bin') ? R + '/public/a/bake/' : R + '/../alpha-z-work/') + n, Buffer.concat(c)); r.end('ok'); }); }); } };
export default defineConfig({ base: './', plugins: [saver, purr({ tickRate: 30, maxPlayers: 4, title: 'Alpha Z', out: 'src/mp/game' })], build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { input: ['index.html', 'mp.html'] } }, server: { port: 5199, strictPort: true, host: '127.0.0.1' } });
