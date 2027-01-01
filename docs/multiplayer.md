# Multiplayer

The approved plan, in short. Multiplayer is a page of its own (`mp.html`, `src/mp/`). It borrows the story's people, guns, sounds and look, and never changes them.

## How it works

- **The match** is `src/mp/rules.ts` (people, guns, scores, bots) and `src/mp/maps.ts` (the places, and where one can walk in them), written for Cheetah. It runs the same on every phone, thirty times a second. Nobody hosts: the free rooms at purrnet.dev decide what happened. Shots are judged on the shooter's own screen, then checked against where the other person was in the last half second and against the walls.
- **The page** is `src/mp/main.ts` (you, the camera, the lobby), `people.ts` (bodies for everybody in the match) and `yard.ts` (a surface for every wall the match has put up).
- **Voice** is `src/mp/voice.ts`. It is played by plain audio elements, like any call on the web: phones keep a sound mixer quiet while the microphone is open. It goes from phone to phone with Trystero and has nothing to do with the match. If two phones cannot reach each other, a friend who reaches both passes the sound on.
- **Open rooms** are listed in the lobby (`src/mp/hall.ts`). There is no server for the list: whoever has an open room says so on the free Nostr relays that voices already use to find each other, and whoever is looking asks. A room can also be kept to those who have the link.
- **Bots** know only what they could see or hear. They walk on a net of points a metre apart that is worked out from the boxes of a map, on every floor, with its stairs, jumps, drops, ladders and slides. A new map needs no work for them.
- A link is `mp.html?room=CODE`. Up to four friends in one room. The room is kept for two minutes when connections drop, and your score waits for you.

- **When a line is bad:** a room without a host closes every tick on time, and a phone that is far away or slow can miss them all: its owner looks around and never takes a step. The library says so in the console ("too late to count"); the page listens for that, and also notices when somebody pushes the stick and gets nowhere (`nowhere`). From then on his hands go as messages (`Fighter.lead`), which always arrive. `?late=1` on the dev server plays that way on purpose.
- **Voices** travel with the match (`Desk.talk`, `Talk`, `voice.ts` from "the long way round"): 60 ms at a time, Opus, only while somebody speaks. That works wherever the game works. The straight way from phone to phone is a choice in the options, and the reserve for browsers that cannot pack sound. `?nortc=1` on the dev server forbids the straight way.
- **The waiting room** shows everybody the same pages. The host's taps count, the others' are wishes (`Fighter.vote`), and the right column says who is ready and how each line is.
- **Buttons** of every menu, the story's too, come from `src/menu.ts`: a column on the right, the main one at the bottom.
- **Aiming:** the gun comes up to the eye, and the camera goes to the eye with it (`sights.ts`: `held`, `steady`; `main.ts`: `eyeAt`, `lens`). The gun is laid along the way you look, so the dot is where the round goes. Every gun has a sight to begin with; more are earned with 15 and 40 kills with that gun, kept on the device. The long scope has two strengths: tap Aim again. Whoever has you in a long scope flashes.
- **Gun models:** `HOLD` in `arms.ts` says where the hands, the shoulder and the magazine are, in the gun's own space (barrel along x). `tools/pipeline/arsenal.mjs` and `arsenal.json` turn the originals into a near one with moving parts and a light one for everybody else.
- **Teams** are Infected and Military. Bots dress for their side, people come as themselves.
- **Guns, kits and killstreaks:** what they do is in `rules.ts` (`Gun`, `throwIt`), how they look, sound and read is in `arms.ts`, and flags, Toast, fire and crows are drawn in `extras.ts`.

