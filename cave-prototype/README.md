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

Choose **Story** or **Sandbox** on the start screen. Story begins at the cottage and leads through puzzle caves and eight mountain stages. Portals carry your tools, power-ups, and selected tool between chapters. Continue restores your chapter and gear from browser storage. Menu Restart starts Story at the cottage or resets Sandbox to the beginning of the same layout. **Esc** opens the menu, and Sandbox keeps its current cave when you switch modes in the same tab.

The Long Seam, the Drowned Grotto, and the Ember Crossing are adapted from Unity Levels 3, 5, and 6. Their terrain comes from the original scene seeds. The web route adds diggable seams, a submerged arch with air on both sides, and rock ledges spaced for the miner's regular jump.

The Old Quarry, Sandfall Cavern, and the Split Basin use the terrain and fluids of Unity Levels 4, 7, and 9. The Old Quarry descends through a clay-and-stone maze with a patrol spider. Sandfall Cavern adapts the original falling material into diggable sand and gives the lower pool a dry landing at the exit. The Split Basin keeps the full width and liquid pockets of the original map, trims the upper rows to fit the web terrain grid, and adds a jetpack route with a landing to refuel.

Beyond the Troll Den, swing across the Hanging Gallery, recover the drill to bore through the Flooded Mine, and refuel on the Cinder Shaft's ledges as you climb with the jet pack.

After the Split Basin, the wizard takes your gear in the Tollworks. Dig a way to the crate, leave it on the brass plate, and build speed in ball form to launch from the ramp and reach the shovel. The Twin Sluices asks you to cool two lava basins before practicing a spin jump over water. Both movement lessons let you swim back for another try. The grappling hook and drill return in the Wizard’s Lock, where a mid-shaft landing and two obsidian seals stand between you and the final portal.

Beyond the Wizard’s Lock, a slip at Whitecap Pass sends your gear down the mountainside. Use snowy ledges to brake and jump, time gusts in Gale Ridge, and cross the icy pools and summit gaps of the Frozen Divide. Digging through some snow patches exposes slippery ice underneath.

Frostbite Summit ends the mountain climb. Dig and roll through the tunnel, spin jump to the ice, hook the overhang, then fly up and drill through the obsidian. When the yeti raises a snowball, jump to the other pillar. Fire the hook from either pillar or use Hands twice on snow to scoop and throw. Get too close and he’ll toss you back down the mountain. He keeps the damage you’ve dealt. Defeat him to open the portal.

When you respawn, surviving bosses return to full health. Defeated bosses stay down.

The map timer counts active play and pauses in menus and during cutscenes and portal travel. Story shows each map’s time at its exit and adds up those times when you get home. The current map time and completed splits are saved with Story progress. In Classic Cave, landing on obsidian stops the timer.

The miner has three hearts. In the Long Seam, strike the patrolling spider twice with a tool or jump over it. A bite costs one heart. Lava costs one heart every quarter second. After you escape the lava, the fire still costs one heart per second until water or fast movement puts it out. Once oxygen runs out underwater, each additional second costs one heart. A hard landing can take one, two, or all three hearts, and deep water cushions a fall.

### Sandbox

**Open World** starts at a forest camp with empty hands. Head right to the shovel, descend to the first landing, then dig right through the dirt for the map. Follow the old mine east through the sand and the flooded cutting. Take the far ladder down and follow the lower track west past the camp and across the starting shaft. Climb up to the tool room, collect the pickaxe and break through to the shaft. Mine down to reach the first cave gallery. You can also explore the surface in either direction.

Open the field journal with **M**, controller **View** or the Map button. Pan with arrows, a stick or a drag. Zoom with the mouse wheel or bumpers. Press **P** or controller **A** to place or remove a pin at the crosshair. The journal remembers terrain, camps, entrances, bosses and uncollected finds you have seen.

