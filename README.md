# ONE SHOT: IF YOU CAN

**Fall from the sky. Shell each other. Mind the hole.**

A 3D turn-based tank artillery game that runs in your browser. Ride a shipping container out of a cargo plane, crash onto one of six floating islands, then trade shells across ground that craters, collapses and gets rebuilt until one side is wreckage.

![A tank blowing apart as its driver is thrown clear](docs/destruction.jpg)

## Play it

**[Play in your browser](https://nick9695.github.io/One-shot-if-you-can/)**. It works on computers, phones and tablets. On a phone, turn it sideways.

Or run your own copy:

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

There is nothing to install, no build step, and no internet connection needed.

To run it from a local server instead:

```bash
python -m http.server 8123
```

Then open `http://localhost:8123`.

## What makes it different

- **You choose where you land, roughly.** Nudge your container on the way down, but the wind gets a say too.
- **The ground is a weapon.** Every blast leaves a real crater. Dig deep enough and you open a hole straight through the island, taking any tank above it down too.
- **You can build as well as destroy.** Some shells raise hills and walls for cover.
- **The weather turns on you.** Eight kinds, picked at random and changing as you play. Wind bends every shot and gusts nudge it off target.
- **You can see where it lands.** The dotted path runs all the way to a live target on the ground. The ring around it shows how far a gust could push the shell.
- **Drivers learn their tanks.** Every match earns experience with the tank you used, saved in your browser.
- **Nobody goes quietly.** Turrets fly off in slow motion, then the driver picks one of ten silly ways out: a smoking jetpack, a bicycle with one good wing, a magic trick, a hole in the ground and more.
- **Winners dance.** On the roof of their own tank, with fireworks.

| The drop | The aim |
|---|---|
| ![A container falling from a cargo plane](docs/drop.jpg) | ![Lining up a shot at a rival tank](docs/aim.jpg) |
| **The arrival** | **The getaway** |
| ![Container doors blowing open to reveal a tank](docs/arrival.jpg) | ![A driver escaping on a bicycle with one good wing](docs/getaway.jpg) |
| **The weather** | **The victory dance** |
| ![A blizzard on the frozen island](docs/weather.jpg) | ![The winning driver dancing on top of their tank](docs/dance.jpg) |

## Game modes

| Mode | What happens |
|---|---|
| 1 vs computer | You against one rival, with difficulty from 1 to 10 |
| 1 vs 1 | Two players sharing one keyboard or one touchscreen |
| 4 vs 4: wreck the team | Two teams, each sharing one stock of weapons. Last team standing wins |
| 4 vs 4: flag capture | Steal the other team's flag and drive it home. First to 2 wins |
| Battle royale | Eight tanks inside a closing storm |

The eight-tank modes use a bigger battlefield. In them, one to eight people can take turns on the same device. The computer fills the empty seats.

### Move or attack

In 4 vs 4, each turn is one or the other. Drive up to 48 metres (more in flag capture) and the turn is spent, or stay put and fire.

In wreck the team, tempers fray after round 8: every hit hurts 20% more each round, so nobody hides forever.

### Flag capture

![A red tank stealing the blue flag](docs/flag.jpg)

- Drive onto the enemy flag to grab it. You get a fresh burst of fuel for the run home, and take half damage while you carry it.
- Lose your tank and the flag drops where you fell. Your rivals can touch it to send it home, or it returns by itself after three rounds.
- Wrecked tanks parachute back in near their base, so a match is never over early.
- After 8 rounds, the team with the most flags wins. Damage breaks a tie.
- The ground still counts: walls and craters block a runner's way home.

## Maps

Pick one, or let the game surprise you.

| Map | What to expect |
|---|---|
| Soggy Moor | Green hills, mud and rain |
| Dry Biscuit | Stepped desert ridges and sandstorms |
| Cold Shoulder | A frozen lake ringed by snowy hills |
| Old Kettle | A volcano rim around a hole you can be knocked into |
| Two Slices | Two islands joined by one narrow bridge |
| Long Drop | High plateaus split by a deep canyon |

## Weather

| Weather | What it does |
|---|---|
| Clear skies | Light wind |
| Heavy rain | Wet ground makes bigger craters |
| Thunderstorm | Strong wind, and lightning marks its target first |
| Hailstorm | Lumps of ice hit three marked spots each turn |
| Blizzard | Strong gusts, and tanks drive less far |
| Sandstorm | The fiercest wind |
| Thick fog | Calm air, but hard to see |
| Twister | Bends shells that pass it and throws tanks it touches |

## Controls

| Action | Input |
|---|---|
| Steer the container | `W` `A` `S` `D` or arrow keys (in 1 vs 1, player 2 uses the arrows) |
| Turn the turret | `A` `D` |
| Raise or lower the barrel | `W` `S` |
| Change power | `Q` `E` |
| Fine adjustment | Hold `Shift` |
| Choose a weapon | `1` to `8` |
| Fire, or end a move | `Space` |
| Drive | Arrow keys |
| Look at the target | `C` |
| See the whole island | `B` |
| Look at the flags (flag capture) | `F` |
| Reset the camera | `V` |
| Orbit, pan, zoom | Drag, right-drag, mouse wheel |
| Pause, mute | `P`, `M` |

### On a phone or tablet

![Playing with the touch controls on a phone](docs/phone.jpg)

| Action | Touch |
|---|---|
| Steer the container, then aim | Left pad: tap to nudge, hold to sweep |
| Drive | Right pad |
| Change power | Slide the power bar |
| Choose a weapon | Tap its picture |
| Fire, or end a move | The big button |
| Look around | Drag with one finger |
| Pan and zoom | Two fingers |
| Target, island, tank and flag views, pause | Buttons under the wind |
| Skip a scene | Tap the battlefield |

Sound on or off is in the pause menu.

## Tanks

| Tank | Strength |
|---|---|
| Bulwark | The most armour, the least fuel |
| Magpie | Six-wheeled scout with double fuel and thin skin |
| Longneck | Shoots further and hits harder |
| Burrower | Blows bigger holes |

## Weapons

Thumper is always loaded. Pick seven more from 28 before the match, or press **Surprise me**.

| Weapon | Effect |
|---|---|
| Thumper | A plain shell that never runs out |
| Trident Rain | Splits into five at the top of its arc |
| Mole Charge | Burrows in, then blows a deep pit |
| Rampart | Raises a hill where it lands |
| Palisade | Throws up a long earth wall |
| Ember Sack | Scatters fires that burn for several turns |
| Pebblejack | Bounces, bursting three times |
| Storm Caller | Calls down lightning |
| Shockdrum | Little damage, enormous shove |
| Lodestone | Bends toward a tank on the way down |
| Tin Umbrella | Shields you instead of shooting |
| Big Regret | One enormous bang. Stand well back |
| Rolling Pin | Rolls downhill until it finds somebody |
| Marching Band | Six blasts stomp forward in a row |
| Mail Drop | Seven parcels fall where it lands |
| Triple Toot | Three shells in a fan |
| Moving Day | Somebody drops a piano. Mind the pedals |
| Plughole | Sucks every tank nearby together, then pops |
| Cold Snap | Freezes tanks: no driving, weak shots, two turns |
| Hop Ticket | You land where the shell lands |
| Tea Break | Skip the shooting, mend the tank |
| Long Ruler | Flies dead straight. No drop, no wind |
| Angry Hive | Bees. They stay for three turns |
| Grumble | An earthquake. Shakes every tank for yards around |
| Borrowed Bolts | What it takes off them, it bolts onto you |
| Trapdoor | Opens a deep shaft. Thin ground opens right through |
| Party Popper | Bursts, then the bits burst too |
| Sleeping Dog | A mine. Naps until a rival drives too close |
| Twister Jar | Lets a twister out where it breaks. Three turns |

## Built with

- **JavaScript, HTML and CSS**, with no framework and no build step
- **[Three.js](https://threejs.org)** and WebGL for 3D rendering
- **Custom GLSL shaders** for the storm sky, cloud sea, smoke and fire
- **Web Audio API** for every sound, synthesised as you play
- **Local Storage** for driver experience and your last setup

The tanks, drivers, islands and effects are all generated in code, so there are no model, texture or audio files to download.

## Project layout

| File | What it holds |
|---|---|
| `index.html` | Page, styles, input, sound and the game loop |
| `game.js` | Rules, turns, weapons, computer players, cameras and screens |
| `world.js` | Maps, terrain, sky, weather and particles |
| `arsenal.js` | The second shelf of weapons, mines and the twister |
| `antics.js` | Drivers' exits, victory dances and fireworks |
| `touch.js` | Touch controls for phones and tablets |
| `models.js` | Tanks, drivers, container and plane |
| `config.js` | Every gameplay value, ready to tweak |
| `vendor/three.js` | Three.js, bundled so the game works offline |

Want a different feel? Gravity, wind, damage, blast size and computer accuracy all live in `config.js`.

## Coming next

- More improvements from playtesting

## Credits

Created by **nikhi**.

Three.js is used under the [MIT License](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