- **Outposts** are the story's own places. `tools/pipeline/posts.py` turns their measured boxes, doors, lockers and guard rounds into `posts.ts`; the page draws them with the story's own `buildSite`. If a site changes in the story, measure and run it again. Doors (`Gates`) open for whoever walks up, unless they are locked against him.
- **Last One Standing:** everybody wakes outside the wire (`Game.spot`) with nothing in his hands (gun 6). What lies about is `Loot`: walk over it, or press the button that appears to change guns. Rounds are counted. Once three are left, or four minutes, the crows give everybody away (`Game.crows`), so that hiding never wins.
- **Attack and Defend** (`Game.siege`): getting ready, the power, the control room, then the sides swap. 100 for the whole place, 50 for the power, and the time decides between equals. Attacking people have up to two companions (`Fighter.heel`), who come back 20 seconds after they fall; bots never have any. Defenders send the guards with the same two buttons, lock up to five doors and wire one each.

- **Rounds** (`Game.turns`, `Game.deal`): Prop Hunt and Patient Zero share them. Somebody goes first, whoever is caught changes sides, and points belong to people, not to sides: 3 for being left at the end or the last to go, 1 for each one caught. How strong the seekers are (`Game.tilt`) starts from what bots showed for that place and head count and then moves a little against whoever won the last round, so that both sides win about as often, whoever plays.
- **Prop Hunt:** `Shape` says how big each piece is, `PIECE` in `rounds.ts` which model it wears. `Thing` is furniture that is nobody. The match decides what a shot hits (`Fighter.guess`), so a page never knows which chair is a person. Small groups play in a part of the place (`Game.part`, `Grid.fence`), marked with tape.
- **Patient Zero:** `Fighter.bit` is 1 for the first and 2 for the ones they make. They hear steps through walls and get up again after 4 seconds, 10 after fire: whoever was bitten where he fell, everybody else in a corner far from the living and out of their sight (`Game.den`). Nothing can hurt them for the first two seconds, and they flicker for that long. The houses have doors only in this mode (`Yard.hang`); the living can bar six of them.

