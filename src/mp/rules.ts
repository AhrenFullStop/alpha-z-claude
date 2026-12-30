import { Events, Input, Physics3D, Simulated, Vec2, Vec3, absolute, after, command, defineEntity, on, simulate, withOwnership, type PlayerID, type Sender, type i32 } from '@purrnet/cheetah'; import { Grid, Rung, Slide, Yard } from './maps';
// The match itself. Everything in here runs the same on every phone, thirty times a second, and nothing in here knows about pictures or sound.
/** What one player's hands are doing. Shots, cuts, jumps and reloads are counted, not flagged: when a message is late, the next one still says it all. */
export class Pad extends Input {
  move = Vec2.zero; @absolute yaw = 0; @absolute pitch = 0; @absolute run = false; @absolute low = false; @absolute aim = false; /** which gun he wants in his hands */ @absolute gun: i32 = 0;
  @absolute jumps: i32 = 0; @absolute shots: i32 = 0; @absolute loads: i32 = 0; @absolute cuts: i32 = 0;
  /** whom the last shot hit on the shooter's own screen, and where */ @absolute who: i32 = 0; @absolute at = Vec3.zero; /** whom the last cut was meant for */ @absolute prey: i32 = 0;
}
/** what a gun does: rounds, ticks between two, ticks to fill it */
export const MAG = 12; export const RMAG = 5; export const LOAD = 43; export const RLOAD = 66; export const GAP = 5; export const RGAP = 34;
/** One in the Chamber, Team Deathmatch */ export const CHAMBER = 1; export const TEAMS = 2;
export class Game extends Simulated {
  /** 0 waiting room, 1 counting down, 2 on, 3 over, 4 only for show, behind the lobby */ static phase: i32 = 0; static clock: i32 = 0; static next: i32 = 1; static seed: i32 = 0;
  static mode: i32 = 1; static map: i32 = 0; static goal: i32 = 10; static minutes: i32 = 6; /** bots on each side, or all of them on the first */ static botsA: i32 = 4; static botsB: i32 = 0; static skill: i32 = 3; /** seconds until you are back */ static wait: i32 = 3; /** a kill earns a bullet */ static earn = false; /** is the room in the list for everybody */ static open = false;
  static a: i32 = 0; static b: i32 = 0; /** who won: a fighter's number, or 1 and 2 for a side; 0 is a draw */ static won: i32 = 0; /** who may set things up: whoever has been here longest */ static boss: i32 = 0; static best: i32 = 0; static matches: i32 = 0;
  /** the last loud thing, for those who follow noise */ static hot = Vec3.zero; static hotAt: i32 = -999;
  static teams(): boolean { return Game.mode === 2; } static live(): boolean { return Game.phase === 2 || Game.phase === 4; }
  @on(Events.Started) static start() { Yard.raise(0); Desk.spawn({}); }
  @simulate static count() {
    Yard.tick += 1; Game.clock += 1; if (Yard.map !== Game.map) Yard.raise(Game.map); /* walls can be asked about one tick after they were put up */ if (Grid.built !== Yard.built && Yard.tick > Yard.since + 1) { Grid.make(); for (const f of Fighter.findAll()) { f.path.length = 0; f.warp(Game.place(f)); } }
    Game.crew(); let boss: i32 = 0; let top: i32 = 0; for (const f of Fighter.findAll()) { if (!f.bot && (boss === 0 || f.n < boss)) boss = f.n; if (f.kills > top) top = f.kills; } Game.boss = boss; Game.best = top;
    if (Game.phase === 1 && Game.clock >= 105) { Game.phase = 2; Game.clock = 0; }
    if (Game.phase === 2) { const t = Game.teams(); const lead: i32 = t ? Math.max(Game.a, Game.b) : top; if (lead >= Game.goal || Game.clock >= Game.minutes * 1800) Game.finish(); }
  }
  static finish(): void {
    Game.phase = 3; Game.clock = 0; Game.matches += 1; Game.won = 0; if (Game.teams()) { Game.won = Game.a > Game.b ? 1 : Game.b > Game.a ? 2 : 0; return; }
    let k: i32 = -1; let d: i32 = 0; for (const f of Fighter.findAll()) if (f.kills > k || f.kills === k && f.deaths < d) { k = f.kills; d = f.deaths; Game.won = f.n; }
  }
  /** everybody back to nothing, on their feet and in their places */
  static begin(phase: i32): void { Game.a = 0; Game.b = 0; Game.won = 0; Game.clock = 0; Game.phase = phase; Game.seed += 1; for (const f of Fighter.findAll()) { f.kills = 0; f.deaths = 0; f.run2 = 0; f.top = 0; f.out = 0; f.fresh2(); f.warp(Game.place(f)); } }
  /** the bots that were asked for, and no others: one more every tick, until they are all there */
  static crew(): void {
    const t = Game.teams(); const wa: i32 = Game.botsA; const wb: i32 = t ? Game.botsB : 0; let a: i32 = 0; let b: i32 = 0; for (const f of Fighter.findAll()) if (f.bot) { if (f.team === 1 && t) { b += 1; if (b > wb) f.destroy(); } else { a += 1; if (a > wa) f.destroy(); } }
    if (Grid.built !== Yard.built) return; if (a < wa) Game.recruit(0); else if (b < wb) Game.recruit(1);
  }
  static recruit(team: i32): void {
    Game.next += 1; const n: i32 = Game.next; const kind: i32 = Math.floor(Math.random() * 3.99); let taken = true; let name = ''; let k: i32 = kind; const F: string[] = ['Rosa', 'Ivo', 'Nell', 'Gus', 'Ada', 'Bram', 'Cleo', 'Dot', 'Finn', 'Hal', 'Iris', 'Jory', 'Kit', 'Lou', 'Mo', 'Nadia', 'Otis', 'Pia', 'Quinn', 'Rex'];
    /* one of each kind before there are two */ let least: i32 = 999; for (let j: i32 = 0; j < 4; j++) { const q: i32 = (kind + j) % 4; let c: i32 = 0; for (const f of Fighter.findAll()) if (f.bot && f.kind === q && (!Game.teams() || f.team === team)) c += 1; if (c < least) { least = c; k = q; } }
    for (let t: i32 = 0; t < 12 && taken; t++) { const w: i32 = Math.floor(Math.random() * 19.99); name = F[w]; taken = false; for (const f of Fighter.findAll()) if (f.name === name) taken = true; }
    const L: i32[] = [0, 5, 4, 1]; Man.spawn({ fighter: { n, bot: true, team, kind: k, name, look: L[n % 4], hat: Math.floor(Math.random() * 7.99), yaw: Math.random() * 6.28, safe: 45 }, position: Game.spot(team, 0) });
  }
  static place(f: Fighter): Vec3 { return Game.spot(Game.teams() ? f.team : -1, f.n); }
  /** a place to come back to: far from anybody who could be waiting there, and near your own side */
  static spot(team: i32, me: i32): Vec3 {
    let best = new Vec3(-1.5, 0.95, 5); let top = -9999; const t = team >= 0 && Game.teams(); const early = Game.phase === 1 || Game.phase === 2 && Game.clock < 60;
    for (let i: i32 = 0; i < 24; i++) {
      if (Grid.low.length === 0) break; const w: i32 = Math.floor(Math.random() * (Grid.low.length - 0.01)); const k: i32 = Grid.low[w]; const y = Grid.py[k]; if (y > 0.5) continue; const p = new Vec3(Grid.px[k], y + 0.98, Grid.pz[k]); let s = Math.random() * 3; let foe = 30; let mate = 30;
      for (const o of Fighter.findAll()) { if (o.n === me || o.out > 0) continue; const d = o.position.distance(p); if (t && o.team === team) mate = Math.min(mate, d); else { foe = Math.min(foe, d); if (d < 34 && Yard.clear(p.add(new Vec3(0, 0.6, 0)), o.position.add(new Vec3(0, 0.6, 0)))) s -= 9; } }
      s += Math.min(foe, 20); if (mate < 2) s -= 6; if (t) { if (early) { const hx = p.x - (team === 0 ? Yard.ax : Yard.bx); const hz = p.z - (team === 0 ? Yard.az : Yard.bz); s -= Math.sqrt(hx * hx + hz * hz) * 2.4; } else s += Math.max(0, 14 - mate) * 0.5; } if (s > top) { top = s; best = p; }
    }
    return best;
  }
  @on(Events.PlayerJoined) static join(e: Events.PlayerJoined) {
    for (const f of Fighter.findAll()) if (f.owner === e.player) return;
    Game.next += 1; let a: i32 = 0; let b: i32 = 0; for (const f of Fighter.findAll()) if (f.team === 1) b += 1; else a += 1; const live = Game.phase === 1 || Game.phase === 2; const team: i32 = live && b < a ? 1 : 0; const p = Game.spot(team, 0); Man.spawn({ fighter: { n: Game.next, team, clip: Game.mode === 1 ? 1 : 12, yaw: Math.atan2(-1.5 - p.x, -4.5 - p.z), safe: 60 }, position: p, owner: e.player });
  }
  /** what he had is kept, in case he comes back */
  @on(Events.PlayerLeft) static leave(e: Events.PlayerLeft) { for (const f of Fighter.findAll()) if (f.owner === e.player) { if (f.who !== '') { for (const s of Seat.findAll()) if (s.who === f.who) s.destroy(); Seat.spawn({ who: f.who, kills: f.kills, deaths: f.deaths, team: f.team, match: Game.matches }); } f.destroy(); } }
}
/** somebody's score, waiting for them */ export class Seat extends Simulated { who = ''; kills: i32 = 0; deaths: i32 = 0; team: i32 = 0; match: i32 = 0; }
/** where the room is asked for things */
export class Desk extends Simulated {
  static may(who: PlayerID): boolean { for (const f of Fighter.findAll()) if (f.owner === who && f.n === Game.boss) return true; return false; }
  /** 0 mode, 1 map, 2 first to, 3 minutes, 4 and 5 bots, 6 how good they are, 7 a kill earns a bullet, 8 seconds until you are back, 9 in the list or not */
  @command set(key: i32, v: i32, sender?: Sender) {
    if (key === 9 && Desk.may(sender!)) { Game.open = v === 1; return; } if (!Desk.may(sender!) || Game.phase === 1 || Game.phase === 2) return;
    if (key === 0 && Game.mode !== v) { Game.mode = v === 2 ? 2 : 1; Game.goal = v === 2 ? 30 : 10; Game.minutes = v === 2 ? 8 : 6; const all: i32 = Game.botsA + Game.botsB; if (v === 2) { Game.botsB = Math.floor((all + 1) / 2); Game.botsA = all - Game.botsB; } else { Game.botsA = all; Game.botsB = 0; } for (const f of Fighter.findAll()) { if (f.bot) f.destroy(); f.fresh2(); } }
    else if (key === 1) Game.map = Math.max(0, Math.min(3, v)); else if (key === 2) Game.goal = Math.max(1, Math.min(100, v)); else if (key === 3) Game.minutes = Math.max(1, Math.min(20, v)); else if (key === 4) Game.botsA = Math.max(0, Math.min(Game.mode === 2 ? 25 : 49, v)); else if (key === 5) Game.botsB = Math.max(0, Math.min(25, v)); else if (key === 6) Game.skill = Math.max(1, Math.min(5, v)); else if (key === 7) Game.earn = v === 1; else if (key === 8) Game.wait = Math.max(0, Math.min(15, v));
    if (Game.phase === 3) Game.phase = 0;
  }
  /** 0 the waiting room, 1 start, 4 a fight just for show */
  @command go(phase: i32, sender?: Sender) { if (!Desk.may(sender!)) return; if (phase === 4) { Game.mode = 2; Game.map = 1; Game.botsA = 4; Game.botsB = 4; Game.goal = 999; Game.skill = 3; } if (phase === 0 && Game.phase === 4) { Game.mode = 2; Game.goal = 30; Game.minutes = 8; Game.botsA = 2; Game.botsB = 3; } const move = Yard.map !== Game.map; Game.begin(phase === 1 || phase === 4 ? phase : 0); /* a moment longer while the new place is put up on every phone */ if (move && phase === 1) Game.clock = -90; }
  @command side(team: i32, sender?: Sender) { if (Game.phase === 1 || Game.phase === 2) return; for (const f of Fighter.findAll()) if (f.owner === sender) f.team = team === 1 ? 1 : 0; }
}
export class Fighter extends Simulated {
  /** his number, for as long as the room lasts */ n: i32 = 0; bot = false; name = ''; who = ''; look: i32 = 0; /** what is on his head */ hat: i32 = 0; team: i32 = 0;
  hp: i32 = 100; /** ticks until he is back on his feet */ out: i32 = 0; safe: i32 = 0; calm: i32 = 0; kills: i32 = 0; deaths: i32 = 0; /** in a row, without dying, and the most he ever had */ run2: i32 = 0; top: i32 = 0;
  yaw = 0; pitch = 0; vx = 0; vz = 0; vy = 0; air = false; low = false; aim = false; run = false; climb = false; /** how far down the pipe he is, in metres, or -1 */ ride = -1;
  jumps: i32 = 0; shots: i32 = 0; loads: i32 = 0; cuts: i32 = 0; fresh = true;
  /** the gun in his hands, and what is in the other one */ gun: i32 = 0; clip: i32 = 12; other: i32 = 5; load: i32 = 0; wait: i32 = 0; /** shots that really went off, and where the last one ended: a list, because lists are never blended */ fired: i32 = 0; end: Vec3[] = []; leaps: i32 = 0; swings: i32 = 0; /** no moving for a moment, hands full */ busy: i32 = 0;
  /** hits taken, who from, and how the last life ended: 1 body, 2 head, 3 blade, 4 from behind. Then with what, from how far, and what the other had left */ hurts: i32 = 0; by: i32 = 0; how: i32 = 0; arm: i32 = 0; span: i32 = 0; left: i32 = 0; /** he took a bullet from the last one */ stole: i32 = 0;
  /** where he was, these last ticks */ trail: Vec3[] = [];
  // ---- what a bot has in its head
  /** 0 rusher, 1 camper, 2 flanker, 3 joker */ kind: i32 = 0; foe: i32 = 0; /** ticks he has had him in sight, and since he last did */ held: i32 = 0; since: i32 = 999; fx = 0; fy = 0; fz = 0; /** is it only something he heard */ heard = false; ex = 0; ey = 0; finger: i32 = 0; path: i32[] = []; stay: i32 = 0; dodge = 1; dodgeT: i32 = 0; stuck: i32 = 0; tx = 0; tz = 0; go = 0; hide: i32 = 0; gaze = 0; want = 0; /** ticks somebody has been close enough for his blade, and until the one he has raised comes down */ nigh: i32 = 0; jab: i32 = 0; whim: i32 = 0; think: i32 = 0; /** his way leads up a ladder */ rise = false; /** he is on his way up, and a noise somewhere else does not change his mind */ quest = false;
  @command @withOwnership hello(name: string, who: string, look: i32, hat: i32, sender?: Sender) {
    this.name = name.slice(0, 14); this.look = Math.max(0, Math.min(7, look)); this.hat = Math.max(0, Math.min(8, hat)); if (this.who !== '') return; this.who = who.slice(0, 24);
    for (const s of Seat.findAll()) if (s.who === this.who) { if (s.match === Game.matches) { this.kills = s.kills; this.deaths = s.deaths; } this.team = s.team; s.destroy(); }
  }
  /** full health and a full gun, or the one bullet */ fresh2(): void { this.trail.length = 0; this.hp = 100; this.gun = 0; this.clip = Game.mode === 1 ? 1 : 12; this.other = 5; this.load = 0; this.wait = 0; this.busy = 0; this.safe = Game.phase === 1 ? 0 : 45; this.vx = 0; this.vz = 0; this.vy = 0; this.air = false; this.low = false; this.climb = false; this.ride = -1; this.foe = 0; this.since = 999; this.held = 0; this.path.length = 0; this.stay = 0; this.hide = 0; this.nigh = 0; this.jab = 0; }
  /** put somewhere else at once */ want2 = Vec3.zero; moved = false; warp(p: Vec3): void { this.want2 = p; this.moved = true; }
  @simulate step(pad: Pad, cc: Physics3D.CharacterController) {
    if (this.moved) { this.moved = false; cc.enabled = false; this.position = this.want2; cc.enabled = true; this.snap(); this.yaw = Math.atan2(-1.5 - this.position.x, -4.5 - this.position.z); this.jumps = pad.jumps; return; }
    if (this.wait > 0) this.wait -= 1; if (this.safe > 0) this.safe -= 1; if (this.busy > 0) this.busy -= 1; if (this.stole > 0) this.stole -= 1;
    if (this.out > 0) { this.jumps = pad.jumps; if (Game.phase === 3) return; this.out -= 1; if (this.out === 0) { this.fresh2(); cc.enabled = false; this.position = Game.place(this); cc.enabled = true; this.snap(); this.yaw = Math.atan2(-1.5 - this.position.x, -4.5 - this.position.z); } return; }
    if (this.trail.length < 14) this.trail.push(this.position); else this.trail[Yard.tick % 14] = this.position;
    this.calm += 1; if (this.calm > 135 && this.hp < 100) this.hp = Math.min(100, this.hp + 2);
    const still = Game.phase === 1 || Game.phase === 3; let wx = 0; let wz = 0; let hop = false;
    if (this.bot) { this.tx = 0; this.tz = 0; this.go = 0; if (!still) hop = this.mind(); wx = this.tx * this.go; wz = this.tz * this.go; }
    else {
      /* the first word from his phone only sets the counters */
      if (this.fresh) { this.fresh = false; this.jumps = pad.jumps; this.shots = pad.shots; this.loads = pad.loads; this.cuts = pad.cuts; }
      this.yaw = pad.yaw; this.pitch = Math.max(-1.3, Math.min(1.1, pad.pitch)); this.low = pad.low; let mx = pad.move.x; let my = pad.move.y; const l = Math.sqrt(mx * mx + my * my); if (l > 1) { mx /= l; my /= l; }
      this.run = pad.run && !pad.aim && !this.low && this.load === 0 && my > 0.3 && l > 0.5; this.aim = pad.aim && this.load === 0; const v = this.run ? 7.4 : this.low ? 2.1 : this.aim ? 3 : 4.4;
      if (pad.jumps !== this.jumps) { this.jumps = pad.jumps; hop = !still; } const s = Math.sin(this.yaw); const c = Math.cos(this.yaw); wx = (s * my - c * mx) * v; wz = (c * my + s * mx) * v;
    }
    if (still) { wx = 0; wz = 0; } if (this.busy > 0) { wx *= 0.15; wz *= 0.15; }
    /* down the pipe: nothing to do but hold on, and shoot */
    if (this.ride >= 0) { for (const s of Slide.findAll()) { const d = s.to.sub(s.from); const l = d.length(); this.ride += 0.36; const t = Math.min(1, this.ride / l); cc.enabled = false; this.position = s.from.add(d.scale(t)); if (t >= 1 || hop) { this.ride = -1; cc.enabled = true; this.vx = d.x / l * 6; this.vz = d.z / l * 6; this.vy = hop ? 3 : 0; this.air = true; } } return; }
    if (!this.air || this.vy < 2) for (const s of Slide.findAll()) { const dx = s.to.x - s.from.x; const dz = s.to.z - s.from.z; const l = Math.sqrt(dx * dx + dz * dz); if (Math.abs(this.position.x - s.from.x) < 1.1 && Math.abs(this.position.z - s.from.z) < 1.1 && Math.abs(this.position.y - s.from.y) < 0.8 && (wx * dx + wz * dz) / l > 1.1) { this.ride = 0; this.climb = false; return; } }
    if (hop && !this.air && !this.climb) { this.vy = 5.3; this.air = true; this.leaps += 1; }
    /* a ladder takes hold of whoever walks into it */
    let on = false; for (const r of Rung.findAll()) {
      const ax = this.position.x - r.at.x; const az = this.position.z - r.at.z; const front = -(ax * r.dx + az * r.dz); const side = Math.abs(ax * r.dz) + Math.abs(az * r.dx); const feet = this.position.y - 0.98; if (front < -0.35 || front > 0.85 || side > 0.62 || feet < r.at.y - 0.3 || feet > r.top + 0.12) continue;
      const push = wx * r.dx + wz * r.dz; if (push > 0.8 && (!this.bot || this.rise)) this.climb = true; if (!this.climb) continue; if (hop) { this.climb = false; this.vx = -r.dx * 4; this.vz = -r.dz * 4; this.vy = 3; this.air = true; break; }
      if (push < -0.8 && feet < r.at.y + 0.05) break; on = true; this.vy = push > 0.8 ? 3.3 : push < -0.8 ? -3.3 : 0; const over = feet > r.top - 0.05; /* he hangs an arm's length in front of it */ const near = (front - 0.43) * 6; this.vx = over ? wx : r.dx * near + (r.at.x - this.position.x) * Math.abs(r.dz) * 5; this.vz = over ? wz : r.dz * near + (r.at.z - this.position.z) * Math.abs(r.dx) * 5; if (over && this.vy > 1) this.vy = 1.6; break;
    }
    if (!on) this.climb = false; const k = this.air ? 0.07 : 0.34;
    if (!on) { this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k; this.vy -= 0.4; if (this.vy < -16) this.vy = -16; }
    /* nobody blocks anybody, but nobody stands in anybody either */ if (!on) for (const o of Fighter.findAll()) { if (o.n === this.n || o.out > 0) continue; const dx = this.position.x - o.position.x; const dz = this.position.z - o.position.z; const d = dx * dx + dz * dz; if (d < 0.4 && Math.abs(this.position.y - o.position.y) < 1.6) { const l = Math.sqrt(d); const q = l < 0.02 ? 0 : (0.63 - l) / l * 2.6; this.vx += dx * q; this.vz += dz * q; } }
    const was = this.position; const e = !this.air && !on && was.y > 1.08 && (!this.bot || this.stuck > 4) ? this.edge() : Vec3.zero; const hit = cc.move(new Vec3(this.vx / 30 + e.x, this.vy / 30, this.vz / 30 + e.z));
    if (on) this.air = false; else if (cc.isGrounded && this.vy <= 0) { this.vy = -1; this.air = false; } else this.air = this.vy > 0 || !cc.isGrounded && this.vy < -2.4; if ((hit & 2) !== 0 && this.vy > 0) this.vy = 0;
    if (this.bot) { const dx = this.position.x - was.x; const dz = this.position.z - was.z; if (this.go > 1 && !on && dx * dx + dz * dz < 0.0009) this.stuck += 1; else if (this.stuck > 0) this.stuck -= 1; }
    if (this.position.y < -4) { cc.enabled = false; this.position = Game.place(this); cc.enabled = true; this.snap(); }
  }
  mag(): i32 { return this.gun === 1 ? 5 : 12; }
  @simulate @after(() => Fighter.prototype.step) act(pad: Pad) {
    if (this.bot) return; if (this.out > 0 || Game.phase === 1 || Game.phase === 3) { this.shots = pad.shots; this.loads = pad.loads; this.cuts = pad.cuts; return; }
    this.fill(); if (pad.gun !== this.gun && Game.mode === 2 && this.wait === 0) this.swap();
    if (pad.loads !== this.loads) { this.loads = pad.loads; this.refill(); }
    if (pad.cuts !== this.cuts) { this.cuts = pad.cuts; if (this.busy === 0) { let hit = false; this.slash(); if (pad.prey !== 0) for (const f of Fighter.findAll()) if (f.n === pad.prey && !hit && this.reach(f)) { hit = true; this.stab(f); } } }
    if (pad.shots === this.shots || this.wait > 0 || this.busy > 12) return; this.shots = pad.shots; const eye = this.eye(); let at = pad.at; if (at.distance(eye) > 90) at = eye; if (!this.fire(at)) return;
    if (pad.who !== 0) for (const f of Fighter.findAll()) if (f.n === pad.who && this.foes(f) && f.out === 0 && f.safe === 0 && f.stood(at) && Yard.clear(eye, at)) f.shot(this, at.y - f.position.y > (f.low ? 0.02 : 0.52));
  }
  eye(): Vec3 { return this.position.add(new Vec3(0, this.low ? 0.1 : 0.65, 0)); }
  foes(o: Fighter): boolean { if (Game.phase === 4 && (!o.bot || !this.bot)) return false; return o.n !== this.n && (!Game.teams() || o.team !== this.team); }
  /** a reload goes on by itself */ fill(): void { if (this.load === 0) return; this.load -= 1; if (this.load === 0) this.clip = this.mag(); }
  refill(): void { if (Game.mode === 1 || this.load > 0 || this.clip >= this.mag()) return; this.load = this.gun === 1 ? 66 : 43; }
  swap(): void { this.gun = this.gun === 1 ? 0 : 1; const c: i32 = this.clip; this.clip = this.other; this.other = c; this.load = 0; this.wait = 14; this.held = 0; }
  /** one round leaves the gun, if there is one */
  fire(at: Vec3): boolean {
    if (this.load > 0) return false; if (this.clip <= 0) { this.refill(); return false; } this.clip -= 1; this.wait = this.gun === 1 ? 34 : 5; this.fired += 1; this.safe = 0; if (this.end.length === 0) this.end.push(at); else this.end[0] = at; if (this.clip === 0) this.refill();
    Game.hot = this.position; Game.hotAt = Yard.tick; for (const o of Fighter.findAll()) if (o.bot && this.foes(o)) o.hear(this, 46); return true;
  }
  shot(from: Fighter, head: boolean): void { this.strike(from, Game.mode === 1 ? 999 : from.gun === 1 ? head ? 200 : 85 : head ? 68 : 34, head ? 2 : 1); }
  slash(): void { this.busy = 24; this.swings += 1; this.safe = 0; if (this.load > 0) this.load = 0; }
  /** close enough for a blade, and nothing in between */ reach(o: Fighter): boolean { return this.foes(o) && o.out === 0 && o.safe === 0 && (o.position.distance(this.position) < (this.bot ? 1.7 : 2.35) || !this.bot && o.stood(this.position)) && Math.abs(o.position.y - this.position.y) < 1.4 && Yard.clear(this.eye(), o.eye()); }
  /** a blade ends it. From behind it is quiet too, and nobody turns round. */
  stab(o: Fighter): void {
    const dx = o.position.x - this.position.x; const dz = o.position.z - this.position.z; const l = Math.max(0.01, Math.sqrt(dx * dx + dz * dz)); const quiet = (Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz) / l > 0.45; this.vx = dx / l * 7; this.vz = dz / l * 7;
    if (Game.mode === 1 && o.clip > 0) { this.clip += 1; this.stole = 45; } if (!quiet) { Game.hot = this.position; Game.hotAt = Yard.tick; for (const f of Fighter.findAll()) if (f.bot && this.foes(f)) f.hear(this, 12); } o.strike(this, 999, quiet ? 4 : 3);
  }
  /** was he anywhere near there, on anybody's screen, in the last half second? */
  stood(at: Vec3): boolean { let near = Math.abs(at.x - this.position.x) + Math.abs(at.z - this.position.z) < 1.1 && Math.abs(at.y - this.position.y) < 1.5; for (let i: i32 = 0; i < this.trail.length; i++) { const p = this.trail[i]; const x = at.x - p.x; const z = at.z - p.z; if (x * x + z * z < 1.0 && Math.abs(at.y - p.y) < 1.4) near = true; } return near; }
  strike(from: Fighter, d: i32, how: i32): void {
    this.hp -= d; this.hurts += 1; this.calm = 0; this.by = from.n; this.how = how; this.arm = from.gun; this.span = Math.round(from.position.distance(this.position)); this.left = from.hp; if (this.bot && this.hp > 0) { this.hear(from, 99); this.ex += (Math.random() - 0.5) * 0.1; this.ey += (Math.random() - 0.5) * 0.1; }
    if (this.hp > 0) return; this.hp = 0; this.out = Math.max(75, Game.wait * 30); this.deaths += 1; this.run2 = 0; this.aim = false; this.run = false; this.climb = false; this.ride = -1; this.vx = 0; this.vz = 0; if (Game.phase === 0) { this.deaths = 0; return; } from.kills += 1; from.run2 += 1; if (from.run2 > from.top) from.top = from.run2; if (Game.mode === 1 && Game.earn && how < 3) from.clip += 1; if (Game.teams() && Game.phase === 2) { if (from.team === 1) Game.b += 1; else Game.a += 1; }
  }
  /** hanging on by the rim of something: it pushes him off */
  edge(): Vec3 {
    const p = this.position; const feet = p.y - 0.98; if (Grid.under(p.x, p.z, feet + 0.15) > feet - 0.12) return Vec3.zero; const h = 0.3; let x = 0; let z = 0; for (let k: i32 = 0; k < 8; k++) { const a = Grid.wx(k); const b = Grid.wz(k); const l = k % 2 === 0 ? 1 : 1.414; if (Grid.under(p.x + a / l * h, p.z + b / l * h, feet + 0.15) > feet - 0.12) { x -= a / l; z -= b / l; } }
    const l = Math.sqrt(x * x + z * z); return l < 0.1 ? Vec3.zero : new Vec3(x / l * 0.07, 0, z / l * 0.07);
  }
  // ================================================================ the bots
  /** something loud. The further away, the less he knows where. */
  hear(o: Fighter, far: number): void { const d = o.position.distance(this.position); if (d > far || this.since < 20 && this.foe !== o.n) return; const e = far > 90 ? 1 : d * 0.16; this.foe = o.n; if (this.since > 5) { this.since = 6; this.heard = true; this.fx = o.position.x + (Math.random() - 0.5) * e * 2; this.fy = o.position.y; this.fz = o.position.z + (Math.random() - 0.5) * e * 2; if (this.hide === 0 && !this.quest) this.path.length = 0; } }
  static angle(a: number): number { return Math.atan2(Math.sin(a), Math.cos(a)); }
  /** does he see him, from here, with his head turned that way? */
  sees(o: Fighter, wide: number): boolean { const dx = o.position.x - this.position.x; const dz = o.position.z - this.position.z; const d = Math.sqrt(dx * dx + dz * dz); if (d > 46) return false; if (d > 2.2 && Math.abs(Fighter.angle(Math.atan2(dx, dz) - this.yaw)) > wide) return false; const e = this.eye(); return Yard.clear(e, o.position.add(new Vec3(0, o.low ? -0.2 : 0.35, 0))) || Yard.clear(e, o.eye()); }
  /** he goes for whoever is there, but not when two others already are */
  crowd(o: Fighter): i32 { let c: i32 = 0; for (const f of Fighter.findAll()) if (f.bot && f.n !== this.n && f.foe === o.n && f.since < 20) c += 1; return c; }
  /** somewhere to go. Returns false when there is no way. */
  head(to: i32, fear: number): boolean { this.path = Grid.route(Grid.near(this.position.x, this.position.y - 0.98, this.position.z), to, new Vec3(this.fx, this.fy, this.fz), fear, this.n + Game.seed); return this.path.length > 0; }
  any(): i32 { const w: i32 = Math.floor(Math.random() * (Grid.good.length - 0.01)); return Grid.good[w]; }
  /** how much of the yard can be seen from a point */
  static open(k: i32): number { const e = new Vec3(Grid.px[k], Grid.py[k] + 1.1, Grid.pz[k]); let s = 0; let shut = 0; for (let i: i32 = 0; i < 8; i++) { const l = i % 2 === 0 ? 14 : 9.9; const w = Yard.way(e, e.add(new Vec3(Grid.wx(i) * l, 0, Grid.wz(i) * l))); s += w; if (w < 0.12) shut += 1; } return s + shut * 0.6; }
  roam(): void {
    const r = Math.random(); let to: i32 = -1; this.stay = 0; this.hide = 0; this.quest = false;
    if (Game.teams() && r < 0.25) { for (const f of Fighter.findAll()) if (f.n !== this.n && f.team === this.team && f.out === 0 && (to < 0 || Math.random() < 0.3)) to = Grid.near(f.position.x + Math.random() * 6 - 3, f.position.y - 0.98, f.position.z + Math.random() * 6 - 3); }
    else if (Grid.high.length > 0 && Math.random() < (this.kind === 1 || this.kind === 3 ? 0.75 : 0.45)) { this.quest = true; const w: i32 = Math.floor(Math.random() * (Grid.high.length - 0.01)); to = Grid.high[w]; if (this.kind === 1) this.stay = 200 + Math.floor(Math.random() * 200); }
    else if (Yard.tick - Game.hotAt < 240 && r < (this.kind === 0 ? 0.85 : this.kind === 1 ? 0.15 : 0.5)) to = Grid.near(Game.hot.x + Math.random() * 8 - 4, Game.hot.y - 0.98, Game.hot.z + Math.random() * 8 - 4);
    else if (this.kind === 1) { let best = -1; for (let i: i32 = 0; i < 12; i++) { const k = this.any(); const d = Math.abs(Grid.px[k] - this.position.x) + Math.abs(Grid.pz[k] - this.position.z); const s = Fighter.open(k) + Grid.py[k] * 0.25 - d * 0.05 + Math.random(); if (s > best) { best = s; to = k; } } this.stay = 150 + Math.floor(Math.random() * 240); }
    else if (this.kind === 2) { for (let i: i32 = 0; i < 6; i++) { const k = this.any(); if (to < 0 || Math.max(Math.abs(Grid.px[k] + 1.5), Math.abs(Grid.pz[k] + 4.5)) > Math.max(Math.abs(Grid.px[to] + 1.5), Math.abs(Grid.pz[to] + 4.5))) to = k; } }
    else { to = this.any(); const k = this.any(); if (Math.abs(Grid.px[k] - this.position.x) + Math.abs(Grid.pz[k] - this.position.z) > Math.abs(Grid.px[to] - this.position.x) + Math.abs(Grid.pz[to] - this.position.z)) to = k; }
    if (to < 0) to = this.any(); this.head(to, 0);
  }
  /** out of his sight, and not far */
  cover(o: Vec3): boolean { let best: i32 = -1; let top = 99; for (let i: i32 = 0; i < 14; i++) { const k = Grid.near(this.position.x + Math.random() * 18 - 9, this.position.y - 0.98, this.position.z + Math.random() * 18 - 9); if (k < 0) continue; const d = Math.abs(Grid.px[k] - this.position.x) + Math.abs(Grid.pz[k] - this.position.z); if (d < top && d > 1 && !Yard.clear(new Vec3(Grid.px[k], Grid.py[k] + 1.4, Grid.pz[k]), o)) { top = d; best = k; } } if (best < 0) return false; this.hide = 120; this.stay = 0; return this.head(best, 1); }
  /** A bot's whole turn: look, decide, walk, aim, shoot. True when he wants to jump. */
  mind(): boolean {
    const sk: i32 = Game.skill; const T: i32 = Yard.tick + this.n * 5; const calm = Game.phase === 0; let hop = false; this.think += 1; if (this.since < 9999) this.since += 1; if (this.hide > 0) this.hide -= 1; if (this.finger > 0) this.finger -= 1; if (this.whim > 0) this.whim -= 1; this.fill(); const me = this.position; const feet = me.y - 0.98;
    /* somebody far ahead of everybody else has them a little slow */ const ease = this.kills > 4 && this.kills >= Game.best ? 1.2 : 1;
    // ---- look
    let sight = false; let dist = 99; let ox = 0; let oy = 0; let oz = 0; let olow = false; let away = false; let oclip = true; let turn: i32 = 0;
    if (!calm) for (const o of Fighter.findAll()) {
      turn += 1; if (!this.foes(o) || o.out > 0 || o.safe > 0) continue; const mine = o.n === this.foe; if (!mine && (T + turn) % 8 !== 0) continue; const d = o.position.distance(me);
      if (mine ? (this.since < 4 ? T % 2 === 0 ? this.sees(o, 1.5) : true : this.sees(o, 1.05)) : this.sees(o, 1.05)) {
        if (!mine) { const off = Math.abs(Fighter.angle(Math.atan2(o.position.x - me.x, o.position.z - me.z) - this.yaw)); let p = 0.12 + sk * 0.1 - off * 0.3 + (d < 9 ? 0.3 : 0) - (o.low ? 0.25 : 0) + (Yard.tick - 0 > 0 && o.wait > 0 ? 0.3 : 0); if (this.since < 12 && d > this.dista() * 0.6) p = 0; if (d > 7 && !Game.teams() && this.crowd(o) > 1) p *= 0.25; if (Math.random() > p) continue; this.foe = o.n; this.held = 0; const w = (0.26 - sk * 0.03) * ease; this.ex = (Math.random() - 0.5) * 2 * w; this.ey = (Math.random() - 0.5) * w; }
        sight = true; this.since = 0; this.heard = false; dist = d; this.fx = o.position.x; this.fy = o.position.y; this.fz = o.position.z; olow = o.low; away = (Math.sin(o.yaw) * (o.position.x - me.x) + Math.cos(o.yaw) * (o.position.z - me.z)) / Math.max(0.1, d) > 0.35; oclip = o.clip > 0;
        /* what he aims at is where somebody was a moment ago: his eyes are not faster than yours */ const lag: i32 = Math.max(1, 6 - sk); const q: i32 = o.trail.length < 14 ? -1 : (Yard.tick + 28 - lag) % 14; const p = q < 0 ? o.position : o.trail[q]; ox = p.x; oy = p.y; oz = p.z;
      } else if (!mine && d < (o.run ? 13 : o.low ? 2 : o.vx * o.vx + o.vz * o.vz > 4 ? 6 : 0) && Math.random() < 0.3) this.hear(o, 14);
    }
    if (sight && dist < 16) this.quest = false; if (sight) this.held += 1; else if (this.since > 8) this.held = 0;
    // ---- decide, a few times a second
    const chamber = Game.mode === 1; const armed = this.clip > 0 && this.load === 0; const last = new Vec3(this.fx, this.fy + 0.6, this.fz);
    if (this.think % 9 === 0 || this.path.length === 0 && this.stay === 0 && this.hide === 0) {
      if (sight) {
        if (!chamber && this.hide === 0 && (this.hp < 40 && sk > 1 && Math.random() < 0.25 || this.load > 20 && Math.random() < 0.3)) this.cover(last);
        else if (chamber && !armed && this.hide === 0) { /* a blade against somebody who may have a bullet: from behind, or not at all */ if (away || dist < 6 || this.kind === 0 && dist < 11) this.head(Grid.near(this.fx, this.fy - 0.98, this.fz), 0); else if (Math.random() < 0.5) this.cover(last); }
        else if (this.hide === 0 && (dist > (this.gun === 1 ? 30 : this.kind === 0 ? 7 : this.kind === 1 ? 22 : 13) || chamber && dist > 15) && this.path.length === 0) this.head(Grid.near(this.fx, this.fy - 0.98, this.fz), this.kind === 2 ? 1.5 : 0);
        else if (this.hide === 0 && dist < 12 && !(chamber && !armed)) this.path.length = 0;
      } else if (this.since < 150 && this.foe !== 0 && this.hide === 0 && !calm) {
        if (this.quest && this.path.length > 0) { /* first up there */ } else if (this.kind === 1 && this.stay > 0 || feet > 2 && this.kind !== 0 && this.fy < me.y - 1.5) { /* he lets them come */ } else if (this.path.length === 0) { const d = Math.abs(this.fx - me.x) + Math.abs(this.fz - me.z); if (d < 2.5) this.since = 400; else if (!this.head(Grid.near(this.fx, this.fy - 0.98, this.fz), this.kind === 2 || chamber && !armed ? 1.6 : 0)) this.since = 400; }
      } else if (this.hide > 0) { if (this.path.length === 0 && this.hide > 60 && this.hp > 70 && armed) this.hide = 0; } else if (this.path.length === 0) { if (this.stay > 0) this.stay = Math.max(0, this.stay - 9); else this.roam(); }
      if (!chamber && !sight && this.since > 25 && this.clip < this.mag() / 2) this.refill();
      if (Game.mode === 2 && this.wait === 0 && this.load === 0 && this.whim === 0) { const long2 = sight ? dist > 17 : this.kind === 1 && this.stay > 0; if (long2 !== (this.gun === 1) && (sight ? dist < 10 || dist > 19 : true) && this.held < 8) { this.swap(); this.whim = 90; } }
      if (this.kind === 3 && !sight && this.whim === 0 && Math.random() < 0.05) { /* no reason */ this.whim = 60; if (Math.random() < 0.5) hop = true; else this.want += 6.28; }
    }
    if (this.stuck === 9) hop = true; if (this.stuck > 16) { this.stuck = 0; this.path.length = 0; this.stay = 0; hop = true; this.dodge = -this.dodge; }
    // ---- walk
    this.rise = false; let look = this.want; const n: i32 = this.path.length; this.run = false; this.low = false; const fight = sight && this.hide === 0 && (armed || !chamber); let rung = false;
    if (n > 0) {
      /* the furthest point on the way that a straight walk still reaches */ let i: i32 = n - 1; const px = Grid.px[this.path[i]]; const py = Grid.py[this.path[i]]; const pz = Grid.pz[this.path[i]]; const near = Math.abs(px - me.x) < 0.5 && Math.abs(pz - me.z) < 0.5;
      if (near && Math.abs(py - feet) < 0.75 && !this.climb) { this.path.pop(); i -= 1; } else if (!this.air && !this.climb && T % 4 === 0 && n > 2) for (let j: i32 = 3; j > 0; j--) { const q: i32 = n - 1 - j; if (q < 0) continue; const k: i32 = this.path[q]; if (Math.abs(Grid.py[k] - feet) < 0.2 && Math.abs(py - feet) < 0.2 && Grid.flat(me.x, feet, me.z, Grid.px[k], Grid.pz[k])) { while (this.path.length > q + 1) this.path.pop(); i = q; break; } }
      if (i >= 0 && this.path.length > 0) { const k: i32 = this.path[i]; const dx = Grid.px[k] - me.x; const dz = Grid.pz[k] - me.z; const d = Math.max(0.01, Math.sqrt(dx * dx + dz * dz)); const up = Grid.py[k] - feet; this.tx = dx / d; this.tz = dz / d; this.go = 4.4; look = Math.atan2(dx, dz); if (T % 3 === 0 && !this.air && !this.climb && d < 1.7 && up < 1.1 && up > -0.5) { /* something knee high or waist high right in front of him: over it, or onto it */ const w = Grid.under(me.x + this.tx * 0.45, me.z + this.tz * 0.45, feet + 1.05) - feet; if (w > 0.6) hop = true; } this.rise = up > 1.2 || this.climb && up > -0.5; rung = up > 1.2 || this.climb; if (this.climb && up < -0.5) hop = true; if (!rung && d > 5 && up > -5) this.path.length = 0; if (this.since > 400 && !calm && this.path.length > 7 && this.kind !== 1 && !rung) { this.run = true; this.go = 7; } if (chamber && !armed && !sight && !rung && this.path.length > 3 && !calm) { this.run = true; this.go = 7; } if (calm) this.go = 1.6; if (this.path.length < 3 && up < -0.4) this.go = 3; }
    } else if (this.stay > 0 || this.hide > 0) { this.low = !sight; if (T % 70 === 0) { /* he looks where there is something to see */ let best = 0; for (let k: i32 = 0; k < 5; k++) { const a = Math.random() * 6.28; const e = this.eye(); const w = Yard.way(e, e.add(new Vec3(Math.sin(a) * 14, 0, Math.cos(a) * 14))); if (w > best) { best = w; this.gaze = a; } } } look = this.gaze; }
    if (fight && !rung && !calm) {
      /* from side to side, and closer or further as he likes it */ this.dodgeT -= 1; if (this.dodgeT <= 0) { this.dodgeT = 14 + Math.floor(Math.random() * 34); this.dodge = Math.random() < 0.5 ? -1 : Math.random() < 0.25 ? 0 : 1; }
      const dx = (this.fx - me.x) / Math.max(0.1, dist); const dz = (this.fz - me.z) / Math.max(0.1, dist); const like = this.gun === 1 ? 24 : this.kind === 0 ? 5 : this.kind === 1 ? 15 : 9; const f = dist > like + 3 ? 0.8 : dist < like - 3 ? -0.7 : 0; if (n === 0 || dist < 12) { let wx = -dz * this.dodge + dx * f; let wz = dx * this.dodge + dz * f; const l = Math.sqrt(wx * wx + wz * wz); if (l > 0.1) { wx /= l; wz /= l; if (!Grid.on(me.x + wx * 0.8, feet, me.z + wz * 0.8)) { this.dodge = -this.dodge; wx = 0; wz = 0; } } this.tx = wx; this.tz = wz; this.run = false; this.go = l > 0.1 ? this.aim ? 3 : 4.4 : 0; if (this.path.length > 0) this.path.length = 0; }
      if (sk > 2 && dist < 9 && T % 40 === 0 && Math.random() < 0.12 && !this.air) hop = true;
    }
    // ---- turn towards it
    let dy = 0; if (sight) { const hx = ox - me.x; const hz = oz - me.z; const hd = Math.max(0.4, Math.sqrt(hx * hx + hz * hz)); const chest = oy + (olow ? -0.15 : sk > 3 && this.n % 3 === 0 ? 0.62 : 0.3) - (me.y + (this.low ? 0.1 : 0.65)); const settle = 0.945 - sk * 0.017; this.ex *= settle; this.ey *= settle; const wob = (0.052 - sk * 0.0085) * ease * (this.go > 1 ? 1.25 : 0.8); look = Math.atan2(hx, hz) + this.ex + Math.sin(T * 0.13 + this.n) * wob; dy = Math.atan2(chest, hd) + this.ey + Math.sin(T * 0.17 + this.n * 2) * wob * 0.6; }
    else if (this.since < 110 && !rung && !this.run) { look = Math.atan2(this.fx - me.x, this.fz - me.z); dy = Math.atan2(this.fy - me.y, Math.max(1, Math.abs(this.fx - me.x) + Math.abs(this.fz - me.z))); }
    this.aim = sight && dist > 8 && armed && this.gun === 1 || sight && dist > 14 && armed; this.want = look; const rate = 0.1 + sk * 0.035; const dt = Fighter.angle(look - this.yaw); this.yaw += Math.max(-rate, Math.min(rate, dt * 0.34)); const dp = dy - this.pitch; this.pitch += Math.max(-rate, Math.min(rate, dp * 0.34)); if (this.run) this.yaw += Math.max(-0.2, Math.min(0.2, dt * 0.3));
    // ---- and do it
    if (this.jab > 0) { this.jab -= 1; if (this.jab === 0) for (const o of Fighter.findAll()) if (o.n === this.foe && Math.abs(Fighter.angle(Math.atan2(o.position.x - me.x, o.position.z - me.z) - this.yaw)) < 0.8 && this.reach(o)) this.stab(o); return hop && !this.air; } if (!sight && this.nigh > 0) this.nigh -= 1;
    if (sight && !rung) {
      const ready: i32 = Math.round((25 - sk * 3.6) * ease); /* a blade: he has to notice how close you are, then he raises his arm where you can see it, and only then does it come down */
      if (dist < 2.3) this.nigh += 1; else if (this.nigh !== 0) this.nigh = Math.floor(Math.random() * 4.99) - 4; if (this.jab === 0 && dist < 1.9 && this.busy === 0 && this.nigh > 8 - sk * 1.4 && Math.abs(dt) < 0.7 && (chamber || dist < 1.7)) { this.nigh = Math.floor(Math.random() * 9) - 7; this.jab = 9 - Math.floor(sk / 2); this.slash(); return hop; }
      const tol = 0.03 + 0.34 / Math.max(1.5, dist); const sure = chamber ? tol * 0.62 : tol; if (armed && this.held > ready + (chamber ? 6 : 0) && this.wait === 0 && this.finger === 0 && this.busy === 0 && Math.abs(dt) < sure && Math.abs(dp) < sure && (!chamber || dist < 20 || Math.random() < 0.04)) { this.finger = this.gun === 1 ? 6 : 3 + Math.floor(Math.random() * (dist > 14 ? 16 : 10 - sk)); this.pull(); }
      else if (!chamber && this.clip === 0) this.refill();
    }
    if (chamber && !armed && sight && !oclip && dist < 14 && this.path.length === 0) this.head(Grid.near(this.fx, this.fy - 0.98, this.fz), 0); return hop && !this.air;
  }
  dista(): number { const dx = this.fx - this.position.x; const dz = this.fz - this.position.z; return Math.sqrt(dx * dx + dz * dz); }
  /** his bullet goes where his gun points, and hits whoever is there */
  pull(): void {
    const e = this.eye(); const s = (this.go > 1 ? 0.012 : 0.005) + (this.air ? 0.03 : 0); const y = this.yaw + (Math.random() - 0.5) * 2 * s; const p = this.pitch + (Math.random() - 0.5) * 2 * s; const d = new Vec3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); let best = Yard.way(e, e.add(d.scale(60))) * 60; let hit: i32 = 0; let head = false;
    for (const o of Fighter.findAll()) { if (o.n === this.n || o.out > 0) continue; const rx = o.position.x - e.x; const rz = o.position.z - e.z; const flat = Math.max(0.01, d.x * d.x + d.z * d.z); const t = (rx * d.x + rz * d.z) / flat; if (t < 0.2 || t > best) continue; const mx = rx - d.x * t; const mz = rz - d.z * t; const off = Math.sqrt(mx * mx + mz * mz); const h = e.y + d.y * t - (o.position.y - 0.98); const tall = o.low ? 1.15 : 1.78; if (off < 0.31 && h > 0 && h < tall) { best = t; hit = o.n; head = h > tall - 0.27 && off < 0.17; } }
    if (!this.fire(e.add(d.scale(best)))) return; if (hit !== 0) for (const o of Fighter.findAll()) if (o.n === hit && this.foes(o) && o.safe === 0) o.shot(this, head);
  }
}
export const Man = defineEntity({ fighter: Fighter, cc: new Physics3D.CharacterController({ radius: 0.32, height: 1.8, slopeLimit: 45, stepOffset: 0.3, detectCollisions: false }) });