At the foot of the starter shaft, look east for the wooden hatch. Break through and follow the webs west to a camp above the Spider Queen. Once you win Ball Roll, climb the east ladder and roll west through the narrow channel to Root Amber. Cut through the clay and open the bolt from inside to return to the first gallery. You can also discover the amber by digging down from above.

With the pickaxe, climb out of the mine and head east to the forest ladders. Cross the hanging bridge west, chop through the trunk and ride the cable to the camp on Bear Ridge. Jump over the charging bear and hit it from behind to earn **Spin Jump**. A running leap takes you to the heart container and the cable to the desert. If you miss, follow the lower bridge back to the ladder.

Head west to **Smuggler’s Cove**. Cross on sinking logs or swim to the island camp. The ladder by the island leads down to the gravity boots. The ship’s ladder leads up to Captain Black Gale. Defeat him and collect the **grappling hook** under the lantern. Fire straight up, reel in, jump right onto the spar and catch the zipline back to the pier.

East of the castle, climb down the oasis well. Shovel west through the **Sand Vault** and take the ladder down to the camp. Roll east through the low passage to pick up **Ball Boost**. Build speed until the trail lights up and jump at the gold marks. If you miss, climb back up for another run or dig east underneath the gap.

You can also dig into the causeway from the dune between the obelisks. Defeat the **Sun King** and take the drill beneath the winged sun. Bore through the turquoise tungsten on the right, then climb to the jungle or descend into the dungeons.

Swing across **Mangrove Crossing** by holding Up in the air near each vine and jumping off on the forward swing. If you miss, swim to the rungs. Rest by the jungle arch, then head east. Jump the River Coil’s lunge and strike while it recovers. Take the air tank at the shrine and let it fill before diving beneath the roots. Gravity boots let you walk along the bottom to the far ladder.

Climb out of the spring, swing west from the wet ladder and climb to the **glider** in the treetop. Hold Jump while falling to glide east into the mountains.

At Silver Pass, drill through the seam to reach Mirror Lake or climb the ladder, spin jump onto the ridge and glide over the ice. Rest at High Camp before climbing to the Yeti. Dodge between the ice and snow, then throw snowballs or fire the hook. If he throws you back down, climb out of the snowbank to resume the fight. Take the **jet pack** from the summit and fly west, stopping on the high ice ledge to refuel on your way to the heart.

Three heart containers and an echo crystal for surveying hidden chambers are scattered through the world.

Find the **Sled bearing** below the summit and fit it into the arch on the Sky ledges beside the heart. The arch leads to a hidden chapel. Walk east to unbolt the door from inside, descend the stairs to the west and drop down the broken bell shaft east of the campfire.

Dodge the wizard’s bolts and collect the **royal vault key** in his gallery. Take the east ladder down, rest at the crypt fire and drill east through the tungsten. Approach the door with the key. Jump or fly over the Usurper King’s shockwaves and claim the crown between the banners. You can keep exploring after the fight.

You can also reach the castle on foot. At the desert moat, cross the drawbridge and climb to the throne room, or scale the outer towers to reach the battlements. The east wing stairs lead down to the dungeons. Look for cracked masonry near the gate for a shortcut. You can also reach the dungeons from the forest by climbing down the first ladder and heading east through the caves.

The field journal tracks **12 lost relics**. Each find restores your hearts and stays checked on the chart. The echo crystal can reveal pockets under soft seams. Look for an old mine passage near the first shaft, the split aqueduct under the jungle and the flooded chapel below the beach.

- In Copper Run, roll off the ore ramp. At Broken Mill, time a westward jump. In Glacier Run, build speed on the downhill ice. Lower paths lead back for another try.
- In the flooded ruins, the air tank buys time to dig a return passage. With gravity boots, use the ladders to climb out. Spin jump onto the high ruins to find shorter routes up.
- In the loft, mine and frost chimney, reel up to the wood beams and glide across. Return with the jet pack for a direct approach. Bore through the turquoise ore in the lift shafts to connect galleries permanently.

