import * as pc from 'playcanvas';
export { pc };
export type V2 = { x: number; z: number };
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist = (a: V2, b: V2) => Math.hypot(a.x - b.x, a.z - b.z);
export const angDiff = (a: number, b: number) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export const dampAng = (a: number, b: number, k: number, dt: number) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const yawTo = (a: V2, b: V2) => Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI;
let seed = 7; export const srnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; export const reseed = (s: number) => { seed = s; };
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export type Quality = 'low' | 'high';
export const Q = { q: 'high' as Quality, touch: matchMedia('(pointer:coarse)').matches, /** how far the picture has been cut back to keep it smooth: 0 is everything */ cut: 0 };
export const base = import.meta.env.BASE_URL;
export let app: pc.AppBase; export let device: pc.GraphicsDevice; export let gpu = '';
/** Safari, and with it every browser on an iPhone. It offers WebGPU, but on some of them that fails in the middle of a picture ("GPUCommandEncoder.finish: Unable to finish"). Its WebGL has done the same work for years. */
export const apple = /Apple/.test(navigator.vendor || '');
/** the older way of drawing from now on, on this device. In the address as well, for browsers that remember nothing. False when that is how it draws already */
export function plainer() { if (!device?.isWebGPU) return false; try { localStorage.setItem('az-gl', '1'); } catch { /* the address will do */ } const u = new URL(location.href); u.searchParams.set('gl', '1'); location.replace(u); return true; }
/** is it the graphics that failed? */ export const drawing = (e: any) => /GPU|Encoder|CommandBuffer|shader|device/i.test(String(e?.message ?? e));
export async function boot(canvas: HTMLCanvasElement) {
  const p = new URLSearchParams(location.search);
  let plain = apple; try { plain ||= !!localStorage.getItem('az-gl'); } catch { /* nothing kept */ }
  const types = p.get('gl') || plain && !p.has('webgpu') ? ['webgl2'] : ['webgpu', 'webgl2'];
  device = await pc.createGraphicsDevice(canvas, { deviceTypes: types, antialias: false, powerPreference: 'high-performance' } as any);
  gpu = device.isWebGPU ? 'WebGPU' : 'WebGL2';
  // When memory runs out, WebGPU leaves whatever failed invisible. Tell the player rather than show half a scene.
  (device as any).wgpu?.addEventListener('uncapturederror', (e: any) => { const k = e.error?.constructor?.name; if (k !== 'GPUOutOfMemoryError' && !/OUTOFMEMORY|out of memory/i.test(e.error?.message || '') || document.querySelector('#lowmem')) return; const b = document.createElement('button'); b.id = 'lowmem'; b.textContent = 'This device ran out of memory, so parts of the scene are missing. Close other tabs or apps, then tap here to reload.'; b.onclick = () => location.reload(); document.body.append(b); });
  // One picture may fail. When they keep failing, offer the other way rather than stand there with a frozen one.
  let bad = 0; if (device.isWebGPU) addEventListener('error', e => { if (!/GPU|Encoder|CommandBuffer/.test(e.message) || ++bad !== 3 || document.querySelector('#lowmem')) return; const b = document.createElement('button'); b.id = 'lowmem'; b.textContent = 'Your device stumbles over the graphics. Tap here to draw them another way.'; b.onclick = () => { plainer(); }; document.body.append(b); });
  // A phone may take the graphics away while the game is in the background. What comes back afterwards has holes in it, so start clean from the last save.
  device.on('devicelost', () => { if (document.querySelector('#lowmem')) return; const b = document.createElement('button'); b.id = 'lowmem'; b.textContent = 'Your device took the graphics away for a moment. Tap here to pick up from your last save.'; b.onclick = () => location.reload(); document.body.append(b); });
  const o = new pc.AppOptions(); o.graphicsDevice = device; o.batchManager = pc.BatchManager as any;
  o.componentSystems = [pc.RenderComponentSystem, pc.CameraComponentSystem, pc.LightComponentSystem, pc.AnimComponentSystem, pc.ParticleSystemComponentSystem] as any;
  o.resourceHandlers = [pc.TextureHandler, pc.ContainerHandler, pc.AnimClipHandler, pc.BinaryHandler] as any;
  app = new pc.AppBase(canvas); app.init(o);
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW); app.setCanvasResolution(pc.RESOLUTION_AUTO);
  pc.basisInitialize({ glueUrl: base + 'basis/basis.wasm.js', wasmUrl: base + 'basis/basis.wasm.wasm', fallbackUrl: base + 'basis/basis.js', lazyInit: false } as any);
  setRes(); window.addEventListener('resize', () => { app.resizeCanvas(); });
  /* for tests on machines without a graphics card: everything runs, but hardly anything is drawn */ if (/[?&]lean\b/.test(location.search)) { app.autoRender = false; /* the slower a picture was, the longer until the next one */ const go = () => { const t = performance.now(); app.once('frameend', () => setTimeout(go, Math.max(1500, (performance.now() - t) * 9))); app.renderNextFrame = true; }; setTimeout(go, 200); }
  return app;
}
export function setRes() { const cap = Q.q === 'high' ? Q.touch ? 1.85 : 2 : 1.25; device.maxPixelRatio = Math.min(window.devicePixelRatio, cap); app?.resizeCanvas(); }
export const load = { done: 0, total: 0, cb: (_: number) => { }, bytes: 0 };
export function asset(type: string, url: string, data?: any): Promise<any> {
  load.total++;
  return new Promise((ok, no) => { const a = new pc.Asset(url, type as any, { url: base + url }, data); a.once('load', () => { load.done++; load.cb(load.done / load.total); ok(a.resource); }); a.once('error', (e: any) => no(new Error(url + ': ' + e))); app.assets.add(a); app.assets.load(a); });
}
const tc = new Map<string, Promise<pc.Texture>>();
export function tex(n: string, srgb = false) { let p = tc.get(n); if (!p) { p = asset('texture', `a/t/${n}.ktx2`, { srgb, mipmaps: true }).then((t: pc.Texture) => { t.addressU = t.addressV = pc.ADDRESS_REPEAT; t.anisotropy = 8; return t; }); tc.set(n, p); } return p; }
const mc = new Map<string, Promise<pc.StandardMaterial>>();
export async function pbr(name: string, c: string, n: string, o: string, f?: (m: pc.StandardMaterial) => void): Promise<pc.StandardMaterial> {
  let p = mc.get(name); if (p) return p;
  p = (async () => { const [d, nm, or] = await Promise.all([tex(c, true), tex(n), tex(o)]); const m = new pc.StandardMaterial(); m.name = name; m.diffuseMap = d; m.normalMap = nm; m.useMetalness = true; m.metalness = 1; m.metalnessMap = or; m.metalnessMapChannel = 'b'; m.gloss = 1; m.glossInvert = true; m.glossMap = or; m.glossMapChannel = 'g'; m.aoMap = or; m.aoMapChannel = 'r'; f?.(m); m.update(); allMats.push(m); return m; })();
  mc.set(name, p); return p;
}
export const allMats: pc.StandardMaterial[] = [];
export const surf = (n: string, f?: any) => pbr('s_' + n, `s_${n}_c`, `s_${n}_n`, `s_${n}_o`, f);
export const model = (n: string) => asset('container', `a/m/${n}.glb`);
