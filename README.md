# Alpha Z

They threw you out with the dead. Take the base back with them.

**[Play it in your browser](https://ahrenfullstop.github.io/alpha-z-claude/)**. It is free, with no account and nothing to buy. For adults: blood, violence and dark themes.

![You and two followers in front of the roadblock](docs/road.jpg)

The infection killed you, and then it didn't. You wake up being carried to a pit by two people who used to work for you, and the dead treat you as one of their own. Your wife Mara is a doctor, and hers is the signature on the form that put you there. Find out why.

**Eight chapters, one valley.** Eight stretches of road joined by tunnels: a military base, farms, a town where you have to pass for the living, a quarry, an empty hospital, a train yard at night, a village coming up out of a reservoir, and Harrow Command. Stealth comes first, and something odd usually comes second. There is a cow.

**Light.** Guards see you from much further in the light than in shadow, crouched or not. The ring round the crouch button turns yellow when you are lit.

**Followers.** Seven of the dead can end up walking with you, one of them a dog called Toast. One comes with you at first, and two once you have learned how. Each has a job only they can do: Brute breaks gates, Crawler fits through vents, Biter goes over the wire. Raids feed them and teach them their tricks, and every level you choose what they get better at. One who falls stays down until you take a place or a new day comes.

**You.** Skill points come from chapters, side stories and free outposts, and go into stealth, weapons or power over the dead.

**An ending you choose.** There is one dose. What you do with it decides what the valley is like afterwards, and you can keep playing either way.

Every place has things to use against it: fuel that blows up, a generator that feeds the lights, a parked car with an alarm, holes in the fence and culverts under it. Send a follower, or do it yourself: every gate has a switch box on the inside, alarms and lights can be cut by hand, and small signs show what is in reach.

Along the way you find outfits, headgear, melee weapons and guns, and you can change your eyes, skin, clothes and face paint from the pause menu. Bullets are rare, and every shot brings the guards.

## Controls

| | Phone | Keyboard and mouse |
|---|---|---|
| Move | Left thumb, push far to run | WASD, Shift to run |
| Look | Right thumb. The buttons sit in an arc around it | Mouse |
| Act | The big button | E |
| Fight | Hold the big button and keep swinging. The third blow sends them flying | Hold left click |
| Crouch, and stand up again | Runner button. Push the stick all the way to hurry while crouched | C, with Shift to hurry |
| Jump, or climb through a low window or over a wall | The jump button. It lights up when there is something to climb. Crouched, it is quiet | Space |
| Lie flat | Hold the runner button | Hold C |
| Next line of talk | Tap the words | Enter |
| Hide a body | Grab a guard from inside a locker | The same |
| Play dead beside a body | Play dead | X |
| Look closer, mark guards, and see what your followers could break | Tap the lens button | Hold right click, or V |
| Raise the gun | Tap the gun button | Hold right click |
| Fire | The big button, or tap the open screen | Left click |
| Send a follower where you planned | Tap A or B | Tap 1 or 2 |
| Give a follower a new order | Hold A or B, look at something, let go | Hold 1 or 2, look at something, let go |
| See how a follower is, teach them, swap who walks with you | Walk up to them | Walk up to them, E |
| Map, attack plan, skills, gear, wait for morning, options | Tap the small map, or pause | M or Esc |

You see in the dark without any help. Every button on a phone can be moved and resized: Options, then Move the buttons. The sight, outlines, aim assist, the wave camera, a frame rate readout and separate volumes for music and effects are in Options too.

Gamepads work too. On a phone, add the page to your home screen to play full screen. After the first load it also works offline.

## Run it yourself

Needs Node 20 or newer.

```
npm install
npm run dev
npm run build
```

- `src/` is the game. `sites.ts` lays out the bases, `region.ts` and `areas.ts` the eight areas with the kit in `level.ts`, `nav.ts` finds ways through it, `roam.ts` runs the road, the raids and the pack, `world.ts` holds guards, the horde and the alarm, `game.ts` the player and camera, `story.ts` the opening and the scene tools, `chapters.ts` what happens in each chapter, `vents.ts` the vents, `folk.ts` people and animals, `me.ts` your skills, `gear.ts` and `ward.ts` the equipment, `pack.ts` the followers, `plan.ts` the attack plan, `map.ts` the maps, `stage.ts` the introductions, `doll.ts` the falling bodies, `layout.ts` the movable buttons, `look.ts` the outlines, eyes and sight.
- `tools/pipeline/` holds the scripts that prepared the art. They expect the source files listed in the credits.
- Baked light lives in `public/a/bake`. To redo it after moving lamps or walls, run the dev server, open `/?bake&test` and call `bake(0)`, `bake(4)` and `bake(7)` in the console, one after the other.
- The maps in `public/a/map` are renders of each stretch of road from above. Redo them after moving a building.
- Add `?gl=1` to the address to force WebGL2 instead of WebGPU.

## Licence

Code is MIT. Every asset is free, and each one is listed in [CREDITS.md](CREDITS.md).