- **Hold the Night** (`Game.vigil`, `dusk`, `rise`, `crawl`): waves through eight windows of the Regal (`Yard.regal`). Whatever opens there is a `Block` with a tone: 4 boards, 5 a door with a price, 6 shutters, 7 the curtain; whatever is for sale is a `Stall`. The dead walk downhill on one shared map of distances (`Grid.spread`), so two dozen of them cost no more than one search. Going down leaves half a minute for another player to help (`Fighter.lie8`). Companions fight, but cannot pick anybody up. When every player is down, the night is over. `night.ts` draws all of it.
- **Phones:** never compare a `pointerId` with a number. Safari counts fingers from below zero. And never wait for a finger to be reported gone: every button in `input.ts` registers with `letGo`, which lets go of it when the menu opens, when no finger is left, or when a new one lands.
- **Aiming** is shared with the story. `mp/sights.ts` has the sights, the eye and what is drawn over the picture, `mp/arms.ts` the guns. In a match kills unlock a sight; in the story `aim.ts` says which fit, and the toolman sells them (`gear.sight` is what is fitted).
- **The Valley** (`vale.ts`, map 8) is four areas of the story side by side: the quarry, the station, Carrow and the drowned village, 440 by 272 m. `buildSite(site, extra, true)` puts one place next to the others (`land.cell` says where, and which part of it is drawn), and `vale.ts` adds the roads, two farms, the railway line, ladders, graveyards and a deck on the chapel tower. The match does not build it: `tools/pipeline/vale.cjs` turns the measured place into numbers (`vdata.ts`): a thousand solid boxes, the pit and its ramps, the hills, where things may lie, and a net of about 9,700 points for bots, checked line by line. After changing the place: call `buildValley()` on a page, save `facts` (with `open`, `perch`, `LADDERS`, `DECK`) as JSON, and run `node tools/pipeline/vale.cjs vale.json src/mp/vdata.ts`.
- A place this big has its own rules in `Grid` (`Grid.wide`): solid things are only in lists, sorted by squares of four metres, and `Yard.way` asks no more than the squares a line goes through. On the page `nearby` and `thinOut` do the same for the camera and for what is drawn, and people further off than 96 m are not drawn at all.
- **Battle Royale** (`Game.arrive`, `land`, `royale`, `Fighter.trek`; the fire in `ring.ts`; what you see of it in `royal.ts`): stage 1 everybody points at the map, 2 they arrive, 3 it is on. Phase 1 only lasts until the bots are there. Groups are teams from 10 up, as in Last One Standing. Whoever has a friend on his feet goes down first and can be picked up; the dead can be dug up once at one of the four graveyards (`Game.graves` and `GRAVES` in `vale.ts` must agree). Companions that belong to nobody wait in three places. Bots more than 130 m from every person think half as often, and hurt each other less, so that somebody is left to meet.
- **On the ground:** whoever is down crawls and can fire what is left in the magazine, nothing more, except in Hold the Night, where he can reload (`Fighter.step`, `refill`, `squirm` for bots). Others only shoot at him while he shoots at them.
- **Shot at from far away:** `Fighter.startle`, for a hit and for a round that passes within three metres. Some shoot back, the others run for cover (`alert`, `dash`). In the Valley the way out of the fire (`exit`) comes before everything else, and every ladder in `Grid.wayA` leads down as well as up.
- **Marks** (`pings.ts`; `Fighter.tag`, `note`, `rally`, `bidden`): one to a person, on his own fighter. `spot` decides what is meant, nearest to the sight first: an enemy, something lying there, a grave, a place; twice quickly means danger. Bots mark whom they see (`call2`, one voice at a time) and go by a person's mark for half a minute.
- **Pitched roofs** note themselves in `gables` (`level.ts`); `vale.cjs` makes steps of 20 cm out of them that one can walk on.
- **What there is to want in a royale** (`Grade`, `Loot.rank`, `crate.ts`): guns and vests are worn, standard, strong or elite, which changes what a hit does, the magazine and the time to fill it. `Grade.luck` says what lies about; elite hardly ever does. The same gun in a better grade is taken by walking over it, another gun with the button. A vest (`what` 12) is carried first and put on with The Call's button in three and a half seconds (`suit`, `button`); it takes 70 in a hundred of a hit, 30 if it goes to the head, nothing of the fire.
- **Supply drops** (`Crate`): the first after 50 seconds, then one every minute or so, always under open sky and inside the next circle. Everybody sees the smoke, the mark and the sign on the map until it is empty. Ninety ticks beside it open it, unless another group stands there too.
- **Shots** show on both maps for five seconds (`listen`, `shots`), all but those of the quiet pistol. Bots go by `loudAt`.
- **Arriving**: the map comes up before the level is built (`pick` in `royal.ts`, called outside the `drawn.busy` check). Bots choose one after another (`Game.choose`), and everybody sees where.
- **Bots in a royale** never have nothing to do: `trek` is fire, friends, orders, graves, then a vest, a crate (`prize`), something better (`greed`), shots or one of you (`pursue`, never more than two after the same one), and then a walk. Two bots hurt each other less, far less where nobody sees them. In a fight they move after a few seconds (`held > 40`). Count anything that is not done every tick in `this.think`, not in `Yard.tick`: bots far away think every other tick, and half of the remainders would never come.
- **The end of a match** (`podium.ts`): after the last kill the best three groups stand on a stage of their own, far outside the map, as they look in the match (`figure`). `DANCE` holds the dances: where hips, hands and feet are on each beat of `party` in `audio.ts`.
- **Blood** (`src/gore.ts`, whole game): `Actor.fall` starts a `burst`. One mesh, drawn only while something flies. Options, Blood turns it off.
- **The banks of the Valley** are a list of heights (`Vale.hgt`, every two metres, baked from the ground as it is drawn). `Grid.land` reads it for the match, `bankAt` for the page. `Fighter.onBank` puts feet on it: up a gentle one, along a steep one, never above 3.4 m. A shot ends where it goes into a bank (`Grid.dug`, `overBanks`), and flies over everything lower.
- **Over things:** `Fighter.vault` looks for a wall, crate or sill up to 1.42 m in front of whoever jumps, and `leapTo` takes him over it, through the window, or up onto it. Bots do it whenever they would jump. `Grid.bar` says what is in the way.
- **Sliding:** crouching out of a full run (`Fighter.skid`; in the story `slideT` in `game.ts`). The pose is in `src/skid.ts`.
- **Kill cam** (`replay.ts`): the page records what drawing people needs, thirty times a second, and feeds it to `show` again. Nothing that happens in it counts: `on.*` is silent while `reel` is set. The last kill of a match is shown to everybody before the results.
- **Falling bodies** are the same everywhere: `src/doll.ts`. `arena` says what they can land on: the story's boxes, or `solids` from `yard.ts` in a match. `Actor.fall` takes the push and the place that was hit. Somebody too far away to go limp still comes down (`settle` in `people.ts`).
- **Hand-me-down** (`Game.hand`, `Fighter.handOn`): eight weapons, from the automatic down to a frozen fish. `Game.goal` is how many kills each of them takes.

