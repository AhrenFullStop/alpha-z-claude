import { pc, app, model, pbr, dampAng, Q, rnd } from './core'; import { ground, prop } from './level';
type Spec = { m: string; t: string; fem?: boolean; hair?: boolean };
export const LOOK: Record<string, Spec> = { jonah: { m: 'Military_Male_02', t: 'jonah' }, guard: { m: 'Military_Male_01', t: 'guard' } };
for (const [k, m, f, h] of [['soldier', 'Military_Male_06', 0, 0], ['medic', 'Medical_Male_01', 0, 1], ['nurse', 'Medical_Female_01', 1, 1], ['civA', 'Male_Adult_05', 0, 1], ['civB', 'Male_Adult_08', 0, 1], ['civC', 'Female_Adult_01', 1, 1]] as any) { for (const v of [1, 2]) LOOK['z' + k + v] = { m, t: 'z' + k + v, fem: !!f, hair: !!h }; if (k !== 'soldier') LOOK['h' + k] = { m, t: 'h' + k, fem: !!f, hair: !!h }; }
const cont = new Map<string, any>(); const tracks = new Map<string, any>();
export async function loadAnims() { const c = await model('anims'); for (const a of c.animations) tracks.set((a.resource.name || a.name).replace(/\.\d+$/, ''), a.resource); }
export async function loadLook(k: string) { const s = LOOK[k]; if (!cont.has(s.m)) cont.set(s.m, model(s.m)); const n = 'ch_' + s.t, base = k[0] === 'h' ? 'ch_z' + s.t.slice(1) + '1' : k[0] === 'z' ? 'ch_' + s.t.slice(0, -1) + '1' : n; const [c, m] = await Promise.all([cont.get(s.m), pbr('c_' + k, n + '_c', base + '_n', n + '_o', m => { if (s.hair) { m.opacityMap = m.diffuseMap; m.opacityMapChannel = 'a'; m.alphaTest = .45; } m.bumpiness = 1; })]); looks.set(k, { c, m }); }
const looks = new Map<string, { c: any; m: pc.StandardMaterial }>(); export const hasLook = (k: string) => looks.has(k);
/** near characters draw the full mesh but cast shadows from the light one */
const SHADOW_ONLY = 1 << 2; const ONCE = new Set(['die_back', 'die_front', 'z_die', 'z_die2', 'z_attack', 'takedown', 'hit', 'g_shoot', 'getup']);
/** natural ground speed of each locomotion clip, m/s */
const NAT: Record<string, number> = { walk: 1.0, run: 2.8, sneak: .8, g_walk: 1.0, g_run: 2.8, z_walk1: .7, z_walk2: .8, z_walk3: 1.08, z_run: 2.9 };
export const actors: Actor[] = [];
export class Actor { e: pc.Entity; body: pc.Entity; x = 0; z = 0; yaw = 0; face = 0; y = 0; sp = 0; cur = ''; r0: any; r1: any; look: string; fem: boolean; bone: Record<string, pc.GraphNode> = {}; gun?: pc.Entity; off = 0; muz = 0; alive = true; scale = 1; far = false; hideGun = false;
  constructor(look: string, x: number, z: number, yaw: number, set: string[]) { this.look = look; this.fem = !!LOOK[look].fem; const L = looks.get(look)!; this.e = new pc.Entity(look); this.body = L.c.instantiateRenderEntity(); this.e.addChild(this.body); this.scale = look === 'jonah' ? 1.02 : rnd(.96, 1.04); this.e.setLocalScale(this.scale, this.scale, this.scale);
    for (const r of this.body.findComponents('render') as any[]) { r.meshInstances.forEach((m: any) => { m.material = L.m; }); r.castShadows = r.receiveShadows = true; if (r.entity.name.startsWith('LOD1')) this.r1 = r; else this.r0 = r; } if (this.r1) { this.r0.castShadows = false; this.r1.meshInstances.forEach((m: any) => m.shaderPassMask = SHADOW_ONLY); }
    for (const b of ['Head', 'R Hand', 'L Hand', 'Spine2', 'Spine1', 'Pelvis', 'Neck']) this.bone[b] = this.body.findByName('Bip01 ' + b) as any;
    this.body.addComponent('anim', { activate: true, speed: 1 }); for (const n of set) this.add(n); this.x = x; this.z = z; this.yaw = this.face = yaw; app.root.addChild(this.e); this.sync(); actors.push(this); }
  add(n: string) { const t = tracks.get(n); if (!t) throw new Error('no clip ' + n); this.body.anim!.assignAnimation(n, t, undefined, 1, !ONCE.has(n)); }
  play(n: string, fade = .22, speed = 1) { const a = this.body.anim!; if (this.cur !== n) { const first = !this.cur; this.cur = n; try { if (first) a.baseLayer!.play(n); else a.baseLayer!.transition(n, fade, ONCE.has(n) ? 0 : Math.random() * .3); } catch (e) { console.warn('anim', n, e); } } a.speed = speed; }
  restart(n: string, fade = .08) { this.cur = ''; const a = this.body.anim!; a.speed = 1; a.baseLayer!.transition(n, fade, 0); this.cur = n; }
  /** pick clip speed so feet stay planted */
  loco(n: string, v: number) { this.play(n, .25, NAT[n] ? Math.max(.4, Math.min(2.1, v / (NAT[n] * this.scale))) : 1); }
  setLook(k: string) { const L = looks.get(k); if (!L) return; this.look = k; for (const r of [this.r0, this.r1]) r?.meshInstances.forEach((m: any) => m.material = L.m); }
  arm() { this.gun = prop('bolt_action_rifle_7_62', 0, 0, 0, { dyn: true, col: false }); }
  hand(b: string) { return this.bone[b].getPosition(); }
  sync() { this.e.setPosition(this.x, this.y + ground(this.x, this.z), this.z); this.e.setEulerAngles(0, this.face, 0); }
  update(dt: number, cam: pc.Vec3) { this.face = dampAng(this.face, this.yaw, 9, dt); this.sync(); const d = Math.hypot(this.x - cam.x, this.z - cam.z); const lod = d > (Q.q === 'high' ? 11 : 6) && !!this.r1; if (lod !== this.far) { this.far = lod; this.r0.enabled = !lod; this.r1.meshInstances.forEach((m: any) => m.shaderPassMask = lod ? 0xffffffff : SHADOW_ONLY); } const sh = d < (Q.q === 'high' ? 38 : 20); if (this.r1 && this.r1.castShadows !== sh) this.r1.castShadows = sh;
    if (this.gun) { if (this.muz > 0) this.muz -= dt; const v = d < 45 && this.e.enabled && !this.hideGun; this.gun.enabled = v; if (v && this.alive) { const r = this.hand('R Hand'), l = this.hand('L Hand'); const dir = l.clone().sub(r).normalize(); const yaw = Math.atan2(dir.x, dir.z) * 180 / Math.PI, p = Math.asin(dir.y) * 180 / Math.PI; const g = this.gun; g.setPosition(r.x + dir.x * .2, r.y + .03 + dir.y * .2, r.z + dir.z * .2); g.setEulerAngles(0, yaw - 90, p); } } }
  dropGun() { if (this.gun) { const g = this.gun; g.setPosition(this.x + .5, ground(this.x, this.z) + .04, this.z + .3); g.setEulerAngles(88, this.yaw + 40, 0); } }
  destroy() { this.e.destroy(); this.gun?.destroy(); const i = actors.indexOf(this); if (i >= 0) actors.splice(i, 1); } }
