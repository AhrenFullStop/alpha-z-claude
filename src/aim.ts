import { clamp } from './core'; import { firearm, gear, has, quiet } from './gear'; import { A, SIGHTS, fovOf, glassy, held, overlay, steady, type Sight } from './mp/sights';
// Looking down the sight, in the story. It is the same gun, the same eye and the same glass as in a match; only here a sight is bought from the toolman.
export type Fit = { /** what it is called in your pockets: '' came with the gun */ id: string; s: Sight };
const short = (x: number, y: number, n: string): Sight => ({ id: 'short', n, at: 0, fov: [24], x, y });
/** what goes on each of them, the one it comes with first */ export const FITS: Record<'pistol' | 'rifle', Fit[]> = { pistol: [{ id: '', s: SIGHTS[0][0] }, { id: 's_dot', s: SIGHTS[0][1] }, { id: 's_short', s: { ...short(-.4, .1065, 'Pistol scope'), fov: [26] } }], rifle: [{ id: '', s: short(-.415, .111, 'Short scope') }, { id: 's_rdot', s: SIGHTS[1][1] }, { id: 's_long', s: SIGHTS[1][0] }] };
export const kindOf = (gun = gear.gun): 'pistol' | 'rifle' => gun === 'rifle' ? 'rifle' : 'pistol'; /** which of the match's guns it is */ export const gunNo = () => gear.gun === 'rifle' ? 1 : quiet() ? 5 : 0;
export const fitted = (k = kindOf()): Fit => FITS[k].find(f => f.id && f.id === gear.sight?.[k] && has(f.id)) ?? FITS[k][0];
/** once a frame. `up` is whether he wants to, and can. Gives back how far it is: 0 to 1 */
export function raise(k: number, up: boolean, dt: number, moving: boolean, low: boolean, turn: [number, number]) { A.s = firearm() ? fitted().s : null; k = clamp(k + (up ? dt / (glassy(A.s) ? .26 : .19) : -dt / .15)); steady(dt, k, moving, low, turn); return k; }
/** the aim button: up, then stronger if the glass can do that, then down */ export const press = (on: boolean) => { if (on && A.s && A.step < A.s.fov.length - 1) { A.step++; return true; } A.step = 0; return !on; };
/** how much slower the picture turns while you look through it */ export const slow = () => A.s ? 1 + (Math.max(.15, fovOf(A.s) / 58 * .9) - 1) * A.e : 1;
export const zoomed = (b: number) => A.s ? b + (fovOf(A.s) - b) * A.e : b;
/** how far off the middle somebody may be and still be helped with, in degrees */ export const help = () => A.s ? Math.min(3.4, fovOf(A.s) * .075) : 3.4;
export const covers = () => A.e > .86 && glassy(A.s); export { A as eye, held, overlay };
