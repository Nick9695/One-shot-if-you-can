# ONE SHOT: IF YOU CAN

**Fall from the sky. Shell each other. Mind the hole.**

A 3D turn-based tank artillery game that runs in your browser. Ride a shipping container out of a cargo plane, crash onto a floating island, then trade shells across ground that craters, collapses and gets rebuilt until one side is wreckage.

![A tank blowing apart as its driver is thrown clear](docs/destruction.jpg)

## Play it

1. Download or clone this repository.
2. Open `index.html` in a modern desktop browser.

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
- **The weather turns on you.** Drizzle grows into a thunderstorm, the wind bends every shot, and lightning marks its target a turn ahead.
- **Drivers learn their tanks.** Every match earns experience with the tank you used, saved in your browser.
- **Nobody goes quietly.** Turrets fly off in slow motion while the driver sprints for the edge and leaps off under an umbrella.

| The drop | The aim |
|---|---|
| ![A container falling from a cargo plane](docs/drop.jpg) | ![Lining up a shot at a rival tank](docs/aim.jpg) |
| **The arrival** | **The getaway** |
| ![Container doors blowing open to reveal a tank](docs/arrival.jpg) | ![A driver running away from the wreck](docs/getaway.jpg) |

## Game modes

| Mode | What happens |
|---|---|
| 1 vs computer | You against one rival, with difficulty from 1 to 10 |
| 1 vs 1 | Two players sharing one keyboard |
| 4 vs 4: wreck the team | Two teams, each sharing one stock of weapons. Last team standing wins |
| 4 vs 4: flag capture | Steal the other team's flag and drive it home. First to 2 wins |
| Battle royale | Eight tanks inside a closing storm |

In the eight-tank modes, one to eight people can take turns on the same computer. The computer fills the empty seats.

### Flag capture

![A red tank stealing the blue flag](docs/flag.jpg)

- Drive onto the enemy flag to grab it. You get a fresh burst of fuel for the run home, and take half damage while you carry it.
- Lose your tank and the flag drops where you fell. Your rivals can touch it to send it home, or it returns by itself after three rounds.
- Wrecked tanks parachute back in near their base, so a match is never over early.
- After 8 rounds, the team with the most flags wins. Damage breaks a tie.
- The ground still counts: walls and craters block a runner's way home.

## Controls

| Action | Input |
|---|---|
| Steer the container | `W` `A` `S` `D` or arrow keys (in 1 vs 1, player 2 uses the arrows) |
| Turn the turret | `A` `D` |
| Raise or lower the barrel | `W` `S` |
| Change power | `Q` `E` |
| Fine adjustment | Hold `Shift` |
| Choose a weapon | `1` to `6` |
| Fire | `Space` |
| Drive | Arrow keys |
| Look at the target | `C` |
| See the whole island | `B` |
| Look at the flags (flag capture) | `F` |
| Reset the camera | `V` |
| Orbit, pan, zoom | Drag, right-drag, mouse wheel |
| Pause, mute | `P`, `M` |

## Tanks

| Tank | Strength |
|---|---|
| Bulwark | The most armour, the least fuel |
| Magpie | Six-wheeled scout with double fuel and thin skin |
| Longneck | Shoots further and hits harder |
| Burrower | Blows bigger holes |

## Weapons

Thumper is always loaded. Pick five more before the match.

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

## Built with

- **JavaScript, HTML and CSS**, with no framework and no build step
- **[Three.js](https://threejs.org)** and WebGL for 3D rendering
- **Custom GLSL shaders** for the storm sky, cloud sea, smoke and fire
- **Web Audio API** for every sound, synthesised as you play
- **Local Storage** for driver experience and your last setup

The tanks, drivers, island and effects are all generated in code, so there are no model, texture or audio files to download.

## Project layout

| File | What it holds |
|---|---|
| `index.html` | Page, styles, input, sound and the game loop |
| `game.js` | Rules, turns, weapons, computer players, cameras and screens |
| `world.js` | Terrain, sky, weather and particles |
| `models.js` | Tanks, drivers, container and plane |
| `config.js` | Every gameplay value, ready to tweak |
| `vendor/three.js` | Three.js, bundled so the game works offline |

Want a different feel? Gravity, wind, damage, blast size and computer accuracy all live in `config.js`.

## Coming next

- More improvements from playtesting

## Credits

Created by **nikhi**.

Three.js is used under the [MIT License](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
