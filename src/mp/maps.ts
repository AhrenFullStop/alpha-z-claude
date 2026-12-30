import { Physics3D, Simulated, Vec3, defineEntity, type i32 } from '@purrnet/cheetah';
// The places, as the match knows them: boxes, ladders and one pipe to slide down. Everything else about a map is worked out from these, also where a bot can walk.
/** 0 wall, 1 container, 2 side of an open one, 3 its roof, 4 barrier, 5 crate, 6 the ground, 7 deck, 8 step, 9 rail, 10 post, 11 pipe, 12 tank, 13 engine house, 14 sheet wall */
export class Block extends Simulated { kind: i32 = 0; lo = Vec3.zero; hi = Vec3.zero; long = false; /** stops people, not bullets */ thin = false; }
export const Wall = defineEntity({ block: Block, body: new Physics3D.Body({ type: 'static' }), box: new Physics3D.BoxCollider({ size: new Vec3(1, 1, 1) }) });
/** a ladder: where its foot is, how high it goes, and which way you face on it */ export class Rung extends Simulated { at = Vec3.zero; top = 0; dx = 0; dz = 0; }
/** something to slide down */ export class Slide extends Simulated { from = Vec3.zero; to = Vec3.zero; }
export class Yard extends Simulated {
  /** which map, and how often one has been put up, so that a page knows when to draw again */ static map: i32 = -1; static built: i32 = 0; static tick: i32 = 0; static since: i32 = 0; /** half its width and depth, round -1.5, -4.5 */ static hx: i32 = 14; static hz: i32 = 14;
  static put(kind: i32, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const X = -1.5; const Z = -4.5; Wall.spawn({ block: { kind, lo: new Vec3(X + x0, y0, Z + z0), hi: new Vec3(X + x1, y1, Z + z1), long: x1 - x0 > z1 - z0, thin: kind === 9 }, body: { position: new Vec3(X + (x0 + x1) * 0.5, (y0 + y1) * 0.5, Z + (z0 + z1) * 0.5) }, box: { size: new Vec3(x1 - x0, y1 - y0, z1 - z0) } });
  }
  /** one container, by its middle */
  static box(x: number, z: number, long: boolean, open: boolean): void {
    const a = long ? 3.05 : 1.22; const b = long ? 1.22 : 3.05;
    if (!open) { Yard.put(1, x - a, 0, z - b, x + a, 2.6, z + b); return; }
    if (long) { Yard.put(2, x - a, 0, z - b, x + a, 2.6, z - b + 0.1); Yard.put(2, x - a, 0, z + b - 0.1, x + a, 2.6, z + b); }
    else { Yard.put(2, x - a, 0, z - b, x - a + 0.1, 2.6, z + b); Yard.put(2, x + a - 0.1, 0, z - b, x + a, 2.6, z + b); }
    Yard.put(3, x - a, 2.5, z - b, x + a, 2.6, z + b);
  }
  /** four walls round everything */
  static ring(kind: i32, x: number, z: number, h: number): void { Yard.put(6, -x - 14, -1, -z - 14, x + 14, 0, z + 14); Yard.put(kind, -x - 0.4, 0, -z - 0.4, x + 0.4, h, -z); Yard.put(kind, -x - 0.4, 0, z, x + 0.4, h, z + 0.4); Yard.put(kind, -x - 0.4, 0, -z, -x, h, z); Yard.put(kind, x, 0, -z, x + 0.4, h, z); }
  static ladder(x: number, y: number, z: number, top: number, dx: number, dz: number): void { Rung.spawn({ at: new Vec3(-1.5 + x, y, -4.5 + z), top, dx, dz }); }
  static raise(map: i32): void {
    if (Yard.map === map) return;
    for (const w of Block.findAll()) w.destroy(); for (const r of Rung.findAll()) r.destroy(); for (const s of Slide.findAll()) s.destroy();
    Yard.map = map; Yard.built += 1; Yard.since = Yard.tick; if (map === 1) Yard.derrick(); else Yard.lockup();
  }
  /** Lock-up Nine: a square with four smaller squares inside it */
  static lockup(): void {
    Yard.hx = 14; Yard.hz = 14; Yard.ring(0, 14, 14, 4);
    Yard.box(-5.5, -7.25, true, false); Yard.box(-5.5, -3.75, true, true); Yard.box(3.75, -5.5, false, false); Yard.box(7.25, -5.5, false, false);
    Yard.box(-7.25, 5.5, false, false); Yard.box(-3.75, 5.5, false, false); Yard.box(5.5, 3.75, true, true); Yard.box(5.5, 7.25, true, false);
    for (let s: i32 = -1; s < 2; s += 2) {
      Yard.put(4, -0.35, 0, s * 11 - 1.6, 0.35, 0.95, s * 11 + 1.6); Yard.put(4, s * 11 - 1.6, 0, -0.35, s * 11 + 1.6, 0.95, 0.35);
      Yard.put(5, s * 12.6 - 0.5, 0, -s * 12.6 - 0.5, s * 12.6 + 0.5, 0.95, -s * 12.6 + 0.5);
    }
    Yard.put(5, -0.8, 0, -0.8, 0.8, 0.95, 0.8);
  }
  /** The Derrick: a square of sand, and in the middle of it a tower everybody wants to be on */
  static derrick(): void {
    Yard.hx = 18; Yard.hz = 18; Yard.ring(14, 18, 18, 3.6);
    /* the tower: an engine house, and three decks one above the other */
    Yard.put(13, -2, 0, -2, 2, 2.8, 2); Yard.put(7, -5, 2.8, -5, 5, 3, 5); Yard.put(13, -1.4, 3, -1.4, 1.4, 5.8, 1.4); Yard.put(7, -3, 5.8, -3, 3, 6, 3); Yard.put(7, -2, 8.8, -2, 2, 9, 2);
    for (let a: i32 = -1; a < 2; a += 2) for (let b: i32 = -1; b < 2; b += 2) {
      Yard.put(10, a * 4.8 - 0.17, 0, b * 4.8 - 0.17, a * 4.8 + 0.17, 2.8, b * 4.8 + 0.17); Yard.put(10, a * 2.84 - 0.14, 3, b * 2.84 - 0.14, a * 2.84 + 0.14, 5.8, b * 2.84 + 0.14); Yard.put(10, a * 1.87 - 0.12, 6, b * 1.87 - 0.12, a * 1.87 + 0.12, 8.8, b * 1.87 + 0.12);
    }
    /* stairs along the south side, and a landing */
    for (let i: i32 = 0; i < 10; i++) Yard.put(8, -4.6 + i * 0.32, 0, -7.4, -4.28 + i * 0.32, 0.273 * (i + 1), -5.6);
    Yard.put(7, -1.4, 2.8, -7.4, 0.6, 3, -5); Yard.put(10, 0.3, 0, -7.3, 0.55, 2.8, -7.05);
    /* rails, with a way through wherever somebody goes up or comes down */
    Yard.put(9, -5, 3, -5, -1.45, 3.95, -4.92); Yard.put(9, 0.6, 3, -5, 5, 3.95, -4.92); Yard.put(9, -1.4, 3, -7.4, 0.6, 3.95, -7.32); Yard.put(9, 0.52, 3, -7.4, 0.6, 3.95, -5);
    Yard.put(9, -5, 3, -5, -4.92, 3.95, 1); Yard.put(9, 4.92, 3, -1, 5, 3.95, 5); Yard.put(9, -5, 3, 4.92, 2.4, 3.95, 5); Yard.put(9, 4.6, 3, 4.92, 5, 3.95, 5);
    Yard.put(9, -3, 6, -3, 3, 6.95, -2.92); Yard.put(9, -3, 6, 2.92, 0, 6.95, 3); Yard.put(9, 2.92, 6, -3, 3, 6.95, -0.6); Yard.put(9, -3, 6, 0.6, -2.92, 6.95, 3);
    Yard.put(9, -2, 9, -2, -1.92, 9.95, 2); Yard.put(9, -2, 9, 1.92, 0.9, 9.95, 2);
    /* up: one to the first deck, two to the second, one to the top */
    Yard.ladder(3.5, 0, 5, 3, 0, -1); Yard.ladder(3, 3, 0.5, 6, -1, 0); Yard.ladder(-3, 3, -0.5, 6, 1, 0); Yard.ladder(-0.5, 6, -2, 9, 0, 1);
    /* and one long way down */ Slide.spawn({ from: new Vec3(-1.5 + 2.1, 9.9, -4.5 + 2.1), to: new Vec3(-1.5 + 13.2, 1.05, -4.5 + 9.2) });
    /* something to stand behind up there */
    Yard.put(5, -4.85, 3, 3.65, -3.65, 3.95, 4.85); Yard.put(5, 3.65, 3, -4.85, 4.85, 3.95, -3.65); Yard.put(5, 1.15, 6, 1.15, 2.05, 6.95, 2.05);
    /* and on the sand */
    Yard.box(-11, -12.7, true, false); Yard.box(11, 12.7, true, false); Yard.box(-14.6, -3.5, false, true);
    Yard.put(12, 10, 0, -14, 13.4, 2.7, -8); Yard.put(12, -13.5, 0, 7, -10.1, 2.7, 13);
    Yard.put(11, -5, 0, -13.5, 5, 0.95, -12.5); Yard.put(11, -5, 0, 12.5, 5, 0.95, 13.5); Yard.put(11, 12.5, 0, -4, 13.5, 0.95, 5);
    Yard.put(5, -9.6, 0, -8.6, -8, 1.7, -7); Yard.put(5, -8, 0, -8.6, -7, 0.95, -7.6); Yard.put(5, 7, 0, 5.6, 8.6, 1.7, 7.2); Yard.put(5, 8.6, 0, 5.6, 9.6, 0.95, 6.6); Yard.put(5, 7.6, 0, -7.4, 9, 0.95, -6); Yard.put(5, -9.2, 0, 5, -7.8, 0.95, 6.4);
    Yard.put(4, -9, 0, -1.6, -8.3, 0.95, 1.6); Yard.put(4, 8.5, 0, -1.6, 9.2, 0.95, 1.6);
  }
  /** nothing solid between two points */
  static clear(a: Vec3, b: Vec3): boolean { return Yard.way(a, b) > 0.985; }
  /** how much of the way from a to b is clear */
  static way(a: Vec3, b: Vec3): number {
    const d = b.sub(a); let best = 1;
    for (const w of Block.findAll()) {
      if (w.thin) continue; let t0 = 0; let t1 = best; let out = false; const p: Vec3 = w.lo; const q: Vec3 = w.hi;
      if (Math.abs(d.x) < 0.00001) { if (a.x < p.x || a.x > q.x) out = true; } else { const u = (p.x - a.x) / d.x; const v = (q.x - a.x) / d.x; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (t0 > t1) continue;
      if (Math.abs(d.z) < 0.00001) { if (a.z < p.z || a.z > q.z) out = true; } else { const u = (p.z - a.z) / d.z; const v = (q.z - a.z) / d.z; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (t0 > t1) continue;
      if (Math.abs(d.y) < 0.00001) { if (a.y < p.y || a.y > q.y) out = true; } else { const u = (p.y - a.y) / d.y; const v = (q.y - a.y) / d.y; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (!out && t0 < t1 && t0 < best) best = t0;
    }
    return best;
  }
}
/** Where a bot can walk: a net of points a metre apart, on every floor there is. Each point knows its neighbours, and whether getting there takes a step, a jump or a drop. */
export class Grid extends Simulated {
  static built: i32 = -1; static w: i32 = 0; static d: i32 = 0; static x0 = 0; static z0 = 0; /** the first point of each cell, and from there the next one up */ static first: i32[] = []; static next: i32[] = [];
  static px: number[] = []; static py: number[] = []; static pz: number[] = []; /** eight ways out of every point: nothing, or the other point times four plus one, plus how (0 walk, 1 jump, 2 drop) */ static link: i32[] = [];
  /** every point that is not on the ground, and not just a crate */ static high: i32[] = []; /** ladders and slides */ static wayA: i32[] = []; static wayB: i32[] = []; static size: i32 = 0;
  /** the highest thing to stand on there that is no higher than y */ static under(x: number, z: number, y: number): number { let h = -9; for (const w of Block.findAll()) if (x >= w.lo.x && x <= w.hi.x && z >= w.lo.z && z <= w.hi.z && w.hi.y <= y && w.hi.y > h) h = w.hi.y; return h; }
  /** room for a person */ static room(x: number, z: number, y: number): boolean { for (const w of Block.findAll()) if (w.hi.y > y + 0.33 && w.lo.y < y + 1.78) { const dx = x - Math.max(w.lo.x, Math.min(w.hi.x, x)); const dz = z - Math.max(w.lo.z, Math.min(w.hi.z, z)); if (dx * dx + dz * dz < 0.109) return false; } return true; }
  static make(): void {
    Grid.built = Yard.built; Grid.w = Yard.hx * 2; Grid.d = Yard.hz * 2; Grid.x0 = -1.5 - Yard.hx; Grid.z0 = -4.5 - Yard.hz; Grid.first.length = 0; Grid.next.length = 0; Grid.px.length = 0; Grid.py.length = 0; Grid.pz.length = 0; Grid.link.length = 0; Grid.wayA.length = 0; Grid.wayB.length = 0; Grid.high.length = 0;
    for (let c: i32 = 0; c < Grid.w * Grid.d; c++) {
      const x = Grid.x0 + c % Grid.w + 0.5; const z = Grid.z0 + Math.floor(c / Grid.w) + 0.5; Grid.first.push(-1); let y = 30; let last: i32 = -1;
      for (let k: i32 = 0; k < 6; k++) { const h = Grid.under(x, z, y); if (h < -0.5) break; y = h - 0.4; if (!Grid.room(x, z, h)) continue; const id: i32 = Grid.px.length; Grid.px.push(x); Grid.py.push(h); Grid.pz.push(z); Grid.next.push(-1); if (last < 0) Grid.first[c] = id; else Grid.next[last] = id; last = id; }
    }
    Grid.size = Grid.px.length; for (let i: i32 = 0; i < Grid.size; i++) if (Grid.py[i] > 2.7) Grid.high.push(i);
    for (let i: i32 = 0; i < Grid.size; i++) for (let k: i32 = 0; k < 8; k++) Grid.link.push(Grid.join(i, k));
    /* no cutting of corners */
    for (let i: i32 = 0; i < Grid.size; i++) for (let k: i32 = 1; k < 8; k += 2) if (Grid.link[i * 8 + k] % 4 !== 1 || Grid.link[i * 8 + k - 1] % 4 !== 1 || Grid.link[i * 8 + (k + 1) % 8] % 4 !== 1) Grid.link[i * 8 + k] = 0;
    for (const r of Rung.findAll()) { const a = Grid.near(r.at.x - r.dx * 0.6, r.at.y, r.at.z - r.dz * 0.6); const b = Grid.near(r.at.x + r.dx * 0.7, r.top, r.at.z + r.dz * 0.7); if (a >= 0 && b >= 0) { Grid.wayA.push(a); Grid.wayB.push(b); } }
    for (const s of Slide.findAll()) { const a = Grid.near(s.from.x - 0.8, s.from.y - 0.9, s.from.z - 0.8); const b = Grid.near(s.to.x, 0, s.to.z); if (a >= 0 && b >= 0) { Grid.wayA.push(a); Grid.wayB.push(b); } }
  }
  /** the eight ways, going round */ static wx(k: i32): i32 { return k === 0 || k === 1 || k === 7 ? 1 : k === 3 || k === 4 || k === 5 ? -1 : 0; } static wz(k: i32): i32 { return k === 1 || k === 2 || k === 3 ? 1 : k === 5 || k === 6 || k === 7 ? -1 : 0; }
  static join(i: i32, k: i32): i32 {
    const x = Grid.px[i]; const z = Grid.pz[i]; const y = Grid.py[i]; const ax = Grid.wx(k); const az = Grid.wz(k); const cx: i32 = Math.floor(x + ax - Grid.x0); const cz: i32 = Math.floor(z + az - Grid.z0); if (cx < 0 || cz < 0 || cx >= Grid.w || cz >= Grid.d) return 0;
    let to: i32 = Grid.first[cz * Grid.w + cx]; let h = y; let ok = true;
    for (let s: i32 = 1; s < 5; s++) { const q = Grid.under(x + ax * s * 0.25, z + az * s * 0.25, h + 0.33); if (q < h - 0.35) { ok = false; break; } h = q; if (s < 4 && !Grid.room(x + ax * s * 0.25, z + az * s * 0.25, h)) { ok = false; break; } }
    let best: i32 = 0;
    while (to >= 0) {
      const t = Grid.py[to];
      if (ok && Math.abs(t - h) < 0.06) return to * 4 + 1;
      /* up onto something, or down off it: only straight ahead, and only if nothing is in the way */
      if (k % 2 === 0 && best === 0) { if (t > y + 0.33 && t < y + 1.02 && Grid.room(x + ax * 0.3, z + az * 0.3, t)) best = to * 4 + 2; else if (t < y - 0.35 && Grid.room(x + ax * 0.35, z + az * 0.35, y) && Grid.room(x + ax * 0.6, z + az * 0.6, y) && Grid.room(x + ax, z + az, y)) best = to * 4 + 3; }
      to = Grid.next[to];
    }
    return best;
  }
  /** the point nearest to a place, on that floor */
  static near(x: number, y: number, z: number): i32 {
    const cx: i32 = Math.floor(x - Grid.x0); const cz: i32 = Math.floor(z - Grid.z0); let best: i32 = -1; let far = 99;
    for (let r: i32 = 0; r < 3; r++) { for (let j: i32 = -r; j <= r; j++) for (let i: i32 = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = cx + i; const b = cz + j; if (a < 0 || b < 0 || a >= Grid.w || b >= Grid.d) continue; let k: i32 = Grid.first[b * Grid.w + a]; while (k >= 0) { const e = Math.abs(Grid.py[k] - y) * 3 + Math.abs(Grid.px[k] - x) + Math.abs(Grid.pz[k] - z); if (e < far) { far = e; best = k; } k = Grid.next[k]; } } if (best >= 0 && far < 3) return best; }
    return best;
  }
  /** can he stand here, on this floor? */ static on(x: number, y: number, z: number): boolean { const cx: i32 = Math.floor(x - Grid.x0); const cz: i32 = Math.floor(z - Grid.z0); if (cx < 0 || cz < 0 || cx >= Grid.w || cz >= Grid.d) return false; let k: i32 = Grid.first[cz * Grid.w + cx]; while (k >= 0) { if (Math.abs(Grid.py[k] - y) < 0.5) return true; k = Grid.next[k]; } return false; }
  /** a straight walk from one place to another without leaving the floor */
  static flat(ax: number, ay: number, az: number, bx: number, bz: number): boolean { const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)); const n: i32 = Math.ceil(l / 0.45); for (let i: i32 = 1; i < n; i++) { const t = i / n; const x = ax + (bx - ax) * t; const z = az + (bz - az) * t; if (!Grid.on(x, ay, z)) return false; } return true; }
  /** the way from one point to another, last point first. Places near `shun` cost more, and every walker has lanes of his own he likes better. */
  static route(from: i32, to: i32, shun: Vec3, fear: number, taste: i32): i32[] {
    const out: i32[] = []; if (from < 0 || to < 0 || from === to) return out; const cost: number[] = []; const came: i32[] = []; for (let i: i32 = 0; i < Grid.size; i++) { cost.push(1000000); came.push(-1); }
    /* a heap of points, the most promising one on top */ const heap: i32[] = [from]; const rank: number[] = [0]; cost[from] = 0; const gx = Grid.px[to]; const gy = Grid.py[to]; const gz = Grid.pz[to]; let found = false; let left: i32 = 6000;
    while (heap.length > 0 && left > 0) {
      left -= 1; const u: i32 = heap[0]; const ru = rank[0]; const e: i32 = heap[heap.length - 1]; const re = rank[rank.length - 1]; heap.pop(); rank.pop(); const n: i32 = heap.length;
      if (n > 0) { let i: i32 = 0; while (true) { let c: i32 = i * 2 + 1; if (c >= n) break; if (c + 1 < n && rank[c + 1] < rank[c]) c += 1; if (rank[c] >= re) break; heap[i] = heap[c]; rank[i] = rank[c]; i = c; } heap[i] = e; rank[i] = re; }
      if (u === to) { found = true; break; } const hu = (Math.abs(Grid.px[u] - gx) + Math.abs(Grid.pz[u] - gz)) * 0.72 + Math.abs(Grid.py[u] - gy); if (ru > cost[u] + hu + 0.01) continue;
      for (let k: i32 = 0; k < 8 + Grid.wayA.length; k++) {
        let v: i32 = -1; let c = 1; if (k < 8) { const l: i32 = Grid.link[u * 8 + k]; if (l === 0) continue; v = Math.floor(l / 4); const how: i32 = l % 4; c = k % 2 === 0 ? 1 : 1.414; if (how === 2) { c = 2.6; v = Math.floor((l - 2) / 4); } else if (how === 3) { c = 1.8; v = Math.floor((l - 3) / 4); } else v = Math.floor((l - 1) / 4); } else { if (Grid.wayA[k - 8] !== u) continue; v = Grid.wayB[k - 8]; c = 4; }
        const la: i32 = Math.floor(Grid.px[v] / 5 + 50); const lb: i32 = Math.floor(Grid.pz[v] / 5 + 50); const lane: i32 = (la * 7 + lb * 13 + taste * 31) % 11; c *= 1 + lane * 0.07; if (fear > 0) { const dx = Grid.px[v] - shun.x; const dz = Grid.pz[v] - shun.z; const q = Math.sqrt(dx * dx + dz * dz); if (q < 11) c += fear * (11 - q) * 0.25; }
        const g = cost[u] + c; if (g < cost[v] - 0.001) { cost[v] = g; came[v] = u; const f = g + (Math.abs(Grid.px[v] - gx) + Math.abs(Grid.pz[v] - gz)) * 0.72 + Math.abs(Grid.py[v] - gy); heap.push(v); rank.push(f); let i: i32 = heap.length - 1; while (i > 0) { const q: i32 = Math.floor((i - 1) / 2); if (rank[q] <= f) break; heap[i] = heap[q]; rank[i] = rank[q]; i = q; } heap[i] = v; rank[i] = f; }
      }
    }
    if (found) { let at: i32 = to; while (at >= 0 && at !== from && out.length < 160) { out.push(at); at = came[at]; } } return out;
  }
}
