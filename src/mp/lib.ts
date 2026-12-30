/** one door to the match library, so that the page and the tests use the same copy of it */
import * as M from './maps'; import * as Q from './rules'; import * as P from './ring'; import * as V from './vdata'; export { Session, Simulation, Vec2, Vec3 } from '@purrnet/cheetah'; export { game } from './game/game.js'; export const R = { ...M, ...Q, ...P, ...V };
