import { Session, Simulation } from '@purrnet/cheetah'; import { game } from './game/game.js';
// Where the match is started and rooms are opened. In a file of its own, because the build must see it: that is how it learns which rooms the page opens, and tells purrnet.dev about the new rules. Without that no room opens, and nobody says why. tsconfig.json names the files it looks at.
export const load = (canvas: HTMLCanvasElement, local: string | null) => local ? Simulation.load(game, { canvas, start: true, relay: local, hosting: 'player-hosted' }) : Simulation.load(game, { canvas, start: true, projectKey: import.meta.env.VITE_PURRNET_PROJECT });
export const openRoom = () => Session.open();