## Adding a map

Boxes, ladders and slides go into `maps.ts` (`Yard.raise`), their surfaces into `yard.ts`, a card into `PLACE` in `main.ts`, and a picture of 800 by 375 into `public/a/map/mp_<name>.webp`. Decks should end on whole metres from the middle, so that no point of the net lies exactly on an edge.

## Building

- Needs Node 24. `npm run build` compiles the match first and then checks the types, because the types of the match come out of that compile (`src/mp/game/`, not kept in git).
- The project's public key is in `.env.production` and is meant to be seen.
- The publisher token registers each release with the free rooms. It is the repository secret `PURR_CONSENSUS_PUBLISHER_TOKEN` and belongs nowhere else. Without it the game still builds, but rooms do not open.
- Trying a room on one machine: `npx purr-relay`, then `mp.html?relay=ws://127.0.0.1:5280` on the dev server.

## Steps

1. **A room you can talk in.** Lock-up Nine, links, voice, leaving and coming back, fifty dummies to test phones. *Done.*
2. **One in the Chamber and Team Deathmatch.** Lock-up Nine and The Derrick, floors above floors, the first bots, blades and takedowns, scores, how you died, rematch, your own eyes as a switch, two sides in their colours, the list of open rooms, set-up in three pages with pictures of the maps. *Done.*
3. **Killstreaks, the rules panel, Capture the Flag.** Carrow Close, Strand's House, five kits with four new guns, five killstreaks, Toast as the flag. *Done.*
4. **Last One Standing, Attack and Defend.** Site 1, Site 2 and Harrow Command with doors, guards, things to find and companions. *Done.*
5. **Prop Hunt, Patient Zero.** Sixteen shapes, noises, decoys, wrong guesses that hurt; torches, fire bottles, doors to bar, a balance that finds its own middle. *Done.*
6. **Hold the Night** in The Regal. Waves, boards, doors with a price, guns on the walls, the power and the curtain, a better gun in the projector room, the snack bar, picking each other up, something large every fifth wave, Grandad every tenth. *Done.*
7. **Battle Royale** in The Valley, and Hand-me-down. Done.

## Decided

- Last One Standing is simply last one standing: any number of teams, big teams with bots. When time is up, most lives left wins. 15 minutes, 112 % health, 150 % speed, to start with.
- Bots are only there if somebody adds them before the match. They never have companions.
- Killstreaks: Crows 3, Ammo 4 (Toast brings it), Lights out 6, Burn line 8, The horde 10. The Call button sets them off. A and B are for companions.
- One in the Chamber: a blade kills in one hit. A quiet takedown from behind saves your bullet. Killing with a blade takes the other's bullet, if they had one unused, so you can hold more than one.
- Capture the Flag: no companions. Toast runs with the flag when it is dropped.
- Battle Royale: at most 50 people in all. Solo, pairs or quads. You point at the map to choose where you arrive, and see where friends point.
- Hold the Night: there is always enough ammo. Only other players can pick you up, companions cannot.
- You play as your own story character, in team colours, with your own companions evened out to one level. They keep their names.
- Voice starts without a helper server. A free one is added only if it proves necessary.
- Feed Grandad, Geese, Stampede and the Grandad streak are cut.