Five relics also power two-way portals. Stand in the arch and press **Up** to fit the matching relic at either end. Press **Up** again to travel. The dungeon, jungle and mountain arches can send you back to a hidden room on an earlier route. Lift the bolt from inside or dig your way out to open a permanent shortcut. The deep crypt link requires a visit to both ends first. The field journal shows visited portals as rings and keeps secret landings hidden until you arrive. Installed relics still count toward the twelve finds.

| Relic | Portal pair |
| --- | --- |
| Root amber | Forest camp ↔ Castle dungeons |
| Diver’s bell | Beach ↔ Jungle |
| Frost plume | East forest ↔ Mountains |
| Mill gear | Castle crypt ↔ Frost Chimney |
| Sled bearing | Castle stairs ↔ Sky ledges |

The world covers 640 × 160 tiles. Distant terrain keeps its edits while physics and rendering follow the player. **New world** changes the underground layout. Open World autosaves one world in this browser using IndexedDB. Continue resumes at your last camp with your gear, excavations, fluids, pins and boss victories. Visit a fire to recover health. Restart replaces this world with a fresh copy of the same seed. Classic Cave stays in memory for the current tab only.

#### Classic Cave

You start on a sloped ledge with Hands equipped. Walk uphill to pick up the pickaxe, then hold **E** as you approach a wall to cut a tunnel you can walk through. The pickaxe reaches one tile in any direction. Click or touch to aim. Left and right swings can hit two adjacent tiles in the same column at the miner’s height. Holding a vertical and horizontal direction together targets the diagonal corner and the two tiles that share its inside edges. Straight up and down, each swing hits one tile. Clay takes one strike, stone two, and obsidian three. The outer bedrock rim holds the world closed.

The reservoir is to the left of the starting ledge, across the lava basin. Jump the basin after cooling it or tunnel underneath to reach the clay bank from below. Breaching the bank releases water that turns exposed lava into solid obsidian.

Head right past the ball roll pickup to reach knee-deep snow, ice, gravel, and a wooden bridge over a swamp. Snow slows you down and cushions landings. Ice keeps you sliding much farther than gravel. The swamp flows and is slower to swim through than clear water. Use a shovel for snow and gravel, or a pickaxe or drill for ice and wood.

### Controller and Steam Deck

