# Alpha Z

They threw you out with the dead. Take the base back with them.

**[Play it in your browser](https://ahrenfullstop.github.io/alpha-z-claude/)**. It is free, with no account and nothing to buy. For adults: blood, violence and dark themes.

![The horde waiting at the gate](docs/horde.jpg)

You are Jonah Reyes. The infection killed you, and then it didn't. You wake in a disposal pit inside a military base, and the infected treat you as one of their own. Your wife Mara was here too.

**The escape.** Get out. Sneak past the guards, pick a lock with a piece of bone, read the records, and decide what happens to the twelve people in the cell block. Whoever you free will help you later. Whoever you don't will follow you.

**Three raids.** The base that threw you out, the clinic where Mara is held, and Harrow Command. Scout from the ridge, choose who goes in the first wave, who goes in the second and which way each goes in. Then sneak inside yourself and pick the moment to let them go. Guards hold their posts until a wave is loud enough to pull them away, and the plan shows who will run and what that leaves open. A loud first wave at one entrance and a quiet second one behind their backs beats one big rush.

**An ending you choose.** There is a cure, and there are two doses.

Along the way you find outfits, headgear, melee weapons and guns, and you can change Jonah's eyes, skin, clothes and face paint at the chest by the camp fire.

## Controls

| | Phone | Keyboard and mouse |
|---|---|---|
| Move | Left thumb, push far to run | WASD, Shift to run |
| Look | Right thumb. The bottom corner is only ever for looking | Mouse |
| Act, strike | The big button | E, or left click to strike |
| Crouch | Runner button | C |
| Throw rubble to distract or stun | Stone button | Q |
| Play dead beside a body | Play dead | X |
| Look closer and mark guards | Tap the lens button | Hold right click, or V |
| Raise the gun | Tap the gun button | Hold right click |
| Fire | The big button, or tap the open screen | Left click |
| Reload | Arrow button | R |
| Send a hero in | Hold A or B | Hold 1 or 2 |
| Give a hero a new order | Hold A or B, look at something, let go | Hold 1 or 2, look at something, let go |
| The Call, once you have it | Hold the violet button | Hold 3 or T |
| Pause, change gear | Top right | Esc |

Jonah sees in the dark on his own. The sight, outlines, aim assist, the wave camera and separate volumes for music and effects are all in Options.

Gamepads work too. On a phone, add the page to your home screen to play full screen. After the first load it also works offline.

## Run it yourself

Needs Node 20 or newer.

```
npm install
npm run dev
npm run build
```

- `src/` is the game. `sites.ts` lays out the three bases with the kit in `level.ts`, `world.ts` holds guards, the horde and the alarm, `game.ts` the player and camera, `story.ts` the missions and scenes, `gear.ts` and `ward.ts` the equipment, `plan.ts` the attack map, `look.ts` the outlines, eyes and sight.
- `tools/pipeline/` holds the scripts that prepared the art. They expect the source files listed in the credits.
- Baked light lives in `public/a/bake`. To redo it after moving lamps or walls, run the dev server, open `/?bake&test` and call `bake(0)`, `bake(1)` and `bake(2)` in the console, one after the other.
- Add `?gl=1` to the address to force WebGL2 instead of WebGPU.

## Licence

Code is MIT. Every asset is free, and each one is listed in [CREDITS.md](CREDITS.md).
