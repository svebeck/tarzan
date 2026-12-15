# Basalt Hollow

A small side-view cave built with TypeScript, Three.js, and Rapier 2D.

## Run locally

From this directory, with Node.js 24 and pnpm installed, run:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite in a browser with WebGL 2 support.

## Play

You start on a sloped ledge. Run right into the caves and hold **E** as you approach a wall to cut a tunnel you can walk through. Hold the mouse or touch nearby terrain to aim a cut. Clay takes one strike, stone two, and obsidian three. The outer bedrock rim holds the world closed.

The reservoir is to the left of the starting ledge, across the lava basin. Jump the basin after cooling it or tunnel underneath to reach the clay bank from below. Breaching the bank releases water that turns exposed lava into solid obsidian.

| Action | Control |
| --- | --- |
| Run | A / D or left / right arrows |
| Jump | Space |
| Swim up | Hold Space, W, or Up while in water |
| Choose a tool | 1 for Hands, 2 for Pickaxe, 3 for Drill once collected, or click the loadout |
| Use the selected tool | Hold the mouse on a spot, or hold E to aim with the movement keys |
| Dig up or down | Hold W or S with E. Add A or D for a diagonal cut. |
| Restart the same layout | R or the circular arrow |
| Generate another layout | New cave |

Touchscreens have movement, jump/swim, and tool controls. The miner has 12 seconds of oxygen while their head is underwater. Reaching air refills it. Touching lava or running out of oxygen returns the miner to the ledge and preserves your tunnels.

## Power-ups

Touch a glowing pickup to unlock it. The gear panel points to the nearest missing upgrade. Ball roll sits uphill to the right of spawn and spin jump downhill to the left. Look for the jet pack and drill on dry ledges elsewhere in the cave.

| Pickup | How to use it |
| --- | --- |
| Ball roll | Hold Shift and steer to gather speed. A fast roll carries you into the air over a crest. Jump while rolling for a deliberate launch. |
| Spin jump | Hold left or right as you press Space. The miner spins and falls more slowly until landing. |
| Jet pack | Hold F to thrust and steer left or right. The tank holds three seconds of thrust. Land and release F to recharge. |
| Drill | Equip it in the loadout and hold E or click to bore straight ahead. Hold X to equip and use it with the movement keys. Release and press again to aim a new cut. |

On touchscreens, tap a tool in the loadout and use the direction buttons to aim. Upgrades survive a respawn. Restarting or generating a cave puts them back on their ledges.

## Terrain port

The generator follows the original Unity random fill, in-place eight-neighbor smoothing, four-neighbor region cleanup, and nearest-room passage carving. The web version uses a repeatable JavaScript seed, a 100 × 62 grid, and a reserved starting grotto. The 16 marching-squares cases come from the original mesh generator, including the two joined-diagonal cases. Three.js draws the cave faces and extruded edges with the original rock texture. Rapier uses those same edges for collision. Digging and cooling lava invalidate the affected 16 × 16 chunks.

## Check and build

```sh
pnpm test
pnpm build
pnpm preview
```

The gameplay tests use the same material simulation and Rapier character as the browser. The production build is written to `dist/`.
