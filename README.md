# Alpha Z

They threw you out with the dead. Take the base back with them.

**[Play it in your browser](https://ahrenfullstop.github.io/alpha-z-claude/)**. It is free, with no account and nothing to buy. For adults: blood, violence and dark themes.

![Jonah and two of the pack in front of the roadblock](docs/road.jpg)

You are Jonah Reyes. The infection killed you, and then it didn't. You wake in a disposal pit inside a military base, and the infected treat you as one of their own. Your wife Mara was here too.

**The escape.** Get out. Sneak past the guards, pick a lock with a piece of bone, read the records, and decide what happens to the twelve people in the cell block. Whoever you free will help you later. One of the dead is locked up in there too, and he can be the first of your pack.

**Light.** Guards see you from much further in the light than in shadow, crouched or not. The ring round the crouch button turns yellow when you are lit.

**The road.** From the pit to Harrow Command it is one long road, with six outposts on it, side trails worth taking, and tunnels in between. Walk it. Sneak round a place, mark its guards, and plan the attack from the high ground.

**The pack.** Some of the dead keep a name. Find them one at a time, some locked up, some hiding, some screaming, and win each one over. Two walk with you at a time, A and B. Pick them before an attack, because you can't swap once it starts. Each has something only they can do: Boone breaks gates, Pell fits through vents, Walker goes over the wire. Raids feed them and teach them. Leave them behind too long and they starve.

**An ending you choose.** There is a cure, and there are two doses.

Every place has things to use against it: fuel that blows up, a generator that feeds the lights, a parked car with an alarm, holes in the fence and culverts under it. Send one of the pack, or do it yourself.

Along the way you find outfits, headgear, melee weapons and guns, and you can change Jonah's eyes, skin, clothes and face paint from the pause menu. Bullets are rare, and every shot brings the guards.

## Controls

| | Phone | Keyboard and mouse |
|---|---|---|
| Move | Left thumb, push far to run | WASD, Shift to run |
| Look | Right thumb. The buttons sit in an arc around it | Mouse |
| Act | The big button | E |
| Fight | Hold the big button and keep swinging. The third blow sends them flying | Hold left click |
| Crouch, and stand up again | Runner button. Push the stick all the way to hurry while crouched | C, with Shift to hurry |
| Lie flat | Hold the runner button | Hold C |
| Next line of talk | Tap the words | Enter |
| Hide a body | Grab a guard from inside a locker | The same |
| Play dead beside a body | Play dead | X |
| Look closer, mark guards, and see what the pack could break | Tap the lens button | Hold right click, or V |
| Raise the gun | Tap the gun button | Hold right click |
| Fire | The big button, or tap the open screen | Left click |
| Send a hero where you planned | Tap A or B | Tap 1 or 2 |
| Give a hero a new order | Hold A or B, look at something, let go | Hold 1 or 2, look at something, let go |
| The Call, once you have it | Hold the violet button | Hold 3 or T |
| See how one of the pack is, teach them, swap who walks with you | Walk up to them | Walk up to them, E |
| Map, attack plan, gear, options | Tap the small map, or pause | M or Esc |

Jonah sees in the dark on his own. Every button on a phone can be moved and resized: Options, then Move the buttons. The sight, outlines, aim assist, the wave camera, a frame rate readout and separate volumes for music and effects are in Options too.

Gamepads work too. On a phone, add the page to your home screen to play full screen. After the first load it also works offline.

## Run it yourself

Needs Node 20 or newer.

```
npm install
npm run dev
npm run build
```

- `src/` is the game. `sites.ts` lays out the three bases and `region.ts` the road around them with the kit in `level.ts`, `nav.ts` finds ways through it, `roam.ts` runs the road, the raids and the pack, `world.ts` holds guards, the horde and the alarm, `game.ts` the player and camera, `story.ts` the missions and scenes, `gear.ts` and `ward.ts` the equipment, `pack.ts` the heroes, `plan.ts` the attack plan, `map.ts` the maps, `stage.ts` the introductions, `doll.ts` the falling bodies, `layout.ts` the movable buttons, `look.ts` the outlines, eyes and sight.
- `tools/pipeline/` holds the scripts that prepared the art. They expect the source files listed in the credits.
- Baked light lives in `public/a/bake`. To redo it after moving lamps or walls, run the dev server, open `/?bake&test` and call `bake(0)`, `bake(1)` and `bake(2)` in the console, one after the other.
- The maps in `public/a/map` are renders of each stretch of road from above. Redo them after moving a building.
- Add `?gl=1` to the address to force WebGL2 instead of WebGPU.

## Licence

Code is MIT. Every asset is free, and each one is listed in [CREDITS.md](CREDITS.md).
