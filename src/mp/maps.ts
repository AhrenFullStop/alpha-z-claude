import { Physics3D, Simulated, Vec3, defineEntity, type i32 } from '@purrnet/cheetah'; import { Posts } from './posts'; import { Vale } from './vdata';
// The places, as the match knows them: boxes, ladders and one pipe to slide down. Everything else about a map is worked out from these, also where a bot can walk.
/** 0 wall, 1 container, 2 side of an open one, 3 its roof, 4 barrier, 5 crate, 6 the ground, 7 deck, 8 step, 9 rail, 10 post, 11 pipe, 12 tank, 13 engine house, 14 sheet wall, 15 house wall, 16 floor upstairs, 17 roof, 18 bus or lorry, 19 hedge, 20 garden fence, 21 furniture, 22 car, 23 parapet, 24 statue, 25 stone rim, 26 kennel, 27 shed, 28 white wall */
export class Block extends Simulated { kind: i32 = 0; lo = Vec3.zero; hi = Vec3.zero; long = false; /** which colour, where a kind comes in several */ tone: i32 = 0; /** stops people, not bullets */ thin = false; /** a door: its number plus one, open or not, and ticks until it falls shut */ gate: i32 = 0; ajar = false; shut: i32 = 0; /** whose key it needs (his side plus one), what it can still take, and who has put something nasty behind it */ lock: i32 = 0; hp: i32 = 0; trap: i32 = 0; }
export const Wall = defineEntity({ block: Block, body: new Physics3D.Body({ type: 'static' }), box: new Physics3D.BoxCollider({ size: new Vec3(1, 1, 1) }) });
/** a ladder: where its foot is, how high it goes, and which way you face on it */ export class Rung extends Simulated { at = Vec3.zero; top = 0; dx = 0; dz = 0; }
/** something to slide down */ export class Slide extends Simulated { from = Vec3.zero; to = Vec3.zero; }
/** something solid that never does anything: in the Valley there are a thousand of them, and what they are is only written down in the net */ export const Stone = defineEntity({ body: new Physics3D.Body({ type: 'static' }), box: new Physics3D.BoxCollider({ size: new Vec3(1, 1, 1) }) });
/** Long lists about the place, apart from Yard: the page reads the clock there for every picture, and the library hands over, and freezes, whatever lies next to it. */
export class Places extends Simulated { /** in an outpost: where things may lie, where guards walk, and the places that matter */ static spots: i32[] = []; static beat: i32[] = []; /** doorways of the houses that can have a door: x0 z0 x1 z1 */ static gaps: number[] = []; static first: i32[] = []; }
export class Yard extends Simulated {
  /** which map, and how often one has been put up, so that a page knows when to draw again */ static map: i32 = -1; static built: i32 = 0; static tick: i32 = 0; static since: i32 = 0; /** where the two sides live, and where their flags stand */ static ax = 0; static az = 0; static bx = 0; static bz = 0; static fx = 0; static fz = 0; static gx = 0; static gz = 0; /** everything put up is put up twice: 1 turned half way round, 2 mirrored left to right */ static twin: i32 = 0; static tone: i32 = 0; /** half its width and depth, round -1.5, -4.5 */ static hx: i32 = 14; static hz: i32 = 14;    static keys: i32[] = []; 
  static put(kind: i32, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { Yard.one(kind, x0, y0, z0, x1, y1, z1); if (Yard.twin === 1) Yard.one(kind, -x1, y0, -z1, -x0, y1, -z0); else if (Yard.twin === 2) Yard.one(kind, -x1, y0, z0, -x0, y1, z1); }
  static one(kind: i32, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const X = -1.5; const Z = -4.5; Wall.spawn({ block: { kind, lo: new Vec3(X + x0, y0, Z + z0), hi: new Vec3(X + x1, y1, Z + z1), long: x1 - x0 > z1 - z0, thin: kind === 9, tone: Yard.tone }, body: { position: new Vec3(X + (x0 + x1) * 0.5, (y0 + y1) * 0.5, Z + (z0 + z1) * 0.5) }, box: { size: new Vec3(x1 - x0, y1 - y0, z1 - z0) } });
  }
  /** a wall along x or along z with holes in it. For each hole: where its middle is, how wide, how high its sill and its top */
  /** a door in every narrow doorway on the ground. They stand open for good, except when somebody has a use for doors */
  static hang(): void { for (let i: i32 = 0; i + 3 < Places.gaps.length; i += 4) { const a = Places.gaps[i]; const b = Places.gaps[i + 1]; const c = Places.gaps[i + 2]; const d = Places.gaps[i + 3]; Wall.spawn({ block: { kind: 34, lo: new Vec3(a, 0, b), hi: new Vec3(c, 2.2, d), long: c - a > d - b, tone: 1, gate: Math.floor(i / 4) + 1, ajar: true }, body: { position: new Vec3((a + c) * 0.5, -30, (b + d) * 0.5) }, box: { size: new Vec3(c - a, 2.2, d - b) } }); } }
  static gap(x0: number, z0: number, x1: number, z1: number): void { const X = -1.5; const Z = -4.5; Places.gaps.push(X + x0); Places.gaps.push(Z + z0); Places.gaps.push(X + x1); Places.gaps.push(Z + z1); if (Yard.twin === 1) { Places.gaps.push(X - x1); Places.gaps.push(Z - z1); Places.gaps.push(X - x0); Places.gaps.push(Z - z0); } else if (Yard.twin === 2) { Places.gaps.push(X - x1); Places.gaps.push(Z + z0); Places.gaps.push(X - x0); Places.gaps.push(Z + z1); } }
  static side(kind: i32, x0: number, z0: number, x1: number, z1: number, y: number, h: number, ops: number[]): void {
    const t = 0.125; const along = x1 > x0; let c = along ? x0 : z0; const end = along ? x1 : z1;
    for (let i: i32 = 0; i + 3 < ops.length; i += 4) { const a = ops[i] - ops[i + 1] * 0.5; const b = ops[i] + ops[i + 1] * 0.5; if (y === 0 && ops[i + 2] === 0 && ops[i + 1] < 1.7) { if (along) Yard.gap(a, z0 - 0.06, b, z0 + 0.06); else Yard.gap(x0 - 0.06, a, x0 + 0.06, b); } Yard.bit(kind, along, x0, z0, c, a, y, y + h, t); if (ops[i + 2] > 0) Yard.bit(kind, along, x0, z0, a, b, y, y + ops[i + 2], t); if (ops[i + 3] < h) Yard.bit(kind, along, x0, z0, a, b, y + ops[i + 3], y + h, t); c = b; }
    Yard.bit(kind, along, x0, z0, c, end, y, y + h, t);
  }
  static bit(kind: i32, along: boolean, x: number, z: number, a: number, b: number, y0: number, y1: number, t: number): void { if (b - a < 0.02) return; if (along) Yard.put(kind, a, y0, z - t, b, y1, z + t); else Yard.put(kind, x - t, y0, a, x + t, y1, b); }
  /** ten steps up to a floor three metres above, from one place, going one way */
  static stairs(x: number, z: number, dx: number, dz: number, y: number, w: number): void { for (let i: i32 = 0; i < 10; i++) { const a = i * 0.32; const b = a + 0.32; const h = y + 0.273 * (i + 1); if (dx !== 0) Yard.put(8, Math.min(x + dx * a, x + dx * b), h - 0.3, z - w * 0.5, Math.max(x + dx * a, x + dx * b), h, z + w * 0.5); else Yard.put(8, x - w * 0.5, h - 0.3, Math.min(z + dz * a, z + dz * b), x + w * 0.5, h, Math.max(z + dz * a, z + dz * b)); } }
  static homes(ax: number, az: number, bx: number, bz: number, fx: number, fz: number, gx: number, gz: number): void { const X = -1.5; const Z = -4.5; Yard.ax = X + ax; Yard.az = Z + az; Yard.bx = X + bx; Yard.bz = Z + bz; Yard.fx = X + fx; Yard.fz = Z + fz; Yard.gx = X + gx; Yard.gz = Z + gz; }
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
  static ladder(x: number, y: number, z: number, top: number, dx: number, dz: number): void { Rung.spawn({ at: new Vec3(-1.5 + x, y, -4.5 + z), top, dx, dz }); if (Yard.twin === 1) Rung.spawn({ at: new Vec3(-1.5 - x, y, -4.5 - z), top, dx: -dx, dz: -dz }); else if (Yard.twin === 2) Rung.spawn({ at: new Vec3(-1.5 - x, y, -4.5 + z), top, dx: -dx, dz }); }
  static raise(map: i32): void {
    if (Yard.map === map) return;
    for (const w of Block.findAll()) w.destroy(); for (const w of Stone.findAll()) w.destroy(); for (const r of Rung.findAll()) r.destroy(); for (const s of Slide.findAll()) s.destroy();
    Places.spots.length = 0; Places.beat.length = 0; Places.first.length = 0; Yard.keys.length = 0; Places.gaps.length = 0; Yard.map = map; Yard.built += 1; Yard.since = Yard.tick; Yard.twin = 0; Yard.tone = 0; if (map === 8) Yard.valley(); else if (map === 1) Yard.derrick(); else if (map === 2) Yard.close(); else if (map === 3) Yard.villa(); else if (map === 7) Yard.regal(); else if (map > 3) Yard.outpost(map); else Yard.lockup(); if (map < 4) Yard.hang(); Yard.twin = 0;
  }
  /** The Valley: the quarry, the station, Carrow and the drowned village, and the land between them */
  static valley(): void {
    Yard.hx = 220; Yard.hz = 136; Yard.homes(-4, 0, -4, 0, -4, 0, -4, 0);
    for (let p: i32 = 0; p < Vale.boxs; p++) { const B = Vale.box(p); for (let i: i32 = 0; i + 6 < B.length; i += 7) { const a = B[i] / 100 - 1.5; const b = B[i + 1] / 100; const c = B[i + 2] / 100 - 4.5; const d = B[i + 3] / 100 - 1.5; const e = B[i + 4] / 100; const f = B[i + 5] / 100 - 4.5; Stone.spawn({ body: { position: new Vec3((a + d) * 0.5, (b + e) * 0.5, (c + f) * 0.5) }, box: { size: new Vec3(d - a, e - b, f - c) } }); } }
    const L = Vale.ladder(0); for (let i: i32 = 0; i + 5 < L.length; i += 6) Rung.spawn({ at: new Vec3(L[i] / 100 - 1.5, L[i + 1] / 100, L[i + 2] / 100 - 4.5), top: L[i + 3] / 100, dx: L[i + 4] / 100, dz: L[i + 5] / 100 });
    const S = Vale.lie(0); for (let i: i32 = 0; i < S.length; i++) Places.spots.push(S[i]);
  }
  /** something that stays shut until somebody does something about it: 4 boards in a window, 5 a door with a price, 6 shutters and 7 a curtain that wait for the power */
  static keep(tone: i32, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void { const X = -1.5; const Z = -4.5; Yard.shuts += 1; Wall.spawn({ block: { kind: 34, lo: new Vec3(X + x0, y0, Z + z0), hi: new Vec3(X + x1, y1, Z + z1), long: x1 - x0 > z1 - z0, tone, gate: Yard.shuts, thin: tone === 4 }, body: { position: new Vec3(X + (x0 + x1) * 0.5, (y0 + y1) * 0.5, Z + (z0 + z1) * 0.5) }, box: { size: new Vec3(x1 - x0, y1 - y0, z1 - z0) } }); } static shuts: i32 = 0; /** what a door costs, by its number */ static price(g: i32): i32 { return g === 9 || g === 10 ? 75 : g === 11 || g === 12 ? 100 : 125; }
  /** The Regal, Carrow's picture house. One big safe room, two ways round, and a stage where they meet. When the power is on, the middle opens, and the whole house is one circle. */
  static regal(): void {
    Yard.hx = 31; Yard.hz = 25; Yard.shuts = 0; Yard.homes(0, 14, 0, -17, 0, 14, 0, -17); Yard.ring(20, 31, 25, 3.4); Yard.tone = 5; const no: number[] = [];
    /* the outside walls, with eight windows in them */ const w0: number[] = [2.5, 2, 0.7, 2.7, 14.5, 2, 0.7, 2.7]; Yard.side(15, -27, -20, -27, 21, 0, 4, w0); const n0: number[] = [-21.5, 2, 0.7, 2.7]; Yard.side(15, -27, -20, -13, -20, 0, 3.4, n0); Yard.side(15, -13, -20, 13, -20, 0, 6, no); const n1: number[] = [21.5, 2, 0.7, 2.7]; Yard.side(15, 13, -20, 27, -20, 0, 3.4, n1); const e0: number[] = [-4.5, 2, 0.7, 2.7, 15.5, 2, 0.7, 2.7]; Yard.side(15, 27, -20, 27, 21, 0, 3.4, e0); Yard.side(15, -27, 21, -13, 21, 0, 4, no); const s0: number[] = [-9.5, 2, 0.7, 2.7, 9.5, 2, 0.7, 2.7]; Yard.side(15, -13, 21, 13, 21, 0, 4, s0); Yard.side(15, 13, 21, 27, 21, 0, 3.4, no);
    /* between the rooms */ const a: number[] = [16, 2, 0, 2.4]; Yard.side(15, -13, 11, -13, 21, 0, 4, a); Yard.side(15, 13, 11, 13, 21, 0, 4, a); const b: number[] = [-10, 2, 0, 2.4]; Yard.side(15, -13, -20, -13, 11, 0, 6, b); Yard.side(15, 13, -20, 13, 11, 0, 6, b); const c: number[] = [0, 4, 0, 2.8]; Yard.side(15, -13, 11, 13, 11, 0, 6, c); Yard.side(15, -13, 6, 13, 6, 0, 3, c); const p: number[] = [-3, 2, 0.95, 2.4, 3, 2, 0.95, 2.4]; Yard.side(15, -13, 6, 13, 6, 3, 3, p); const d: number[] = [-20, 2, 0, 2.4]; Yard.side(15, -27, -4, -13, -4, 0, 3.4, d); const e: number[] = [20, 2, 0, 2.4]; Yard.side(15, 13, 3, 27, 3, 0, 3.4, e);
    /* the dressing rooms */ const f: number[] = [-16.5, 1.6, 0, 2.2]; Yard.side(15, 20, -20, 20, -12, 0, 3.4, f); const g: number[] = [23.5, 1.6, 0, 2.2]; Yard.side(15, 17, -8, 27, -8, 0, 3.4, g);
    /* roofs: the alley has none */ Yard.put(17, -13.1, 4, 11.1, 13.1, 4.2, 21.1); Yard.put(17, -13.1, 6, -20.1, 13.1, 6.2, 11.1); Yard.put(17, -27.1, 3.4, -20.1, -13.1, 3.6, -3.9); Yard.put(17, 13.1, 3.4, 2.9, 27.1, 3.6, 21.1); Yard.put(17, 13.1, 3.4, -20.1, 27.1, 3.6, 2.9);
    /* the projector room, over the way in to the stalls, and the stairs to it */ Yard.put(16, -8.8, 2.8, 8, -6, 3, 10.88); Yard.put(16, -6, 2.8, 6.12, 6, 3, 10.88); const h: number[] = [9.5, 1.6, 0, 2.2]; Yard.side(15, -6, 6.12, -6, 10.88, 3, 3, h); Yard.side(15, 6, 6.12, 6, 10.88, 3, 3, no); Yard.stairs(-12, 9.5, 1, 0, 0, 1.6); Yard.put(9, -8.8, 3, 7.95, -6.12, 3.95, 8.03);
    /* the stage, waist high, with a step at either end */ Yard.put(37, -12.87, 0, -19.87, 12.87, 0.95, -13); Yard.put(5, -12.4, 0, -13, -10.8, 0.5, -12.3); Yard.put(5, 10.8, 0, -13, 12.4, 0.5, -12.3);
    /* the stalls */ for (let s: i32 = -1; s < 2; s += 2) for (let r: i32 = 0; r < 3; r++) { const z = -7.9 + r * 4; Yard.put(35, s < 0 ? -10 : 2, 0, z, s < 0 ? -2 : 10, 0.95, z + 0.8); }
    /* the foyer: pillars and the box office. The snack bar. */ Yard.put(10, -5.4, 0, 15.6, -4.6, 4, 16.4); Yard.put(10, 4.6, 0, 15.6, 5.4, 4, 16.4); Yard.put(38, -2.2, 0, 18.6, 2.2, 1.05, 19.6); Yard.put(38, 18, 0, 8, 19.2, 1.05, 14); Yard.put(21, 23.4, 0, 6.4, 25, 0.78, 8);
    /* the alley, the boiler, and what actors leave behind */ Yard.put(18, -25.2, 0, 7, -20, 2.4, 9.2); Yard.put(5, -15.2, 0, 1, -13.6, 0.95, 2.6); Yard.put(12, -24.4, 0, -14, -20.6, 2.2, -10); Yard.put(5, -15.4, 0, -18.6, -13.8, 0.95, -17); Yard.put(21, 21.8, 0, -13.4, 24.8, 0.8, -12.3); Yard.put(21, 25.2, 0, -1.8, 26.6, 0.95, 1); Yard.put(21, 14, 0, -6.4, 14.8, 0.95, -3.2); Yard.tone = 0;
    /* what opens: eight windows, six doors with a price, and what waits for the power */ const t = 0.09; Yard.keep(4, -10.4, 0.7, 21 - t, -8.6, 2.7, 21 + t); Yard.keep(4, 8.6, 0.7, 21 - t, 10.4, 2.7, 21 + t); Yard.keep(4, -27 - t, 0.7, 13.6, -27 + t, 2.7, 15.4); Yard.keep(4, -27 - t, 0.7, 1.6, -27 + t, 2.7, 3.4); Yard.keep(4, -22.4, 0.7, -20 - t, -20.6, 2.7, -20 + t); Yard.keep(4, 27 - t, 0.7, 14.6, 27 + t, 2.7, 16.4); Yard.keep(4, 27 - t, 0.7, -5.4, 27 + t, 2.7, -3.6); Yard.keep(4, 20.6, 0.7, -20 - t, 22.4, 2.7, -20 + t);
    Yard.keep(5, -13 - t, 0, 15, -13 + t, 2.4, 17); Yard.keep(5, 13 - t, 0, 15, 13 + t, 2.4, 17); Yard.keep(5, -21, 0, -4 - t, -19, 2.4, -4 + t); Yard.keep(5, 19, 0, 3 - t, 21, 2.4, 3 + t); Yard.keep(5, -13 - t, 0, -11, -13 + t, 2.4, -9); Yard.keep(5, 13 - t, 0, -11, 13 + t, 2.4, -9); Yard.keep(6, -2, 0, 11 - t, 2, 2.8, 11 + t); Yard.keep(6, -2, 0, 6 - t, 2, 2.8, 6 + t); Yard.keep(7, -10, 0.95, -13.06, 10, 6, -12.94);
  }
  /** one of the story's own outposts: its walls, its wire, its doors. Three ways through the wire, and a strip outside to go round by */
  static outpost(map: i32): void {
    Yard.hx = 33; Yard.hz = 22; Yard.ring(33, 33, 22, 7); const X = 1.5; const Z = 4.5; const B = Posts.boxes(map); for (let i: i32 = 0; i + 6 < B.length; i += 7) Yard.one(B[i + 6], B[i] / 100 + X, B[i + 1] / 100, B[i + 2] / 100 + Z, B[i + 3] / 100 + X, B[i + 4] / 100, B[i + 5] / 100 + Z);
    const D = Posts.doors(map); for (let i: i32 = 0; i + 4 < D.length; i += 5) { const a = D[i] / 100; const b = D[i + 1] / 100; const c = D[i + 2] / 100; const d = D[i + 3] / 100; const h = D[i + 4] === 3 ? 2.7 : 2.25; Wall.spawn({ block: { kind: 34, lo: new Vec3(a, 0, b), hi: new Vec3(c, h, d), long: c - a > d - b, tone: D[i + 4], thin: D[i + 4] > 1, gate: Math.floor(i / 5) + 1 }, body: { position: new Vec3((a + c) * 0.5, h * 0.5, (b + d) * 0.5) }, box: { size: new Vec3(c - a, h, d - b) } }); }
    const S = Posts.spots(map); for (let i: i32 = 0; i < S.length; i++) Places.spots.push(S[i]); const W = Posts.way(map); for (let i: i32 = 0; i < W.length; i++) Places.beat.push(W[i]); const F = Posts.first(map); for (let i: i32 = 0; i < F.length; i++) Places.first.push(F[i]); const K = Posts.keys(map); for (let i: i32 = 0; i < K.length; i++) Yard.keys.push(K[i]);
    const gx = K[4] / 100 + X; const cx = K[2] / 100 + X; const cz = K[3] / 100 + Z; Yard.homes(gx, 20.6, cx, cz, gx, 14, cx, cz);
  }
  /** Lock-up Nine: a square with four smaller squares inside it */
  static lockup(): void {
    Yard.hx = 14; Yard.hz = 14; Yard.homes(-11.5, -11.5, 11.5, 11.5, -11.5, -11.5, 11.5, 11.5); Yard.ring(0, 14, 14, 4);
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
    Yard.hx = 18; Yard.hz = 18; Yard.homes(-15.5, -15.5, 15.5, 15.5, -15.5, -15.5, 15.5, 15.5); Yard.ring(14, 18, 18, 3.6);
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
  /** Carrow Close: two houses staring at each other across a street, the week everybody was moved out. The second is the first, turned round. */
  static close(): void {
    Yard.hx = 26; Yard.hz = 17; Yard.homes(-22.5, 0, 22.5, 0, -23.5, -4.5, 23.5, 4.5); Yard.ring(20, 26, 17, 3.4); Yard.twin = 1;
    /* downstairs: a hall and a kitchen */ const G = 2.8;
    const e0: number[] = [-5.5, 2, 0.7, 2.8, -0.5, 1.5, 0, 2.2, 3.5, 2, 0.7, 2.8]; Yard.side(15, -8, -8, -8, 7, 0, G, e0); const w0: number[] = [4.5, 1.5, 0, 2.2]; Yard.side(15, -18, -8, -18, 7, 0, G, w0);
    const n0: number[] = [-12.5, 2, 0.7, 2.8]; Yard.side(15, -18, -8, -8, -8, 0, G, n0); const s0: number[] = [-11.5, 1.5, 0, 2.2]; Yard.side(15, -18, 7, -8, 7, 0, G, s0); Yard.tone = 1; const i0: number[] = [-13.5, 1.6, 0, 2.2]; Yard.side(15, -17.87, 1, -8.13, 1, 0, G, i0); Yard.tone = 0;
    /* the stairs, and the floor they come up through */ Yard.stairs(-17.1, -1.2, 0, -1, 0, 1.5); Yard.put(16, -16.3, G, -8, -8, 3, 7); Yard.put(16, -18, G, -8, -16.3, 3, -4.4); Yard.put(16, -18, G, -1, -16.3, 3, 7); Yard.put(9, -16.3, 3, -4.4, -16.22, 3.95, -0.92); Yard.put(9, -17.87, 3, -1, -16.3, 3.95, -0.92);
    /* upstairs: two rooms, two windows on the street, and a door to the balcony */
    const e1: number[] = [-4.5, 2.2, 0.95, 2.5, 3.5, 2.2, 0.95, 2.5]; Yard.side(15, -8, -8, -8, 7, 3, G, e1); const w1: number[] = [3.5, 1.5, 0, 2.2]; Yard.side(15, -18, -8, -18, 7, 3, G, w1); const n1: number[] = [-12.5, 1.6, 0.95, 2.3]; Yard.side(15, -18, -8, -8, -8, 3, G, n1); const s1: number[] = [-13.5, 1.6, 0.95, 2.3]; Yard.side(15, -18, 7, -8, 7, 3, G, s1); Yard.tone = 1; const i1: number[] = [-11.5, 1.6, 0, 2.2]; Yard.side(15, -16.2, 1, -8.13, 1, 3, G, i1); Yard.tone = 0; Yard.put(17, -18.3, 5.8, -8.3, -7.7, 6, 7.3);
    /* the balcony, and steps down into the garden */ Yard.put(16, -20.5, G, 1, -18.1, 3, 6); Yard.stairs(-19.5, -2.2, 0, 1, 0, 1.7); Yard.put(9, -20.5, 3, 1, -20.42, 3.95, 6); Yard.put(9, -18.66, 3, 1, -18.13, 3.95, 1.08); Yard.put(9, -20.5, 3, 1, -20.34, 3.95, 1.08); Yard.put(9, -20.5, 3, 5.92, -18.13, 3.95, 6); Yard.put(10, -20.4, 0, 5.6, -20.1, G, 5.9);
    /* what they left behind */ Yard.put(21, -13.6, 0, -4.4, -11.4, 0.8, -3.4); Yard.put(21, -9.3, 0, -3.6, -8.4, 0.75, -1.6); Yard.put(21, -17.6, 0, 1.3, -14.8, 0.95, 2); Yard.put(21, -12.4, 0, 3.6, -10.4, 0.8, 4.8); Yard.put(21, -14.6, 3, -7.6, -12.6, 3.6, -5.4); Yard.put(21, -10.4, 3, 1.3, -8.4, 3.95, 2); Yard.put(21, -16.4, 3, 4.9, -14.4, 3.6, 6.7);
    /* the garage */ Yard.tone = 2; const g0: number[] = [13, 4, 0, 2.3]; Yard.side(15, -9, 10, -9, 16, 0, 2.6, g0); const g1: number[] = [12.5, 1.5, 0, 2.2]; Yard.side(15, -17, 10, -17, 16, 0, 2.6, g1); const g2: number[] = []; Yard.side(15, -17, 10, -9, 10, 0, 2.6, g2); Yard.side(15, -17, 16, -9, 16, 0, 2.6, g2); Yard.put(17, -17.2, 2.6, 9.8, -8.8, 2.8, 16.2); Yard.tone = 0; Yard.put(21, -15.4, 0, 14.6, -12, 0.95, 15.7); Yard.put(5, -12.8, 0, 10.4, -11.6, 0.95, 11.6);
    /* the street: a bus on one side, a lorry on the other */ Yard.put(18, -5, 0, -12, -2, 3, -1); Yard.put(22, -6.6, 0, 6.4, -4.7, 1.35, 10.8); Yard.put(19, -7.4, 0, -15.4, -6.7, 0.95, -12.4);
    /* the gardens */ Yard.put(27, -23.6, 0, -13, -21, 2.3, -10.4); Yard.put(19, -24.6, 0, 8.7, -20, 0.95, 9.4); Yard.put(19, -16.4, 0, -11.4, -10, 0.95, -10.7); Yard.put(19, -22, 0, -7.2, -19.4, 0.95, -6.5); Yard.put(5, -24.8, 0, 13, -23.6, 0.95, 14.2);
    Yard.twin = 0; Yard.put(22, -0.95, 0, -2.2, 0.95, 1.35, 2.2);
  }
  /** Strand's House: a long drive, a courtyard, and rooms either side of it with terraces on their roofs */
  static villa(): void {
    Yard.hx = 33; Yard.hz = 23; Yard.homes(-29.5, 0.5, 29.5, 0.5, -29.5, 10.5, 29.5, 10.5); Yard.ring(28, 33, 23, 3.6); Yard.twin = 2; Yard.tone = 3; const G = 2.8;
    /* the front rooms */ const a0: number[] = [-21.5, 3, 0, 2.4, -12.5, 2, 0.7, 2.8]; Yard.side(15, -25, -11, -9, -11, 0, G, a0); const a1: number[] = [-16.5, 1.6, 0, 2.2]; Yard.side(15, -25, -1, -9, -1, 0, G, a1); const a2: number[] = [-5.5, 2.4, 0, 2.4]; Yard.side(15, -9, -11, -9, -1, 0, G, a2); const a3: number[] = [-3.5, 1.5, 0, 2.2]; Yard.side(15, -25, -11, -25, -1, 0, G, a3); const a4: number[] = [-8.5, 1.6, 0, 2.2]; Yard.side(15, -17, -10.87, -17, -5, 0, G, a4);
    Yard.put(16, -25.1, G, -11.1, -8.9, 3, -0.9);
    /* the back rooms */ const b0: number[] = [-20.5, 1.6, 0, 2.2, -15.5, 2, 0.7, 2.8]; Yard.side(15, -25, 2, -12, 2, 0, G, b0); const b1: number[] = [-22.5, 2, 0.7, 2.8, -16.5, 1.6, 0, 2.2]; Yard.side(15, -25, 11, -12, 11, 0, G, b1); const b2: number[] = [6.5, 2.4, 0, 2.4]; Yard.side(15, -12, 2, -12, 11, 0, G, b2); const b3: number[] = [6.5, 2, 0.7, 2.8]; Yard.side(15, -25, 2, -25, 11, 0, G, b3); Yard.put(16, -25.1, G, 1.9, -11.9, 3, 11.1);
    /* up to the terraces: steps from the courtyard, a bridge between the roofs, a ladder at the back */ Yard.stairs(-8.05, 1.4, 0, -1, 0, 1.5); Yard.put(16, -8.9, G, -3.8, -7.2, 3, -1.8); Yard.put(10, -7.5, 0, -3.7, -7.25, G, -3.45); Yard.put(16, -15, G, -0.9, -12.9, 3, 1.9); Yard.ladder(-18.5, 0, 11.1, 3, 0, -1);
    Yard.put(23, -25.1, 3, -11.1, -8.9, 3.95, -10.85); Yard.put(23, -25.1, 3, -10.85, -24.85, 3.95, -0.9); Yard.put(23, -9.15, 3, -10.85, -8.9, 3.95, -3.8); Yard.put(23, -9.15, 3, -1.8, -8.9, 3.95, -0.9); Yard.put(23, -24.85, 3, -1.15, -15, 3.95, -0.9); Yard.put(23, -12.9, 3, -1.15, -9.15, 3.95, -0.9);
    Yard.put(23, -25.1, 3, 1.9, -24.85, 3.95, 11.1); Yard.put(23, -24.85, 3, 1.9, -15, 3.95, 2.15); Yard.put(23, -12.9, 3, 1.9, -11.9, 3.95, 2.15); Yard.put(23, -12.15, 3, 2.15, -11.9, 3.95, 11.1); Yard.put(23, -24.85, 3, 10.85, -19.6, 3.95, 11.1); Yard.put(23, -17.4, 3, 10.85, -12.15, 3.95, 11.1); Yard.put(9, -15, 3, -0.9, -14.92, 3.95, 1.9); Yard.put(9, -12.98, 3, -0.9, -12.9, 3.95, 1.9); Yard.put(9, -7.28, 3, -3.8, -7.2, 3.95, -1.8); Yard.put(9, -8.9, 3, -3.8, -7.2, 3.95, -3.72);
    Yard.put(5, -21.6, 3, -7, -20.2, 3.95, -5.6); Yard.put(5, -19, 3, 5, -17.6, 3.95, 6.4);
    /* inside */ Yard.put(21, -14.4, 0, -7.4, -11.6, 0.95, -6.4); Yard.put(22, -23.4, 0, -8.6, -21.5, 1.35, -4.2); Yard.put(21, -20.6, 0, 6, -17.6, 0.8, 7.2); Yard.put(21, -15.4, 0, 9.4, -12.6, 0.95, 10.4); Yard.put(21, -24.4, 0, 2.6, -23.4, 0.95, 4.6);
    /* the drive, the gardens, and the kennels */ Yard.put(18, -21, 0, -20, -16, 2.4, -17.8); Yard.put(25, -30, 0, -7, -28.4, 0.95, -2.4); Yard.put(25, -8, 0, -15.6, -5, 0.95, -14.6); Yard.put(25, -30.6, 0, -16.6, -27, 0.95, -15.6); Yard.put(25, -29, 0, 3.4, -28, 0.95, 7);
    for (let i: i32 = 0; i < 3; i++) Yard.put(26, -24.4 + i * 4, 0, 18.6, -22.8 + i * 4, 1.15, 20.2); Yard.put(19, -26, 0, 14.4, -21, 0.95, 15); Yard.put(19, -18, 0, 14.4, -13, 0.95, 15);
    /* round the dry pool */ Yard.put(25, -9.5, 0, 13, -1.6, 0.95, 13.6); Yard.put(25, -9.5, 0, 19.4, -1.6, 0.95, 20); Yard.put(25, -9.5, 0, 13.6, -8.9, 0.95, 15.6); Yard.put(25, -9.5, 0, 17.4, -8.9, 0.95, 19.4); Yard.put(10, -6.6, 0, 8.4, -6.2, 2.8, 8.8); Yard.put(10, -6.6, 0, -9.8, -6.2, 2.8, -9.4);
    /* himself, twice life size, and a fountain nobody has filled */ Yard.twin = 0; Yard.tone = 0; Yard.put(25, -1.8, 0, -20.3, 1.8, 0.95, -16.7); Yard.put(24, -0.5, 0.95, -19, 0.5, 4.4, -18); Yard.put(25, -2.6, 0, -4.1, 2.6, 0.7, 1.1); Yard.put(24, -0.55, 0.7, -2.05, 0.55, 2.6, -0.95); Yard.put(21, -1.4, 0, 15.6, 1.4, 0.8, 17.2);
  }
  /** nothing solid between two points */
  static clear(a: Vec3, b: Vec3): boolean { return Yard.way(a, b) > 0.985; }
  /** how much of the way from a to b is clear */
  static way(a: Vec3, b: Vec3): number {
    if (Grid.wide) return Grid.way(a, b); const d = b.sub(a); let best = 1;
    for (const w of Block.findAll()) {
      if (w.thin || w.ajar) continue; let t0 = 0; let t1 = best; let out = false; const p: Vec3 = w.lo; const q: Vec3 = w.hi;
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
/** What changes about the ways while a match runs. Never in Grid itself: whatever is written there makes every phone copy the whole map, once for each time it works a moment out. */
export class Tide extends Simulated { /** only inside the house: the living do not climb out of windows */ static indoors = false; /** only a part of the place is open */ static fenced = false; static fx0 = 0; static fz0 = 0; static fx1 = 0; static fz1 = 0; static flow: i32[] = []; static queue: i32[] = []; }
/** Where a bot can walk: a net of points a metre apart, on every floor there is. Each point knows its neighbours, and whether getting there takes a step, a jump or a drop. */
export class Grid extends Simulated {
  static built: i32 = -1; static w: i32 = 0; static d: i32 = 0; static x0 = 0; static z0 = 0; /** the first point of each cell, and from there the next one up */ static first: i32[] = []; static next: i32[] = [];
  static px: number[] = []; static py: number[] = []; static pz: number[] = []; /** eight ways out of every point: nothing, or the other point times four plus one, plus how (0 walk, 1 jump, 2 drop) */ static link: i32[] = [];
  /** every point that is not on the ground, and not just a crate */ static high: i32[] = []; /** every point somebody can really get to, and the ones of those on the ground */ static good: i32[] = []; static low: i32[] = []; /** ladders and slides */ static wayA: i32[] = []; static wayB: i32[] = []; static size: i32 = 0;
  /** the boxes again, sorted into squares of four metres, so that nobody has to look through all of them */ static bin: i32[] = []; static binAt: i32[] = []; static bw: i32 = 0; static bd: i32 = 0; static l0: number[] = []; static l1: number[] = []; static l2: number[] = []; static h0: number[] = []; static h1: number[] = []; static h2: number[] = [];
  /** a place too big for a point every metre: then the net is worked out beforehand, with a point or more in every square of three metres, and all that is solid is in the lists here */ static wide = false; static side: i32 = 1; static thin: i32[] = [];
  static vast(): void {
    Grid.hills();
    Grid.thin.length = 0; Grid.l0.length = 0; Grid.l1.length = 0; Grid.l2.length = 0; Grid.h0.length = 0; Grid.h1.length = 0; Grid.h2.length = 0; Grid.bin.length = 0; Grid.binAt.length = 0;
    for (let p: i32 = 0; p < Vale.boxs; p++) { const B = Vale.box(p); for (let i: i32 = 0; i + 6 < B.length; i += 7) { Grid.l0.push(B[i] / 100 - 1.5); Grid.l1.push(B[i + 1] / 100); Grid.l2.push(B[i + 2] / 100 - 4.5); Grid.h0.push(B[i + 3] / 100 - 1.5); Grid.h1.push(B[i + 4] / 100); Grid.h2.push(B[i + 5] / 100 - 4.5); Grid.thin.push(B[i + 6] === 31 ? 1 : 0); } }
    /* the spruces on the hills: in the lists like everything else, so that bullets and eyes stop there, but no bodies of their own. `trunk` says from which number on */ Grid.trunk = Grid.l0.length; for (let p: i32 = 0; p < Vale.trees; p++) { const T = Vale.tree(p); for (let i: i32 = 0; i < T.length; i++) { const v: i32 = T[i]; const x = Math.floor(v / 2048) / 4 - 221.5; const z = (v % 2048) / 4 - 140.5; const y = Grid.land(x, z); Grid.l0.push(x - 0.2); Grid.l1.push(y - 0.5); Grid.l2.push(z - 0.2); Grid.h0.push(x + 0.2); Grid.h1.push(y + 5); Grid.h2.push(z + 0.2); Grid.thin.push(0); } }
    /* which of them stand in which square: counted first, then written down */ Grid.bw = Math.floor(Yard.hx / 2) + 3; Grid.bd = Math.floor(Yard.hz / 2) + 3; const many: i32[] = []; const m: i32 = Grid.bw * Grid.bd; for (let i: i32 = 0; i < m; i++) many.push(0); const n: i32 = Grid.l0.length;
    for (let t: i32 = 0; t < 2; t++) {
      if (t === 1) { let s: i32 = 0; for (let i: i32 = 0; i < m; i++) { Grid.binAt.push(s); s += many[i]; many[i] = 0; } Grid.binAt.push(s); for (let i: i32 = 0; i < s; i++) Grid.bin.push(0); }
      for (let i: i32 = 0; i < n; i++) { const a0: i32 = Math.max(0, Math.floor((Grid.l0[i] - 0.5 - Grid.x0 + 4) / 4)); const a1: i32 = Math.min(Grid.bw - 1, Math.floor((Grid.h0[i] + 0.5 - Grid.x0 + 4) / 4)); const b0: i32 = Math.max(0, Math.floor((Grid.l2[i] - 0.5 - Grid.z0 + 4) / 4)); const b1: i32 = Math.min(Grid.bd - 1, Math.floor((Grid.h2[i] + 0.5 - Grid.z0 + 4) / 4)); for (let b: i32 = b0; b <= b1; b++) for (let a: i32 = a0; a <= a1; a++) { const q: i32 = b * Grid.bw + a; if (t === 1) Grid.bin[Grid.binAt[q] + many[q]] = i; many[q] += 1; } }
    }
    Grid.side = 3; Grid.w = 147; Grid.d = 91; for (let i: i32 = 0; i < Grid.w * Grid.d; i++) Grid.first.push(-1);
    for (let p: i32 = 0; p < Vale.points; p++) { const P = Vale.point(p); for (let i: i32 = 0; i < P.length; i++) { const v: i32 = P[i]; const z: i32 = v % 2048; const u: i32 = Math.floor(v / 2048); const x: i32 = u % 2048; const h: i32 = Math.floor(u / 2048); const id: i32 = Grid.px.length; const X = Grid.x0 + x * 0.25 + 0.125; const Z = Grid.z0 + z * 0.25 + 0.125; Grid.px.push(X); Grid.py.push(h / 10 - 8); Grid.pz.push(Z); const c: i32 = Grid.spot(X, Z); Grid.next.push(Grid.first[c]); Grid.first[c] = id; for (let k: i32 = 0; k < 8; k++) Grid.link.push(0); } }
    Grid.size = Grid.px.length; let at: i32 = 0; let left: i32 = -1; for (let p: i32 = 0; p < Vale.ways; p++) { const W = Vale.way(p); for (let i: i32 = 0; i < W.length; i++) { if (left < 0) { left = W[i]; if (left === 0) { at += 1; left = -1; } continue; } const to: i32 = at + W[i]; Grid.pair(at, to); left -= 1; if (left === 0) { at += 1; left = -1; } } }
    for (const r of Rung.findAll()) { const a = Grid.near(r.at.x - r.dx * 0.6, r.at.y, r.at.z - r.dz * 0.6); const b = Grid.near(r.at.x + r.dx * 0.7, r.top, r.at.z + r.dz * 0.7); if (a >= 0 && b >= 0) { Grid.wayA.push(a); Grid.wayB.push(b); /* and down again: over the edge, right where the ladder is */ Grid.wayA.push(b); Grid.wayB.push(a); } }
    Grid.flood();
  }
  static spot(x: number, z: number): i32 { const a: i32 = Math.floor((x - Grid.x0) / 3); const b: i32 = Math.floor((z - Grid.z0) / 3); return Math.max(0, Math.min(Grid.d - 1, b)) * Grid.w + Math.max(0, Math.min(Grid.w - 1, a)); }
  static pair(a: i32, b: i32): void { for (let i: i32 = 0; i < 2; i++) { const u: i32 = i === 0 ? a : b; const v: i32 = i === 0 ? b : a; for (let k: i32 = 0; k < 8; k++) if (Grid.link[u * 8 + k] === 0) { Grid.link[u * 8 + k] = v * 4 + 1; break; } } }
  /** how much of the way from a to b is clear, asking only the squares it goes through */
  /** the banks between the open places: how high the ground is, every two metres, in fiftieths of a metre, and the highest of it in every square of eight */ static hg: i32[] = []; static hc: i32[] = [];
  static hills(): void { Grid.hg.length = 0; Grid.hc.length = 0; const n: i32 = 221 * 137; for (let p: i32 = 0; p < Vale.hgts; p++) { const H = Vale.hgt(p); for (let i: i32 = 0; i < H.length; i++) { const v: i32 = H[i]; Grid.hg.push(Math.floor(v / 2048)); if (Grid.hg.length < n) Grid.hg.push(v % 2048); } } for (let b: i32 = 0; b < 35; b++) for (let a: i32 = 0; a < 56; a++) { let top: i32 = 0; for (let j: i32 = b * 4; j <= Math.min(136, b * 4 + 4); j++) for (let i: i32 = a * 4; i <= Math.min(220, a * 4 + 4); i++) top = Math.max(top, Grid.hg[j * 221 + i]); Grid.hc.push(top); } }
  static land(x: number, z: number): number { if (Grid.hg.length === 0) return 0; const fx = Math.max(0, Math.min(219.999, (x + 221.5) / 2)); const fz = Math.max(0, Math.min(135.999, (z + 140.5) / 2)); const i: i32 = Math.floor(fx); const j: i32 = Math.floor(fz); if (Grid.hc[Math.floor(j / 4) * 56 + Math.floor(i / 4)] === 0) return 0; const u = fx - i; const v = fz - j; const k: i32 = j * 221 + i; const a: number = Grid.hg[k]; const b: number = Grid.hg[k + 1]; const c: number = Grid.hg[k + 221]; const d: number = Grid.hg[k + 222]; return (u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d)) / 50; }
  /** a line that goes into a bank ends there */ static dug(a: Vec3, d: Vec3, best: number): number { const l = Math.sqrt(d.x * d.x + d.z * d.z); const n: i32 = Math.ceil(l * best / 1.2); let t0 = 0; for (let i: i32 = 1; i <= n; i++) { const t = Math.min(best, i * 1.2 / l); const y = a.y + d.y * t; if (y < 18.5) { const h = Grid.land(a.x + d.x * t, a.z + d.z * t); if (h > 0.05 && y < h) return t0; } t0 = t; } return best; }
  static way(a: Vec3, b: Vec3): number {
    const d = b.sub(a); let best = 1; if (Grid.binAt.length === 0) return 1; if (Grid.hg.length > 0) best = Grid.dug(a, d, 1); let cx: i32 = Math.floor((a.x - Grid.x0 + 4) / 4); let cz: i32 = Math.floor((a.z - Grid.z0 + 4) / 4); const sx: i32 = d.x > 0 ? 1 : -1; const sz: i32 = d.z > 0 ? 1 : -1; const ax = Math.abs(d.x) < 0.00001 ? 1000 : 4 / Math.abs(d.x); const az = Math.abs(d.z) < 0.00001 ? 1000 : 4 / Math.abs(d.z);
    let tx = Math.abs(d.x) < 0.00001 ? 1000 : ((cx + (sx > 0 ? 1 : 0)) * 4 - 4 + Grid.x0 - a.x) / d.x; let tz = Math.abs(d.z) < 0.00001 ? 1000 : ((cz + (sz > 0 ? 1 : 0)) * 4 - 4 + Grid.z0 - a.z) / d.z; let from = 0;
    while (from < best && cx >= 0 && cz >= 0 && cx < Grid.bw && cz < Grid.bd) {
      const q: i32 = cz * Grid.bw + cx; for (let j: i32 = Grid.binAt[q]; j < Grid.binAt[q + 1]; j++) { const i: i32 = Grid.bin[j]; if (Grid.thin[i] === 1) continue; const t = Grid.meets(i, a, d, best); if (t < best) best = t; }
      if (tx < tz) { from = tx; tx += ax; cx += sx; } else { from = tz; tz += az; cz += sz; }
    }
    return best;
  }
  static meets(i: i32, a: Vec3, d: Vec3, best: number): number {
    let t0 = 0; let t1 = best; if (Math.abs(d.x) < 0.00001) { if (a.x < Grid.l0[i] || a.x > Grid.h0[i]) return 1; } else { const u = (Grid.l0[i] - a.x) / d.x; const v = (Grid.h0[i] - a.x) / d.x; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) return 1; }
    if (Math.abs(d.z) < 0.00001) { if (a.z < Grid.l2[i] || a.z > Grid.h2[i]) return 1; } else { const u = (Grid.l2[i] - a.z) / d.z; const v = (Grid.h2[i] - a.z) / d.z; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) return 1; }
    if (Math.abs(d.y) < 0.00001) { if (a.y < Grid.l1[i] || a.y > Grid.h1[i]) return 1; } else { const u = (Grid.l1[i] - a.y) / d.y; const v = (Grid.h1[i] - a.y) / d.y; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    return t0 < t1 ? t0 : 1;
  }
  /** a straight walk over open floor */
  static walk(ax: number, ay: number, az: number, bx: number, bz: number): boolean { const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)); const n: i32 = Math.ceil(l / 0.4); let y = ay; for (let i: i32 = 1; i <= n; i++) { const t = i / n; const x = ax + (bx - ax) * t; const z = az + (bz - az) * t; const h = Grid.under(x, z, y + 0.34); if (h < y - 0.35 || !Grid.room(x, z, h)) return false; y = h; } return true; }
  static sort(): void {
    Grid.bin.length = 0; Grid.binAt.length = 0; Grid.l0.length = 0; Grid.l1.length = 0; Grid.l2.length = 0; Grid.h0.length = 0; Grid.h1.length = 0; Grid.h2.length = 0; for (const w of Block.findAll()) { if (w.gate > 0) continue; Grid.l0.push(w.lo.x); Grid.l1.push(w.lo.y); Grid.l2.push(w.lo.z); Grid.h0.push(w.hi.x); Grid.h1.push(w.hi.y); Grid.h2.push(w.hi.z); }
    Grid.bw = Math.floor(Yard.hx / 2) + 3; Grid.bd = Math.floor(Yard.hz / 2) + 3; const n: i32 = Grid.l0.length; for (let b: i32 = 0; b < Grid.bd; b++) for (let a: i32 = 0; a < Grid.bw; a++) { Grid.binAt.push(Grid.bin.length); const x = Grid.x0 - 4 + a * 4; const z = Grid.z0 - 4 + b * 4; for (let i: i32 = 0; i < n; i++) if (Grid.h0[i] > x - 0.5 && Grid.l0[i] < x + 4.5 && Grid.h2[i] > z - 0.5 && Grid.l2[i] < z + 4.5) Grid.bin.push(i); } Grid.binAt.push(Grid.bin.length);
  }
  /** the first tree in the lists */ static trunk: i32 = 0; /** round the tree, if somebody walks into one */ static past(x: number, z: number, y: number): Vec3 { const q: i32 = Grid.square(x, z); for (let j: i32 = Grid.binAt[q]; j < Grid.binAt[q + 1]; j++) { const i: i32 = Grid.bin[j]; if (i < Grid.trunk || y > Grid.h1[i] || y < Grid.l1[i] - 1.8) continue; const dx = x - Grid.l0[i] - 0.2; const dz = z - Grid.l2[i] - 0.2; const d = Math.sqrt(dx * dx + dz * dz); if (d < 0.55) { const k = d < 0.01 ? 0 : 0.55 / d; return new Vec3(d < 0.01 ? x + 0.55 : Grid.l0[i] + 0.2 + dx * k, y, Grid.l2[i] + 0.2 + dz * k); } } return new Vec3(x, y, z); }
  static square(x: number, z: number): i32 { const a: i32 = Math.floor((x - Grid.x0 + 4) / 4); const b: i32 = Math.floor((z - Grid.z0 + 4) / 4); return Math.max(0, Math.min(Grid.bd - 1, b)) * Grid.bw + Math.max(0, Math.min(Grid.bw - 1, a)); }
  /** the highest thing to stand on there that is no higher than y */ static under(x: number, z: number, y: number): number { let h = -9; if (Grid.binAt.length === 0) return h; const q: i32 = Grid.square(x, z); for (let j: i32 = Grid.binAt[q]; j < Grid.binAt[q + 1]; j++) { const i: i32 = Grid.bin[j]; const t = Grid.h1[i]; if (t <= y && t > h && x >= Grid.l0[i] && x <= Grid.h0[i] && z >= Grid.l2[i] && z <= Grid.h2[i]) h = t; } if (Grid.wide) { const g = Grid.land(x, z); if (g > 0.02 && g <= y && g > h) h = g; } return h; }
  /** the same, but never less than the ground */ static floor(x: number, z: number, y: number): number { const h = Grid.under(x, z, y); return h < -7 || !Grid.wide && h < 0 ? 0 : h; }
  /** What stands in the way there of somebody whose feet are at y, up to his chest: how high it is, 0 for nothing, 9 for something nobody gets over */
  static bar(x: number, z: number, y: number, r: number): number { let h = 0; if (Grid.binAt.length === 0) return 9; const q: i32 = Grid.square(x, z); for (let j: i32 = Grid.binAt[q]; j < Grid.binAt[q + 1]; j++) { const i: i32 = Grid.bin[j]; const t = Grid.h1[i] - y; const b = Grid.l1[i] - y; if (t < 0.34 || b > 1.95) continue; if (x < Grid.l0[i] - r || x > Grid.h0[i] + r || z < Grid.l2[i] - r || z > Grid.h2[i] + r) continue; h = Math.max(h, b > 1.05 || t > 1.42 ? 9 : t); } const g = Grid.wide ? Grid.land(x, z) - y : 0; return g > 0.6 ? 9 : h; }
  /** room for a person */ static room(x: number, z: number, y: number): boolean { if (Grid.binAt.length === 0) return true; const q: i32 = Grid.square(x, z); for (let j: i32 = Grid.binAt[q]; j < Grid.binAt[q + 1]; j++) { const i: i32 = Grid.bin[j]; if (Grid.h1[i] > y + 0.33 && Grid.l1[i] < y + 1.78) { const dx = x - Math.max(Grid.l0[i], Math.min(Grid.h0[i], x)); const dz = z - Math.max(Grid.l2[i], Math.min(Grid.h2[i], z)); if (dx * dx + dz * dz < 0.109) return false; } } return true; }
  static make(): void {
    Grid.built = Yard.built; Grid.w = Yard.hx * 2; Grid.d = Yard.hz * 2; Grid.x0 = -1.5 - Yard.hx; Grid.z0 = -4.5 - Yard.hz; Grid.first.length = 0; Grid.next.length = 0; Grid.px.length = 0; Grid.py.length = 0; Grid.pz.length = 0; Grid.link.length = 0; Grid.wayA.length = 0; Grid.wayB.length = 0; Grid.high.length = 0; Grid.bars.length = 0; Grid.wide = Yard.map === 8; Grid.hg.length = 0; Grid.hc.length = 0; if (Grid.wide) { Grid.vast(); return; } Grid.side = 1; Grid.sort();
    for (let c: i32 = 0; c < Grid.w * Grid.d; c++) {
      const x = Grid.x0 + c % Grid.w + 0.5; const z = Grid.z0 + Math.floor(c / Grid.w) + 0.5; Grid.first.push(-1); let y = 30; let last: i32 = -1;
      for (let k: i32 = 0; k < 6; k++) { const h = Grid.under(x, z, y); if (h < -0.5) break; y = h - 0.4; if (!Grid.room(x, z, h)) continue; const id: i32 = Grid.px.length; Grid.px.push(x); Grid.py.push(h); Grid.pz.push(z); Grid.next.push(-1); if (last < 0) Grid.first[c] = id; else Grid.next[last] = id; last = id; }
    }
    Grid.size = Grid.px.length;
    for (let i: i32 = 0; i < Grid.size; i++) for (let k: i32 = 0; k < 8; k++) Grid.link.push(Grid.join(i, k));
    /* no cutting of corners */
    for (let i: i32 = 0; i < Grid.size; i++) for (let k: i32 = 1; k < 8; k += 2) if (Grid.link[i * 8 + k] % 4 !== 1 || Grid.link[i * 8 + k - 1] % 4 !== 1 || Grid.link[i * 8 + (k + 1) % 8] % 4 !== 1) Grid.link[i * 8 + k] = 0;
    for (const b of Block.findAll()) if (b.gate > 0 && b.tone < 4) Grid.thread(b);
    for (const r of Rung.findAll()) { const a = Grid.near(r.at.x - r.dx * 0.6, r.at.y, r.at.z - r.dz * 0.6); const b = Grid.near(r.at.x + r.dx * 0.7, r.top, r.at.z + r.dz * 0.7); if (a >= 0 && b >= 0) { Grid.wayA.push(a); Grid.wayB.push(b); } }
    for (const s of Slide.findAll()) { const a = Grid.near(s.from.x - 0.8, s.from.y - 0.9, s.from.z - 0.8); const b = Grid.near(s.to.x, 0, s.to.z); if (a >= 0 && b >= 0) { Grid.wayA.push(a); Grid.wayB.push(b); } }
    Grid.flood();
  }
  /** a door is narrower than the net is fine: three points of its own, one before it, one in it, one behind it */
  static thread(b: Block): void {
    const x = (b.lo.x + b.hi.x) * 0.5; const z = (b.lo.z + b.hi.z) * 0.5; const dx = b.long ? 0 : 1; const dz = b.long ? 1 : 0; const a = Grid.near(x - dx * 1.3, 0, z - dz * 1.3); const c = Grid.near(x + dx * 1.3, 0, z + dz * 1.3); if (a < 0 || c < 0 || a === c || Grid.py[a] > 0.5 || Grid.py[c] > 0.5) return; const n: i32 = Grid.size;
    for (let i: i32 = -1; i < 2; i++) { Grid.px.push(x + dx * i * 0.75); Grid.py.push(0); Grid.pz.push(z + dz * i * 0.75); Grid.next.push(-1); for (let k: i32 = 0; k < 8; k++) Grid.link.push(0); } Grid.size += 3;
    Grid.tie(a, n); Grid.tie(n, n + 1); Grid.tie(n + 1, n + 2); Grid.tie(n + 2, c);
  }
  static tie(a: i32, b: i32): void { for (let i: i32 = 0; i < 2; i++) { const u: i32 = i === 0 ? a : b; const v: i32 = i === 0 ? b : a; for (let k: i32 = 0; k < 8; k++) if (Grid.link[u * 8 + k] === 0) { Grid.link[u * 8 + k] = v * 4; break; } } }
  /** points nobody gets through just now, because a door is shut there */ static bars: i32[] = []; /** only inside the house: the living do not climb out of windows */ static out(k: i32): boolean { return Grid.px[k] < -28.5 || Grid.px[k] > 25.5 || Grid.pz[k] < -24.5 || Grid.pz[k] > 16.5; }
  static shut(): void { Grid.bars.length = 0; for (let i: i32 = 0; i < Grid.size; i++) Grid.bars.push(0); for (const b of Block.findAll()) if (b.gate > 0 && b.tone > 4 && b.lock > 0) for (let i: i32 = 0; i < Grid.size; i++) if (Grid.py[i] < b.hi.y - 0.2 && Grid.px[i] > b.lo.x - 0.55 && Grid.px[i] < b.hi.x + 0.55 && Grid.pz[i] > b.lo.z - 0.55 && Grid.pz[i] < b.hi.z + 0.55) Grid.bars[i] = 1; }
  /** how far every point is from the nearest of the living: the dead only have to walk downhill. Inside first, then out through the windows that lead there. */
  static spread(starts: i32[]): void {
    if (Tide.flow.length !== Grid.size) { Tide.flow.length = 0; for (let i: i32 = 0; i < Grid.size; i++) Tide.flow.push(-1); } else for (let i: i32 = 0; i < Grid.size; i++) Tide.flow[i] = -1; Tide.queue.length = 0; for (let i: i32 = 0; i < starts.length; i++) if (starts[i] >= 0) { Tide.flow[starts[i]] = 0; Tide.queue.push(starts[i]); }
    for (let q: i32 = 0; q < Tide.queue.length; q++) { const u: i32 = Tide.queue[q]; const d: i32 = Tide.flow[u] + 1; for (let j: i32 = 0; j < 8; j++) { const k: i32 = j < 4 ? j * 2 : j * 2 - 7; const l: i32 = Grid.link[u * 8 + k]; if (l === 0) continue; const how: i32 = l % 4; const v: i32 = Math.floor((l - how) / 4); if (Tide.flow[v] >= 0 || how === 3 && Grid.py[u] - Grid.py[v] > 1.02 || Grid.bars.length > 0 && Grid.bars[v] === 1) continue; Tide.flow[v] = d; Tide.queue.push(v); } }
  }
  /** only a part of the place is open: its corners, or nothing at all */ 
  static within(k: i32): boolean { return !Tide.fenced || Grid.px[k] > Tide.fx0 && Grid.px[k] < Tide.fx1 && Grid.pz[k] > Tide.fz0 && Grid.pz[k] < Tide.fz1; }
  static fence(on: boolean, x0: number, z0: number, x1: number, z1: number): void { if (!on && !Tide.fenced) return; Tide.fenced = on; Tide.fx0 = x0; Tide.fz0 = z0; Tide.fx1 = x1; Tide.fz1 = z1; Grid.high.length = 0; if (!on) { Grid.flood(); return; }
    /* the biggest piece of it that hangs together */ const seen: i32[] = []; for (let i: i32 = 0; i < Grid.size; i++) seen.push(0); let best: i32 = -1; let most: i32 = 0; for (let i: i32 = 0; i < Grid.size; i++) { if (seen[i] !== 0 || !Grid.within(i) || Grid.py[i] > 0.5) continue; const list: i32[] = [i]; seen[i] = 1; for (let q: i32 = 0; q < list.length; q++) { const u: i32 = list[q]; for (let k: i32 = 0; k < 8; k++) { const l: i32 = Grid.link[u * 8 + k]; if (l === 0) continue; const v: i32 = Math.floor((l - l % 4) / 4); if (seen[v] === 0 && Grid.within(v)) { seen[v] = 1; list.push(v); } } } if (list.length > most) { most = list.length; best = i; } }
    if (best < 0) { Tide.fenced = false; Grid.flood(); return; } Grid.good.length = 0; Grid.low.length = 0; const mark: i32[] = []; for (let i: i32 = 0; i < Grid.size; i++) mark.push(0); Grid.good.push(best); mark[best] = 1; for (let q: i32 = 0; q < Grid.good.length; q++) { const u: i32 = Grid.good[q]; if (Grid.py[u] < 0.5) Grid.low.push(u); for (let k: i32 = 0; k < 8; k++) { const l: i32 = Grid.link[u * 8 + k]; if (l === 0) continue; const v: i32 = Math.floor((l - l % 4) / 4); if (mark[v] === 0 && Grid.within(v)) { mark[v] = 1; Grid.good.push(v); } } }
  }
  /** starting from the first base, wherever one can walk */
  static flood(): void {
    Grid.good.length = 0; Grid.low.length = 0; const seen: i32[] = []; for (let i: i32 = 0; i < Grid.size; i++) seen.push(0); const s: i32 = Grid.near(Yard.ax, 0, Yard.az); if (s < 0) return; Grid.good.push(s); seen[s] = 1;
    for (let q: i32 = 0; q < Grid.good.length; q++) { const u: i32 = Grid.good[q]; /* a hill is not a place to sit on and wait: only roofs, decks and perches are */ if (Grid.py[u] > 2.7 && (!Grid.wide || Grid.land(Grid.px[u], Grid.pz[u]) < 0.05)) Grid.high.push(u); else if (Grid.py[u] < 0.5) Grid.low.push(u); for (let k: i32 = 0; k < 8 + Grid.wayA.length; k++) { let v: i32 = -1; if (k < 8) { const l: i32 = Grid.link[u * 8 + k]; const how: i32 = l % 4; if (l !== 0) v = Math.floor((l - how) / 4); } else if (Grid.wayA[k - 8] === u) v = Grid.wayB[k - 8]; if (v >= 0 && seen[v] === 0) { seen[v] = 1; Grid.good.push(v); } } }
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
      if (!ok && k % 2 === 0 && Math.abs(t - y) < 0.3 && Grid.room(x + ax * 0.25, z + az * 0.25, y + 0.8) && Grid.room(x + ax * 0.5, z + az * 0.5, y + 0.8) && Grid.room(x + ax * 0.75, z + az * 0.75, y + 0.8)) /* over a sill or a low wall */ return to * 4 + 2;
      if (k % 2 === 0 && best === 0) { if (t > y + 0.33 && t < y + 1.02 && Grid.room(x + ax * 0.3, z + az * 0.3, t)) best = to * 4 + 2; else if (t < y - 0.35 && Grid.under(x + ax, z + az, y + 0.1) < t + 0.06 && Grid.room(x + ax * 0.35, z + az * 0.35, y) && Grid.room(x + ax * 0.6, z + az * 0.6, y) && Grid.room(x + ax, z + az, y)) best = to * 4 + 3; }
      to = Grid.next[to];
    }
    return best;
  }
  /** the point nearest to a place, on that floor */
  static near(x: number, y: number, z: number): i32 {
    if (Grid.wide) { const cx: i32 = Math.floor((x - Grid.x0) / 3); const cz: i32 = Math.floor((z - Grid.z0) / 3); let best: i32 = -1; let far = 99; let any: i32 = -1; let most = 99; for (let j: i32 = -2; j <= 2; j++) for (let i: i32 = -2; i <= 2; i++) { const a = cx + i; const b = cz + j; if (a < 0 || b < 0 || a >= Grid.w || b >= Grid.d) continue; let k: i32 = Grid.first[b * Grid.w + a]; while (k >= 0) { const e = Math.abs(Grid.py[k] - y) * 3 + Math.abs(Grid.px[k] - x) + Math.abs(Grid.pz[k] - z); if (e < most) { most = e; any = k; } /* not one behind a wall, if there is another */ if (e < far && e < 7 && (e < 0.6 || Grid.walk(Grid.px[k], Grid.py[k], Grid.pz[k], x, z))) { far = e; best = k; } k = Grid.next[k]; } } return best >= 0 ? best : any; }
    const cx: i32 = Math.floor(x - Grid.x0); const cz: i32 = Math.floor(z - Grid.z0); let best: i32 = -1; let far = 99;
    for (let r: i32 = 0; r < 3; r++) { for (let j: i32 = -r; j <= r; j++) for (let i: i32 = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = cx + i; const b = cz + j; if (a < 0 || b < 0 || a >= Grid.w || b >= Grid.d) continue; let k: i32 = Grid.first[b * Grid.w + a]; while (k >= 0) { const e = Math.abs(Grid.py[k] - y) * 3 + Math.abs(Grid.px[k] - x) + Math.abs(Grid.pz[k] - z); if (e < far) { far = e; best = k; } k = Grid.next[k]; } } if (best >= 0 && far < 3) return best; }
    return best;
  }
  /** can he stand here, on this floor? */ static on(x: number, y: number, z: number): boolean { if (Grid.wide) { const h = Grid.under(x, z, y + 0.5); return h > y - 0.5 && Grid.room(x, z, h); } const cx: i32 = Math.floor(x - Grid.x0); const cz: i32 = Math.floor(z - Grid.z0); if (cx < 0 || cz < 0 || cx >= Grid.w || cz >= Grid.d) return false; let k: i32 = Grid.first[cz * Grid.w + cx]; while (k >= 0) { if (Math.abs(Grid.py[k] - y) < 0.5) return true; k = Grid.next[k]; } return false; }
  /** a straight walk from one place to another without leaving the floor */
  static flat(ax: number, ay: number, az: number, bx: number, bz: number): boolean {
    if (Grid.wide) return Grid.walk(ax, Math.max(-9, Grid.under(ax, az, ay + 0.4)), az, bx, bz);
    let u: i32 = Grid.near(ax, ay, az); if (u < 0) return false; const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)); const n: i32 = Math.ceil(l / 0.3);
    for (let i: i32 = 1; i <= n; i++) { const t = i / n; const cx: i32 = Math.floor(ax + (bx - ax) * t - Grid.x0); const cz: i32 = Math.floor(az + (bz - az) * t - Grid.z0); const ux: i32 = Math.floor(Grid.px[u] - Grid.x0); const uz: i32 = Math.floor(Grid.pz[u] - Grid.z0); const dx: i32 = cx - ux; const dz: i32 = cz - uz; if (dx === 0 && dz === 0) continue; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) return false; let k: i32 = -1; for (let q: i32 = 0; q < 8; q++) if (Grid.wx(q) === dx && Grid.wz(q) === dz) k = q; const w: i32 = Grid.link[u * 8 + k]; if (w % 4 !== 1) return false; u = Math.floor((w - 1) / 4); }
    return true;
  }
  /** a place somewhere about here, in a square so wide. The dice are rolled first: with a roll inside the question itself the compiler copies the whole map, to be on the safe side */ static by(x: number, y: number, z: number, w: number): i32 { const a = x + Math.random() * w - w / 2; const b = z + Math.random() * w - w / 2; return Grid.near(a, y, b); }
  /** a place as a point, so far above the ground */ static spotAt(k: i32, up: number): Vec3 { const x = Grid.px[k]; const y = Grid.py[k] + up; const z = Grid.pz[k]; return new Vec3(x, y, z); }
  /** the way from one point to another, last point first. Places near `shun` cost more, and every walker has lanes of his own he likes better. */
  static route(from: i32, to: i32, shun: Vec3, fear: number, taste: i32): i32[] {
    const out: i32[] = []; if (from < 0 || to < 0 || from === to) return out; const cost: number[] = []; const came: i32[] = []; for (let i: i32 = 0; i < Grid.size; i++) { cost.push(1000000); came.push(-1); }
    /* a heap of points, the most promising one on top */ const heap: i32[] = [from]; const rank: number[] = [0]; cost[from] = 0; const gx = Grid.px[to]; const gy = Grid.py[to]; const gz = Grid.pz[to]; let found = false; let left: i32 = Grid.wide ? 14000 : 6000;
    while (heap.length > 0 && left > 0) {
      left -= 1; const u: i32 = heap[0]; const ru = rank[0]; const e: i32 = heap[heap.length - 1]; const re = rank[rank.length - 1]; heap.pop(); rank.pop(); const n: i32 = heap.length;
      if (n > 0) { let i: i32 = 0; while (true) { let c: i32 = i * 2 + 1; if (c >= n) break; if (c + 1 < n && rank[c + 1] < rank[c]) c += 1; if (rank[c] >= re) break; heap[i] = heap[c]; rank[i] = rank[c]; i = c; } heap[i] = e; rank[i] = re; }
      if (u === to) { found = true; break; } const hu = (Math.abs(Grid.px[u] - gx) + Math.abs(Grid.pz[u] - gz)) * 0.72 + Math.abs(Grid.py[u] - gy); if (ru > cost[u] + hu + 0.01) continue;
      for (let k: i32 = 0; k < 8 + Grid.wayA.length; k++) {
        let v: i32 = -1; let c = 1; if (k < 8) { const l: i32 = Grid.link[u * 8 + k]; if (l === 0) continue; v = Math.floor(l / 4); const how: i32 = l % 4; c = k % 2 === 0 ? 1 : 1.414; if (how === 2) { c = 2.6; v = Math.floor((l - 2) / 4); } else if (how === 3) { c = 1.8; v = Math.floor((l - 3) / 4); } else if (how === 0) { c = 1; v = Math.floor(l / 4); } else v = Math.floor((l - 1) / 4); if (Grid.wide) { const ex = Grid.px[v] - Grid.px[u]; const ez = Grid.pz[v] - Grid.pz[u]; c = Math.sqrt(ex * ex + ez * ez); } } else { if (Grid.wayA[k - 8] !== u) continue; v = Grid.wayB[k - 8]; c = 4; }
        if (Tide.fenced && !Grid.within(v) || Grid.bars.length > 0 && Grid.bars[v] === 1 || Tide.indoors && Grid.out(v)) continue; const la: i32 = Math.floor(Grid.px[v] / 5 + 50); const lb: i32 = Math.floor(Grid.pz[v] / 5 + 50); const lane: i32 = (la * 7 + lb * 13 + taste * 31) % 11; c *= 1 + lane * 0.07; if (fear > 0) { const dx = Grid.px[v] - shun.x; const dz = Grid.pz[v] - shun.z; const q = Math.sqrt(dx * dx + dz * dz); if (q < 11) c += fear * (11 - q) * 0.25; }
        const g = cost[u] + c; if (g < cost[v] - 0.001) { cost[v] = g; came[v] = u; const f = g + (Math.abs(Grid.px[v] - gx) + Math.abs(Grid.pz[v] - gz)) * 0.72 + Math.abs(Grid.py[v] - gy); heap.push(v); rank.push(f); let i: i32 = heap.length - 1; while (i > 0) { const q: i32 = Math.floor((i - 1) / 2); if (rank[q] <= f) break; heap[i] = heap[q]; rank[i] = rank[q]; i = q; } heap[i] = v; rank[i] = f; }
      }
    }
    if (found) { let at: i32 = to; while (at >= 0 && at !== from && out.length < 420) { out.push(at); at = came[at]; } } return out;
  }
}