Use a standard gamepad layout (Steam Input's Gamepad template on Deck). Press a direction to show controller prompts. Keyboard and mouse input restores the desktop prompts without changing your saved aiming preference.

| Input | Action |
| --- | --- |
| Left stick or D-pad | Move, climb, grab a vine with Up, reel a rope in or out, or aim in eight directions |
| Right stick | Aim independently, including while backing up. Scroll the final times after the rescue. |
| A | Jump, swim, jump off a rope, skip a cutscene, or select a menu option |
| B | Hold to crouch or go back in a menu |
| X | Toggle ball form, including midair. Double-tap Down also works. |
| Y | Toggle level hints |
| RT | Use the tool, throw, carry or drop. Press again to release the hook. |
| LT | Fly with the jet pack |
| LB / RB | Cycle through unlocked tools |
| Right stick click | Toggle target tiles |
| Menu / Start | Pause or resume |

Use the D-pad or left stick to move the cyan focus outline. In Story, **Restart level** keeps your chapter. **Restart story** asks for confirmation before replacing your save. In Classic Cave, **New cave** generates another layout. The game pauses if the active controller disconnects or the game window loses focus during controller play.

### Keyboard, mouse and touch

| Action | Control |
| --- | --- |
| Run | A / D or left / right arrows |
| Crouch or stand | Hold S / Down to crouch. Release to stand when there’s enough headroom. W / Up exits ball form. |
| Jump | Space |
| Fly with the jet pack | Hold F, hold the right mouse button in Mouse aim, or hold Fly on touch. Land and release to refuel. |
| Swim up | Hold Space, W, or Up while in water. With Gravity Boots, press Space to jump off the bottom. |
| Choose an unlocked tool | Scroll or click a badge. Press 1 for Hands, 2 for Shovel, 3 for Pickaxe, 4 for Grappling hook, or 5 for Drill. |
| Choose aim controls | The toolbar button switches between Keyboard aim and Mouse aim. WASD still controls movement in both modes. |
| Show or hide level hints | Press H, use the arrow beside the timer, or change **Level hints** in the menu. Your browser remembers the setting. |
| Use the selected tool | Press Ctrl or E, or left-click. Mouse aim follows the cursor. In Keyboard aim, use W / S or Up / Down to aim vertically and add Left / Right for a diagonal. |
| Backpedal | In Keyboard aim, hold Alt with A / D or Left / Right to move backward while facing the other way. |
| Show targeted tiles | G or the crosshair button. Gold marks the first tile, and cyan marks additional tiles. |
| Carry or drop a crate | Equip Hands and aim at a nearby crate. Use Hands once to pick it up, then again to drop it. |
| Throw a snowball | Use Hands while standing on snow to scoop one up. Aim and use Hands again to throw. |
| Grapple | Fire the hook at stone or wood. It bounces off foundation, obsidian, and bedrock. Hitting an enemy deals half a heart of damage and retracts the hook. Hold W / Up to reel in or S / Down to pay out rope. Press Space to jump off, or use the hook again to release. |
| Restart the same layout | Ctrl+R or the circular arrow |
| Generate another layout | New cave |

Hands take many strokes to dig through sand or snow. The shovel digs grass, dirt, sand, clay, and snow. Use the pickaxe or drill for harder terrain. The pickaxe can smash crates. Dropped crates carry the miner’s momentum and shatter on hard impacts. Switching tools puts a carried crate down when there’s room and releases an active grapple. The rope wraps around rock as you swing, and the hook comes loose if you mine away its anchor.

Touchscreens have movement, jump/swim, and tool controls. The miner sinks slowly when idle in water and has 12 seconds of oxygen while their head is underwater. Reaching air refills it. Icy mountain water turns the miner blue and slows them until two seconds after they get out. Swamp mud stains them for two seconds after leaving, and wet clothes dry over three seconds. Thin lava residue is safe to cross. Your tunnels survive a respawn.

## Power-ups

Touch a glowing pickup to unlock it. The pickaxe, shovel, drill, and grappling hook equip when collected. If you’re carrying a crate and there’s no room to drop it, the new tool equips once you put the crate down. The gear panel points to the nearest missing upgrade. The pickaxe and ball roll sit uphill to the right of spawn, and spin jump sits downhill to the left. Look for the shovel, jet pack, drill, and grappling hook on dry ledges in Classic Cave. In Story, recover the pickaxe in the Burrow and the shovel in the Sluice.

| Pickup | How to use it |
| --- | --- |
| Ball roll | Double-tap S / Down on the ground or in the air. W / Up returns you to standing. Hold Shift for a temporary roll. A fast roll can launch off a crest. |
| Spin jump | Hold left or right as you press Space. The miner spins and falls more slowly until landing. |
| Jet pack | Hold F to thrust above water and steer left or right. The tank holds three seconds of thrust. Land and release F to recharge. |
| Pickaxe | Strike reachable clay, stone, or obsidian. |
| Drill | Hold Ctrl, E, or the left mouse button to bore. Steer with the direction keys in Keyboard aim or move the mouse in Mouse aim. An overheated drill pauses for 2.5 seconds in air. Water cools the bit while you drill and shortens the pause. |
| Grappling hook | Fire at rock. Use Up and Down to adjust the rope and Space to jump off. |
| Gravity Boots | Run and jump normally on the cave floor underwater. You still need to surface for air. |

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
