# Alpha Z

They threw you out with the dead. Take the base back with them.

**[Play it in your browser](https://ahrenfullstop.github.io/alpha-z-claude/)**. It is free, with no account and nothing to buy. For adults: blood, violence and dark themes.

![The horde waiting at the gate](docs/horde.jpg)

You are Jonah Reyes. The infection killed you, and then it didn't. You wake in a disposal pit inside a military base, and the infected treat you as one of their own. Your wife Mara was here too.

**Night.** Get out. Sneak past the guards, pick a lock with a piece of bone, read the records, and decide what happens to the twelve people in the cell block. Whoever you free will help you later. Whoever you don't will follow you.

**Dawn.** Come back with an army. Scout from the ridge, place your horde in two waves, then sneak inside yourself and choose the moment to let them go.

## Controls

| | Phone | Keyboard and mouse |
|---|---|---|
| Move | Left thumb, push far to run | WASD, Shift to run |
| Look | Right thumb | Mouse |
| Act | The button that appears | E |
| Crouch | Runner button | C |
| Throw rubble to distract or stun | Stone button | Q |
| Look closer and mark guards | Hold the lens button | Hold right mouse button |
| Release a wave | Hold 1 or 2 on screen | Hold 1 or 2 |
| Pause | Top right | Esc |

Gamepads work too. On a phone, add the page to your home screen to play full screen. After the first load it also works offline.

## Run it yourself

Needs Node 20 or newer.

```
npm install
npm run dev
npm run build
```

- `src/` is the game. `level.ts` builds the base, `world.ts` holds guards, the horde and the alarm, `game.ts` holds the player and the story, `plan.ts` the attack map.
- `tools/pipeline/` holds the scripts that prepared the art. They expect the source files listed in the credits.
- Baked light lives in `public/a/bake`. To redo it after moving lamps or walls, run the dev server, open `/?bake` and call `bake()` in the console.
- Add `?gl=1` to the address to force WebGL2 instead of WebGPU.

## Licence

Code is MIT. Every asset is free, and each one is listed in [CREDITS.md](CREDITS.md).
