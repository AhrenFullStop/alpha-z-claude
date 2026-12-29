import { Events, Input, Physics3D, Simulated, Vec2, Vec3, absolute, after, command, defineEntity, on, simulate, withOwnership, type Sender, type i32 } from '@purrnet/cheetah';
// The match itself. Everything in here runs the same on every phone, thirty times a second, and nothing in here knows about pictures or sound.
/** What one player's hands are doing. Shots, jumps and reloads are counted, not flagged: when a message is late, the next one still says it all. */
export class Pad extends Input {
  move = Vec2.zero; @absolute yaw = 0; @absolute pitch = 0; @absolute run = false; @absolute low = false; @absolute aim = false;
  @absolute jumps: i32 = 0; @absolute shots: i32 = 0; @absolute loads: i32 = 0;
  /** whom the last shot hit on the shooter's own screen, and where */ @absolute who: i32 = 0; @absolute at = Vec3.zero;
}
export const MAG = 12; export const TALL = 1.8; export const EYE = 1.55; export const LOWEYE = 1.0; export const BACK = 90; export const RELOAD = 43;
/** what stands in the yard. 0 wall, 1 container, 2 side of an open one, 3 roof, 4 barrier, 5 crate, 6 floor */
export class Block extends Simulated { kind: i32 = 0; lo = Vec3.zero; hi = Vec3.zero; long = false; }
export const Wall = defineEntity({ block: Block, body: new Physics3D.Body({ type: 'static' }), box: new Physics3D.BoxCollider({ size: new Vec3(1, 1, 1) }) });
export class Yard extends Simulated {
  static next: i32 = 1; static tick: i32 = 0;
  static put(kind: i32, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    Wall.spawn({ block: { kind, lo: new Vec3(x0, y0, z0), hi: new Vec3(x1, y1, z1), long: x1 - x0 > z1 - z0 }, body: { position: new Vec3((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5) }, box: { size: new Vec3(x1 - x0, y1 - y0, z1 - z0) } });
  }
  /** one container, by its middle */
  static box(x: number, z: number, long: boolean, open: boolean): void {
    const a = long ? 3.05 : 1.22; const b = long ? 1.22 : 3.05;
    if (!open) { Yard.put(1, x - a, 0, z - b, x + a, 2.6, z + b); return; }
    if (long) { Yard.put(2, x - a, 0, z - b, x + a, 2.6, z - b + 0.1); Yard.put(2, x - a, 0, z + b - 0.1, x + a, 2.6, z + b); }
    else { Yard.put(2, x - a, 0, z - b, x - a + 0.1, 2.6, z + b); Yard.put(2, x + a - 0.1, 0, z - b, x + a, 2.6, z + b); }
    Yard.put(3, x - a, 2.5, z - b, x + a, 2.6, z + b);
  }
  /** Lock-up Nine: a square with four smaller squares inside it. Its middle is at -1.5, -4.5 */
  @on(Events.Started) static start() {
    const X = -1.5; const Z = -4.5; const E = 14;
    Yard.put(6, X - 30, -1, Z - 30, X + 30, 0, Z + 30);
    Yard.put(0, X - E - 0.4, 0, Z - E - 0.4, X + E + 0.4, 4, Z - E); Yard.put(0, X - E - 0.4, 0, Z + E, X + E + 0.4, 4, Z + E + 0.4);
    Yard.put(0, X - E - 0.4, 0, Z - E, X - E, 4, Z + E); Yard.put(0, X + E, 0, Z - E, X + E + 0.4, 4, Z + E);
    Yard.box(X - 5.5, Z - 7.25, true, false); Yard.box(X - 5.5, Z - 3.75, true, true);
    Yard.box(X + 3.75, Z - 5.5, false, false); Yard.box(X + 7.25, Z - 5.5, false, false);
    Yard.box(X - 7.25, Z + 5.5, false, false); Yard.box(X - 3.75, Z + 5.5, false, false);
    Yard.box(X + 5.5, Z + 3.75, true, true); Yard.box(X + 5.5, Z + 7.25, true, false);
    for (let s: i32 = -1; s < 2; s += 2) {
      Yard.put(4, X - 0.35, 0, Z + s * 11 - 1.6, X + 0.35, 0.95, Z + s * 11 + 1.6); Yard.put(4, X + s * 11 - 1.6, 0, Z - 0.35, X + s * 11 + 1.6, 0.95, Z + 0.35);
      Yard.put(5, X + s * 12.6 - 0.5, 0, Z - s * 12.6 - 0.5, X + s * 12.6 + 0.5, 0.95, Z - s * 12.6 + 0.5);
    }
    Yard.put(5, X - 0.8, 0, Z - 0.8, X + 0.8, 0.95, Z + 0.8);
    Desk.spawn({});
  }
  @simulate static count() { Yard.tick += 1; }
  /** nothing solid between two points */
  static clear(a: Vec3, b: Vec3): boolean {
    const d = b.sub(a);
    for (const w of Block.findAll()) {
      let t0 = 0; let t1 = 0.985; let out = false;
      const p: Vec3 = w.lo; const q: Vec3 = w.hi;
      if (Math.abs(d.x) < 0.00001) { if (a.x < p.x || a.x > q.x) out = true; } else { const u = (p.x - a.x) / d.x; const v = (q.x - a.x) / d.x; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (Math.abs(d.y) < 0.00001) { if (a.y < p.y || a.y > q.y) out = true; } else { const u = (p.y - a.y) / d.y; const v = (q.y - a.y) / d.y; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (Math.abs(d.z) < 0.00001) { if (a.z < p.z || a.z > q.z) out = true; } else { const u = (p.z - a.z) / d.z; const v = (q.z - a.z) / d.z; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (!out && t0 < t1) return false;
    }
    return true;
  }
  /** a place to come back to: the one furthest from anybody who could be waiting there */
  static place(): Vec3 {
    let best = new Vec3(-1.5, 0.95, 8); let far = -1;
    for (let i: i32 = 0; i < 12; i++) {
      const a = i * 0.5236 + 0.26; const p = new Vec3(-1.5 + Math.max(-12.4, Math.min(12.4, Math.sin(a) * 17)), 0.95, -4.5 + Math.max(-12.4, Math.min(12.4, Math.cos(a) * 17)));
      let near = 99 + Math.random();
      for (const f of Fighter.findAll()) if (f.out === 0) near = Math.min(near, (f.bot ? 6 : 0) + f.position.distance(p));
      if (near > far) { far = near; best = p; }
    }
    return best;
  }
  @on(Events.PlayerJoined) static join(e: Events.PlayerJoined) {
    for (const f of Fighter.findAll()) if (f.owner === e.player) return;
    Yard.next += 1; const p = Yard.place();
    Man.spawn({ fighter: { n: Yard.next, yaw: Math.atan2(-1.5 - p.x, -4.5 - p.z), safe: 60 }, position: p, owner: e.player });
  }
  /** what he had is kept, in case he comes back */
  @on(Events.PlayerLeft) static leave(e: Events.PlayerLeft) {
    for (const f of Fighter.findAll()) if (f.owner === e.player) { if (f.who !== '') Seat.spawn({ who: f.who, kills: f.kills, deaths: f.deaths }); f.destroy(); }
  }
}
/** somebody's score, waiting for them */ export class Seat extends Simulated { who = ''; kills: i32 = 0; deaths: i32 = 0; }
/** where the room is asked for things */
export class Desk extends Simulated {
  @command dummies(n: i32, sender?: Sender) {
    let have: i32 = 0; const want: i32 = Math.max(0, Math.min(50, n));
    for (const f of Fighter.findAll()) if (f.bot) { have += 1; if (have > want) f.destroy(); }
    for (let i: i32 = have; i < want; i++) { Yard.next += 1; Man.spawn({ fighter: { n: Yard.next, bot: true, look: 10 + i % 4, yaw: Math.random() * 6.28 }, position: new Vec3(-14 + Math.random() * 25, 0.95, (i % 3 - 1) * 12 - 4.5) }); }
  }
}
export class Fighter extends Simulated {
  /** his number, for as long as the match lasts */ n: i32 = 0; bot = false; name = ''; who = ''; look: i32 = 0;
  hp: i32 = 100; /** ticks until he is back on his feet */ out: i32 = 0; safe: i32 = 0; calm: i32 = 0; kills: i32 = 0; deaths: i32 = 0; /** in a row, without dying */ run2: i32 = 0;
  yaw = 0; pitch = 0; vx = 0; vz = 0; vy = 0; air = false; low = false; aim = false; run = false;
  jumps: i32 = 0; shots: i32 = 0; loads: i32 = 0; fresh = true;
  clip: i32 = 12; load: i32 = 0; wait: i32 = 0; /** shots that really went off, and where the last one ended: a list, because lists are never blended */ fired: i32 = 0; end: Vec3[] = []; leaps: i32 = 0;
  /** hits taken, who from, and how the last life ended: 1 body, 2 head */ hurts: i32 = 0; by: i32 = 0; how: i32 = 0;
  /** where he was, these last ticks */ trail: Vec3[] = []; turn: i32 = 0; want = 0;
  @command @withOwnership hello(name: string, who: string, look: i32, sender?: Sender) {
    this.name = name.slice(0, 14); this.look = Math.max(0, Math.min(9, look)); if (this.who !== '') return; this.who = who.slice(0, 24);
    for (const s of Seat.findAll()) if (s.who === this.who) { this.kills = s.kills; this.deaths = s.deaths; s.destroy(); }
  }
  @simulate step(pad: Pad, cc: Physics3D.CharacterController) {
    if (this.wait > 0) this.wait -= 1; if (this.safe > 0) this.safe -= 1;
    if (this.out > 0) { this.out -= 1; if (this.out === 0) { cc.enabled = false; this.position = this.back(); cc.enabled = true; this.snap(); } this.jumps = pad.jumps; return; }
    if (this.trail.length < 14) this.trail.push(this.position); else this.trail[Yard.tick % 14] = this.position;
    this.calm += 1; if (this.calm > 135 && this.hp < 100) this.hp = Math.min(100, this.hp + 2);
    let mx = 0; let my = 0; let v = 0;
    if (this.bot) {
      this.turn -= 1; if (this.turn <= 0) { this.turn = 30 + Math.floor(Math.random() * 120); this.want = this.yaw + Math.random() * 4 - 2; this.aim = Math.random() < 0.25; }
      this.yaw += Math.max(-0.12, Math.min(0.12, this.want - this.yaw)); my = 1; v = this.aim ? 0 : 2.4;
    } else {
      /* the first word from his phone only sets the counters */
      if (this.fresh) { this.fresh = false; this.jumps = pad.jumps; this.shots = pad.shots; this.loads = pad.loads; }
      this.yaw = pad.yaw; this.pitch = Math.max(-1.3, Math.min(1.1, pad.pitch)); this.low = pad.low; mx = pad.move.x; my = pad.move.y; const l = Math.sqrt(mx * mx + my * my); if (l > 1) { mx /= l; my /= l; }
      this.run = pad.run && !pad.aim && !this.low && this.load === 0 && my > 0.3 && l > 0.5; this.aim = pad.aim && this.load === 0; v = this.run ? 7.4 : this.low ? 2.1 : this.aim ? 3 : 4.4;
      if (pad.jumps !== this.jumps) { this.jumps = pad.jumps; if (!this.air) { this.vy = 5.3; this.air = true; this.leaps += 1; } }
    }
    const s = Math.sin(this.yaw); const c = Math.cos(this.yaw); const tx = (s * my - c * mx) * v; const tz = (c * my + s * mx) * v; const k = this.air ? 0.07 : 0.34;
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k; this.vy -= 0.4; if (this.vy < -14) this.vy = -14;
    const was = this.position; const e = !this.bot && !this.air && was.y > 1.08 ? this.edge() : Vec3.zero; const hit = cc.move(new Vec3(this.vx / 30 + e.x, this.vy / 30, this.vz / 30 + e.z));
    if (cc.isGrounded && this.vy <= 0) { this.vy = -1; this.air = false; } else this.air = this.vy > 0 || !cc.isGrounded && this.vy < -2.4; if ((hit & 2) !== 0 && this.vy > 0) this.vy = 0;
    if (this.bot && v > 0 && this.position.distance(was) < 0.03) { this.turn = 40; this.want = this.yaw + 1.6 + Math.random() * 2; }
  }
  @simulate @after(() => Fighter.prototype.step) gun(pad: Pad) {
    if (this.bot) return; if (this.out > 0) { this.shots = pad.shots; this.loads = pad.loads; return; }
    if (this.load > 0) { this.load -= 1; if (this.load === 0) this.clip = 12; }
    if (pad.loads !== this.loads) { this.loads = pad.loads; if (this.load === 0 && this.clip < 12) this.load = 43; }
    if (pad.shots === this.shots || this.wait > 0) return; this.shots = pad.shots;
    if (this.load > 0 || this.clip <= 0) { if (this.load === 0) this.load = 43; return; }
    this.clip -= 1; this.wait = 5; this.fired += 1; this.safe = 0; const eye = this.position.add(new Vec3(0, (this.low ? 1.0 : 1.55) - 0.9, 0)); let at = pad.at;
    if (at.distance(eye) > 80) at = eye; if (this.end.length === 0) this.end.push(at); else this.end[0] = at; if (this.clip === 0) this.load = 43;
    if (pad.who !== 0) for (const f of Fighter.findAll()) if (f.n === pad.who && f.n !== this.n && f.out === 0 && f.safe === 0 && f.stood(at) && Yard.clear(eye, at)) f.hurt(this, at);
  }
  /** hanging on by the rim of something: it pushes him off */
  edge(): Vec3 {
    const p = this.position; const feet = p.y - 0.98; let x = 0; let z = 0; let near = 0.4;
    for (const w of Block.findAll()) {
      const dx = p.x - Math.max(w.lo.x, Math.min(w.hi.x, p.x)); const dz = p.z - Math.max(w.lo.z, Math.min(w.hi.z, p.z)); const d = Math.sqrt(dx * dx + dz * dz);
      if (w.hi.y > feet - 0.12 && w.hi.y < feet + 0.4) { if (d < 0.0001) return Vec3.zero; if (d < near) { near = d; x = dx / d; z = dz / d; } }
    }
    return new Vec3(x * 0.07, 0, z * 0.07);
  }
  /** was he anywhere near there, on anybody's screen, in the last half second? */
  stood(at: Vec3): boolean { let near = Math.abs(at.x - this.position.x) + Math.abs(at.z - this.position.z) < 1.1 && Math.abs(at.y - this.position.y) < 1.5; for (let i: i32 = 0; i < this.trail.length; i++) { const p = this.trail[i]; const x = at.x - p.x; const z = at.z - p.z; if (x * x + z * z < 1.0 && Math.abs(at.y - p.y) < 1.4) near = true; } return near; }
  hurt(from: Fighter, at: Vec3): void {
    const head = at.y - this.position.y > (this.low ? 0.02 : 0.52); this.hp -= head ? 68 : 34; this.hurts += 1; this.calm = 0; this.by = from.n; this.how = head ? 2 : 1;
    if (this.hp > 0) return; this.hp = 0; this.out = 90; this.deaths += 1; this.run2 = 0; this.aim = false; this.run = false; this.vx = 0; this.vz = 0; from.kills += 1; from.run2 += 1;
  }
  back(): Vec3 { this.trail.length = 0; this.hp = 100; this.clip = 12; this.load = 0; this.safe = 60; this.vy = 0; this.air = false; this.low = false; if (this.bot) this.turn = 0; return Yard.place(); }
}
export const Man = defineEntity({ fighter: Fighter, cc: new Physics3D.CharacterController({ radius: 0.32, height: 1.8, slopeLimit: 45, stepOffset: 0.3 }) });
