# Basalt Hollow

A small side-view cave built with TypeScript, Three.js, and Rapier 2D.

## Run locally

From this directory, with Node.js 24 and pnpm installed, run:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite in a browser with WebGL 2 support.

Append `?centipede`, `?ghost-ship`, `?scarab`, `?orchid`, `?bellwing`, `?locksmith`, `?sentries`, `?echo-king` or `?choir` to the development URL to try an Expedition encounter in its own room. The Locksmith preview includes the three tomb runes so you can also try the Seven Flights. Reload to retry. These previews leave campaign saves untouched.

The **Iron Centipede** guards an extra heart in the Old Timberworks. After winning Ball Roll from the Spider Queen, roll east through the drain off the ladder. Dig a soft seam to jam the engine or dodge its jaws and strike the exposed turquoise joints.

## Play

Choose **Story**, **Expedition** or **Goldshaft** on the start screen. Press **Esc** to switch modes. Story begins at the cottage. Portals carry your gear between chapters, and Continue restores your chapter and equipment. Expedition saves its connected world separately. Goldshaft is an endless mine with a surface market and its own save. See the [lore notes](LORE.md) for the connections between the three journeys.

Start as the **Hearthkeeper**. Bring your family home in Story to unlock the **Wayfarer**, or defeat the Choir Below in Expedition to unlock the **Tinkerer**. You can earn either character first and use them in both modes. Unlocks stay in this browser when you restart or generate a new world.

The Long Seam, the Drowned Grotto, and the Ember Crossing are adapted from Unity Levels 3, 5, and 6. Their terrain comes from the original scene seeds. The web route adds diggable seams, a submerged arch with air on both sides, and rock ledges spaced for the miner's regular jump.

The Old Quarry, Sandfall Cavern, and the Split Basin use the terrain and fluids of Unity Levels 4, 7, and 9. The Old Quarry descends through a clay-and-stone maze with a patrol spider. Sandfall Cavern adapts the original falling material into diggable sand and gives the lower pool a dry landing at the exit. The Split Basin keeps the full width and liquid pockets of the original map, trims the upper rows to fit the web terrain grid, and adds a jetpack route with a landing to refuel.

Beyond the Troll Den, swing across the Hanging Gallery, recover the drill to bore through the Flooded Mine, and refuel on the Cinder Shaft's ledges as you climb with the jet pack.

After the Split Basin, the wizard takes your gear in the Tollworks. Dig a way to the crate, leave it on the brass plate, and build speed in ball form to launch from the ramp and reach the shovel. The Twin Sluices asks you to cool two lava basins before practicing a spin jump over water. Both movement lessons let you swim back for another try. The grappling hook and drill return in the Wizard’s Lock, where a mid-shaft landing and two obsidian seals stand between you and the final portal.

Beyond the Wizard’s Lock, a slip at Whitecap Pass sends your gear down the mountainside. Use snowy ledges to brake and jump, time gusts in Gale Ridge, and cross the icy pools and summit gaps of the Frozen Divide. Digging through some snow patches exposes slippery ice underneath.

Frostbite Summit ends the mountain climb. Dig and roll through the tunnel, spin jump to the ice, hook the overhang, then fly up and drill through the obsidian. When the yeti raises a snowball, jump to the other pillar. Fire the hook from either pillar or use Hands twice on snow to scoop and throw. Get too close and he’ll toss you back down the mountain. He keeps the damage you’ve dealt. Defeat him to open the portal.

In Story, death returns you to the last checkpoint or the level entrance. Pickups since the checkpoint return to their original locations. Regular enemies return and unfinished boss fights reset. Defeated bosses stay down and dug tunnels stay open.

The map timer counts active play and pauses in menus and during cutscenes and portal travel. Story shows each map’s time at its exit and adds up those times when you get home. The current map time and completed splits are saved with Story progress.

The miner has three hearts. In the Long Seam, strike the patrolling spider twice with a tool or jump over it. A bite costs one heart. Lava costs one heart every quarter second. After you escape the lava, the fire still costs one heart per second until water or fast movement puts it out. Once oxygen runs out underwater, each additional second costs one heart. A hard landing can take one, two, or all three hearts, and deep water cushions a fall.

### Expedition

Expedition starts by the cottage fire between two forest bluffs. Three heavy footsteps scatter the birds and your child cries for help. Three stronger tremors shake the cottage. Dirt breaks away in waves to expose the tunnels under the house, and the boards over the shaft give way. This glimpse leaves your exploration map untouched. Your hero then walks over to collect the shovel. Skip intro takes you straight to the walk. You can play either mode first. Continue returns you to camp.

Head right to the ladder, descend to the first landing, then dig right through the dirt for the map. Follow the roots east, climb down and double back west to the next ladder. Descend again and head east through the sand and the flooded cutting. Take the quarry ladder down and follow the lower track west past the camp and across the starting shaft. Climb up to the tool room, collect the pickaxe and break through to the shaft. Mine down to reach the first cave gallery or return to camp and cut through either bluff to explore the surface.

Enemy strength is fixed by the encounter. Early wolves have 3 HP, the upper castle's black knights have 10 and the royal guards have 12. Knights brace as soon as they recover. Wait for the shield to drop, strike from behind or use the drill. A blocked swing only deals half a heart.

| Expedition weapon | Clean hit | With upgrade |
| --- | ---: | ---: |
| Shovel | 1 | 1.5 with Gravedigger |
| Pickaxe | 1.5 | 3 with Stonebreaker |
| Drill | 2 | 2.5 with Frostbite |
| Grappling hook | 0.5 | 1 with Longshot |

Strike the bear’s back and the Viper’s glowing venom gland. The Bellwing’s exposed clapper takes four damage from a snowball or upgraded hook, three from a regular hook.

<details>
<summary>Expedition enemy health by habitat</summary>

| Habitat | Patrols and ambushes (HP) |
| --- | --- |
| Caves | Bat 2, spider 2 (lower galleries 3), troll 6 |
| Forest | Wolf 3, bandit 4, valley bear 8 |
| Coast | Crab 3, pirate 4, gunner 4, shark 5 |
| Desert | Scorpion 4, living cactus 4, mummy 6 |
| Jungle | Piranha 1, monkey 4, snake 4, crocodile 6 |
| Mountains | Ice bat 3, ice gnome 4, small cave troll 4, ice spider 5, snow ram 6 |
| Castle | Skeleton archer 4, swordsman 5, axeman 7, vampire 8, black knight 10 |
| Deep tunnels and dungeons | Piranha 2, spider 4, bandit 6, snake 6, swordsman 7, axeman 9, royal guard 12 |

The six seal guardians are the Spider Queen (42 HP), Old Bristleback (44), the Last Helmsman (48), the Sun Scarab (54), the Orchid Viper (64) and the Bellwing (80). The optional Iron Centipede has 36 HP. The Royal Locksmith has 96 HP, the Echo King has 120 and the Choir Below has 174.

</details>

Open the field journal with **M**, controller **View** or the Map button. Pan with arrows, a stick or a drag. Zoom with the mouse wheel or bumpers. Press **P** or controller **A** to place or remove a pin at the crosshair. The journal remembers terrain, camps, entrances, bosses and uncollected finds you have seen.

At the foot of the starter shaft, look east for the wooden hatch. Break through and follow the webs west to a camp above the Spider Queen. Once you win Ball Roll, climb the east ladder and roll west through the narrow channel to Root Amber. Cut through the clay and open the bolt from inside to return to the first gallery. You can also discover the amber by digging down from above.

With the pickaxe, climb out of the mine and head east to the forest ladders. Cross the hanging bridge west, chop through the trunk and ride the cable to the camp on Bear Ridge. Jump over the charging bear and hit it from behind to earn **Spin Jump**. A running leap takes you to the heart container and the cable to the desert. If you miss, follow the lower bridge back to the ladder.

Head west to **Smuggler’s Cove**. Cross on sinking logs or swim to the island camp. Dive for Gravity Boots and walk against the current to board **The Silent Bell**. Jump the Last Helmsman’s waves, duck his high cut and strike when he becomes solid. At half health the bell rings twice. Collect the **grappling hook** under the lantern. Fire straight up, reel in, jump right onto the spar and catch the zipline back to the pier.

East of the castle, climb down the oasis well. Shovel west through the **Sand Vault** and take the ladder down to the camp. Roll east through the low passage to pick up **Ball Boost**. Build speed until the trail lights up and jump at the gold marks. If you miss, climb back up for another run or dig east underneath the gap.

You can also dig into the causeway from the dune between the obelisks. Follow the east ladder down through the dungeon galleries. At the Bottomless Shaft, ride the cable and jump back across the timbers or take the ladders along the west wall. Rest at the fire beneath the last ladder. Jump the **Sun Scarab’s** sparks and charge, then strike its furnace when the shell opens. Take the drill and bore east through the turquoise tungsten. The chain lift returns to the jungle ladder.

Swing across **Mangrove Crossing** by holding Up in the air near each vine and jumping off on the forward swing. If you miss, swim to the rungs. Rest by the jungle arch, then head east. Dodge the **Orchid Viper’s** venom, duck its bite and strike the glowing gland beneath its jaw. Take the air tank at the shrine and let it fill before diving beneath the roots. Gravity boots let you walk along the bottom to the far ladder.

Climb out of the spring, swing west from the wet ladder and climb to the **glider** in the treetop. Hold Jump while falling to glide east into the mountains.

At Silver Pass, drill through the seam to reach Mirror Lake or climb the ladder, spin jump onto the ridge and glide over the ice. Rest at High Camp before climbing to the **Bellwing**. Jump the three ice waves and duck under the talons. Below half health the owl swoops twice. When it lands, throw snowballs or fire the hook at the glowing clapper. If you fall, climb out of the snowbank to resume the fight. Take the **jet pack** from the summit and fly west, stopping on the high ice ledge to refuel on your way to the heart.

Eight heart containers can raise your maximum health from three to eleven. The first is on the quarry ledge in the shovel mine. Look for two gold chests along the way to the pickaxe. The echo crystal helps you survey hidden chambers.

Find the **Sled bearing** below the summit and fit it into the arch on the Sky ledges beside the heart. The arch leads to a hidden chapel. Walk east to unbolt the door from inside, descend the stairs to the west and drop down the broken bell shaft east of the campfire.

In the Locksmith’s gallery, move as soon as each spectral key appears overhead. Jump the low throw, duck its return and strike the glowing keyhole between attacks. After the Locksmith falls, collect the **royal vault key** where he stood. Take the east ladder down and rest at the crypt fire. West of the fire, a split floor covers the staircase to the Old King’s Tomb. Approach it to fit your runes. Empty sockets stay visible until you return with the rest. The map’s Gear panel tracks each rune. As you carry the key down the Seven Flights, the brass stamps light up and sound in turn. They mark your descent and can be skipped.

- **Tide** lies underwater beyond the air dome in the Sunken Cathedral.
- **Ember** rests on a cooling island in the western Molten Abyss. Collect the Thermo Suit at the foot of the caldera ladder before diving beneath the basalt.
- **Frost** sits on the narrow ice shelf just below the top of the Frozen Observatory.

When the floor opens, descend the spiral stairs. Dive beneath the two lava siphons, cooling off on the island between them. Drill east through the tungsten. Approach the door with the key. The Vault Sentries take turns. Jump over the low lance charge, duck the high thrust and jump the bell’s ground wave. Strike during recovery. When both fall, the Echo King rises. Jump the sceptre strike and duck the sapphire bolts. At half health the King casts twice, so stay low for the second pulse. Follow the breach west to face the Choir Below.

Collect the **crown** to see Expedition’s ending. Listen for three knocks and watch the stone beneath your feet. You can keep exploring after the scene. The shell stays in the floor on return visits.

Run clear of the leap and jump the landing wave. Cross behind the glowing hand during the volley and move off rising stones before they erupt. When the three masks sing, duck the high notes. At half health, the furnace flares before the last note. Jump it and strike during the recovery. You can keep exploring after the fight.

You can also reach the castle on foot. At the desert moat, cross the drawbridge and jump from the raised landing onto the stairs to the throne room. Double back up the tower stairs through the royal chambers to reach the battlements. The east wing stairs lead down to the dungeons. Look for cracked masonry near the gate for a shortcut. You can also reach the dungeons from the forest by climbing down the first ladder and heading east through the caves.

The field journal tracks **12 lost relics**. Each find restores your hearts and stays on the chart. The echo crystal can reveal pockets under soft seams. Look for an old mine passage near the first shaft, the split aqueduct under the jungle and the flooded chapel below the beach.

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

In Expedition, death returns you to camp. You keep gear, heart containers, relics, defeated bosses, shortcuts, excavations and map progress. Temporary brews expire. Regular enemies return when you die or rest at a campfire.

**Lost backpack** · Half your gold, rounded down, drops on your last safe footing. Look for the pack on the map and walk over it to recover the gold. If the ground disappears or floods, the pack moves to camp. Die again before reaching it and the previous pack is lost.

The world covers 640 × 256 tiles. Distant terrain keeps its edits while physics and rendering follow the player. **New world** changes the underground layout. Expedition autosaves one world in this browser using IndexedDB. Continue resumes at your last camp. Visit a fire to recover health and set your respawn point. Restart replaces this world with a fresh copy of the same seed.

### Goldshaft

**Gear** ([Phase 16](GOLDSHAFT-ROADMAP.md)) lets you combine one piece of rare equipment and one artifact. Press **L**, tap **Gear** or hold **Y** on a controller. Select an item to equip it, or select it again to clear that slot. Finds never replace your choices automatically. Both slots persist through death and reload. Earlier saves get credit for chests already opened.

| Guardian chests opened | Equipment | Effect |
| --- | --- | --- |
| 1 | Rivet Gloves | Swing shovel and pickaxe 25% faster |
| 2 | Kestrel Jets | Spend 25% less fuel flying |
| 3 | Frost Chuck | Generate 35% less drill heat |
| 4 | Warden Plate | Halve knockback from enemy hits |

| First cache in | Artifact | Effect |
| --- | --- | --- |
| Sunken Reservoir | Tide Pearl | Use half as much air underwater |
| Glowcap Forest | Lodestone | Collect loose minerals up to 3 m away through open space |
| Buried Keep | King’s Penny | Gain 1 extra gold per mineral pickup |
| Echo Cathedral | Echo Prism | Illuminate nearby rock with a cool glow |

Each new mine rolls a fresh seed for tunnels, mineral regions, treasure and guardian order. Continue and respawning preserve that world. To start over, choose **New mine** and confirm **Replace mine**. This replaces your tunnels, gold and gear. The Lodge keeps your personal records for deepest descent, most orders filled and most guardian chests opened in a single mine.

Dig into the earth east of the lodge. Watch for glints in the rock. Mined nuggets and gems bounce free. Move close to collect them and send them to the gold counter. Loose valuables stay in the mine, even after reloading. Fly home to trade at the stalls, refill your reserve fuel and collect a bonus for the deepest sample of the trip. Death sends you home with your gear and costs the sample bonus. You drop 10% of your gold, rounded down, on nearby dry ground. Walk over the glowing bag to recover it. The HUD shows the latest bag's depth and the mine map marks each bag. Earlier bags survive another death. The mine and its excavations are saved locally in this browser.

At **25 m** bedrock interrupts the shaft. Follow the torchlight to a drop, look past it for supplies, then double back on the lower walk. Deeper crossings include flooded arches, lava pools and crystal steps. The other end of the shelf can offer a shortcut. Use the steel pick or a drill on granite, any drill on tungsten, a diamond or plasma drill on dense obsidian, and a plasma drill on starstone. Bedrock stays solid. In an existing mine the crossings start below the area you already explored.

At **74 m** in a fresh mine, a 25–40 m granite shelf lies beneath the landing. Cut straight through with a steel pick or drill, or dig around its edges with a basic pick. Two open routes skirt the shelf. Follow the dry tunnel to the ledges at one end or swim under the rock fin in the **Sunken Reservoir** and continue past the cache at the other end. The seed sets the first waterline between **71 and 77 m** and shapes the banks, submerged ledges and cave roof. The paths meet underneath. The stepped shaft leads to the **Glowcap Forest** landing at **116 m**. The faster drop under the timber beam rejoins the main shaft at **109 m**. Brake with your jetpack or shoot the grappling hook up and reel down.

Shelf widths and contours vary by mine. Look for clay fractures in the harder bands. Deeper shelves progress from tungsten (35–55 m wide) to dense obsidian (45–70 m) and mixed seams (60–100 m). Below 600 m some faults instead contain bedrock shelves up to 140 m wide.

Look for more faults under deeper crossings. Crystal ribs, broken terraces and icy overhangs shelter veins along the lower galleries. Each side cavern has a cache of gold, fuel and torches. The passages slope up or down by up to three metres from the landing, depending on the seed. Look for mushroom shelves, crystal spires, snowdrifts, quicksand, a buried keep and lakes of acid or lava. Later groups shuffle the nine cavern types. Existing saves keep their explored chambers and use the new terrain deeper down.

Small hollows in the rock can also hold water from 34 m, lava from 120 m and acid from 280 m. Wet pockets become more frequent with depth. Liquid can spill through gaps or follow tunnels you dig. Drained pockets stay drained when you return.

Starting around 110 m, a gold-bearing clay seam behind a cavern cache can lead to the next cavern on the same side of the mine. Dig through with the shovel. **Crystal Stair** winds down between ore ledges. **The Blue Drop** has a clear central plunge into a deep pool. Brake with your jetpack if you have drained it. Rest on the torchlit shelves to recharge on the way back. Existing mines gain these passages below explored terrain.

From 200 m in a new mine, follow the lower walk away from the usual cavern to find larger connected habitats. Each far shore has a supply chest with gold, a reserve refill and two torches. The water supply is finite. Digging and drainage change the route on return trips. Existing mines gain these areas below explored terrain.

| First depth | Habitat | Route |
| --- | --- | --- |
| 200 m | Cascade Lakes | The upper lake spills into a deeper one. Dive under the ice fin and surface in the far chamber. |
| 284 m | Drowned Gardens | Shovel through the clay bank to flood the toxic caps, or cross above the spores along the overhangs. |
| 368 m | Steam Rift | Release the spring through its clay bed to turn lava into obsidian. Use the fins to rest between flights. |

Watch the wildlife as you cross. **Rimebells** pulse upward and drift back down in the upper lake. **Caplings** tuck under their mushroom caps, then bolt away from the spot where they heard you. **Cinder Rays** skim the lava between two high turns. All three hurt on contact and leave you alone at a distance. Later habitats can also have the original toads, snails or lava flies.

Follow the dry stairs to find buried ruins. Opening a ruin’s cache restores a service for the rest of that mine.

| Ruin | What changes |
| --- | --- |
| Abandoned Mineshaft | Hold Up or Down on the hoist chain to climb without fuel. Jump sideways at the top to reach the upper gallery. |
| Dwarven Forge | The first overhaul is free. Return to the anvil to repair tools or buy a repair kit at lodge prices. |
| Sunken Temple | Swim into the bubbles to catch your breath and recover one heart per second. The spring needs clean water above the pedestal. |

#### Surface contracts, records and blacksmith

Walk left from the lift past the market stalls. Use **E**, **RT**, left-click or the touch action at each stop.

- **Blacksmith** — Use the anvil for repairs, kits and core upgrades.
- **Notice board** — Accept a mining contract outside the cottage. You can show or hide your progress on the HUD at the board.
- **Cottage** — Enter at the door to compare this mine with your personal records.

The first contract starts at **50 m**. At that depth or deeper, collect the requested number of minerals or complete the alternative task shown on the board. The mine seed determines when you’ll be asked to find a cache, open a guardian chest or finish a trader contract. Return to the board to collect **12–100 G** and see the next offer. Each new contract goes 84 m deeper. Rescue preserves contract progress.

The deepest sample pays up to **96 G** on a safe return. Collect two or more minerals from **650 m or deeper** on the same trip to earn **12 G** for each one after the first, up to nine minerals and **192 G** total. Rescue forfeits this bonus.

The first six guardian cores fund armour. At **Blacksmith → Core upgrades**, sell a spare core for **100 G** or spend it with gold on an upgrade. Each of the following upgrades has five ranks, starting at **650 m** and unlocking every 200 m after that. Each rank costs one spare core plus **100, 175, 275, 400 or 550 G**.

| Upgrade | Benefit per rank |
| --- | --- |
| Drill tips | Drill 12 more blocks between repairs |
| Fuel cells | Add 9 seconds of reserve fuel |
| Magnetic coil | Collect minerals from 0.2 m farther away, including with the Lodestone |

#### Watching seams

From **420 m**, look for violet veins around a closed eye in the rock. If it sees you through open air, the eye opens with a breath and draws loose minerals toward it. Break its line of sight or light a torch beside you or the eye to release the ore. Mining the eye destroys it permanently and drops **Star quartz worth 16 G**. Surveyed eyes appear in pink on the map.

From **640 m** an open eye also weakens gravity. You can jump higher and fall more slowly while it watches you. From **840 m**, lingering near an open eye calls Eye Spawn to nearby dark ledges. Torches still protect your route. Existing saves gain eyes below previously explored depths.

#### The choir below

From **520 m**, turquoise spirals appear in the walls. Place a torch near a **Choir shell** to hear it sing. Three knocks light the brass marks on its rim, just like the shell beneath the lost crown in Expedition. Nearby ore glints through the stone, starting with the closest deposits. Keep the shell intact to use it again, or mine it for a **Tide emerald worth 30 G**.

From **720 m**, listen for a rattle overhead. A **Ceiling maw** bares its teeth for 1.1 seconds and lashes straight down, up to five metres. Step aside, light a torch or put rock or liquid between yourself and the tongue. The barb is harmless as it retracts. Mine the maw for a **Sunstone worth 24 G**.

From **1,000 m**, the shell’s call wakes **the Sleeper**. Watch the cavern wall when you hear it answer. The eye in the distance cannot hurt you.

The map marks surveyed shells in turquoise and maws in coral. Both stay gone once mined. Existing saves gain these encounters below previously explored depths.

#### Mining tremors

From 100 m down, breaking rock can trigger a tremor. Listen for a rumble and watch for a branching crack. You have **3.5 seconds** to react. Gold cracks release loose minerals, blue ones spill water, and orange ones can unleash lava from 292 m down. Move away from the flow or dig out the cracked tile to stop the rupture.

Each 64 m layer can slip once. After a tremor the mine stays quiet for at least 40 seconds. Waiting alone never triggers one. The fracture leaves the floor under you intact and avoids reinforced seams, rail supports, lifts, ruins and guardian rooms. Released fluids follow the surrounding terrain. Saving during a warning gives you the full countdown again when you return.

#### Underground traders and contracts

Look for a speech bubble at the entrance to a ruin. Stand beside the trader and press **E**, use **RT**, left-click or tap **Talk**. Each stall sells two supplies even if you skip the contract. The first abandoned mine is at 163 m in a new shaft.

| Trader | Goods | Optional job | Pay |
| --- | --- | --- | --- |
| Pip at the mineshaft | 10 m of rails, minecart | Ride the lower cart to the far stop to load ore, then ride it back toward the stairs. | 24 G |
| Bruna at the forge | Repair kit, torches | Pick up three loose minerals. You keep their gold. | 18 G |
| Mora at the temple | Healing soup, fuel refill | Swim under the second arch and recover the green flask. | 30 G |

Take one job at a time. **Gear** shows the objective. If you have the map, open **Caverns** to locate the trader. Progress survives rescue and reload. Return for full pay, or have another trader forward it for 3 G. Each ruin pays once. You can abandon an unfinished job at any trader and restart it later.

#### Minecarts and rails

Use a minecart to ride, steer left or right and jump to get out. Build speed before a gap to clear it. Mining out four consecutive supports collapses that stretch of track.

After buying the pickaxe, visit the two stalls at the far left of the surface market. Pack **10 m of rails for 8 G** or **a minecart for 5 G**. You can buy multiple bundles and carts. Unused supplies stay in your pack between trips.

From 3 m underground, open **Rails** with **R**, hold **L3** on a controller or tap the HUD button. The menu shows your supplies and the remaining price. Construction uses packed rails first and takes one packed cart only for a new line. You can still pay for missing supplies underground.

- Stand on a dry, level floor with at least 7 m of clear tunnel in one direction and 3 m of headroom. A new line costs 1 G per metre plus 6 G for the cart.
- Stop at either end to extend a line. Each build or extension lays up to 20 m at a time.
- Stop at a collapse or approach it on foot to repair the span for 1 G per metre. The steel bridge leaves the hole underneath open and restores a lost cart. The original jumps stay open.

Open the mine map and choose **Caverns** (**G** or **L3**) to revisit a discovery on the map. Select a row, press Up or Down, or use LT and RT. A diamond marks the part you explored. Once you see the chest, its icon replaces the diamond. A check mark means you collected it. Restored ruins list their service and point to its location. Discoveries made before buying the map count too.

The first cache of each cavern type adds a permanent upgrade for this mine, even if you buy the matching equipment later. Already opened caches count in existing saves. Repeated caverns still give gold, a full reserve and two torches.

| Cavern | Upgrade |
| --- | --- |
| The Sunken Reservoir | 3 extra seconds of air |
| Glowcap Forest | 2 extra seconds of reserve fuel |
| Pitch Kilns | 15% less drill heat |
| Snowblind Hollow | 10% faster pickaxe |
| The Buried Keep | 20 extra pickaxe hits between repairs |
| The Sinking Dunes | 15% faster shovel |
| Vitriol Baths | 12 extra blocks between drill repairs |
| The Molten Sea | 3 extra seconds of Thermo Suit protection |
| Echo Cathedral | 8 extra metres of ore scanner range |

Use the shovel on snow, sand and clay. Hold Up to escape quicksand. At the Pitch Kilns, release water over lava to form obsidian. Lava can glaze sand into glass. A hot drill or jet exhaust can ignite exposed oil shale. Water douses it. In the Vitriol Baths, acid eats through clay and hurts on contact. Fresh water can dilute it. Reactions and drained pools are saved when you leave.

Gold is always shown beside the player HUD. The sample bonus is separate until you land at the lodge. In a new mine the first lift landings are at 32, 74, 151 and 235 m. Each trip to the next landing is longer. Older mines keep their explored landings. Stand on the striped landing and use your tool to check the price and remaining gold. Confirm **Install lift** to pay for that stop. Some landings sit along the side passages. Rails extend from the lodge to the deepest installed stop. A passed station still needs its own connection. The first four installations cost 6, 16, 30 and 48 G in depth order. Each price increase grows by 4 G until the installation price reaches 500 G. Choose any connected stop for a free ride.

Violet mushrooms in Glowcap Forest shed toxic spores. Four seconds of exposure causes **cave sickness**. Get into clean air to stop the damage and let the meter empty, or shovel out the roots. The **Spore mask** costs 24 G after reaching 76 m.

Look for yellow-green **uraninite** in the Pitch Kilns, Buried Keep and Echo Cathedral. The Geiger counter clicks faster as you approach. Above 50%, your dose builds until you lose a heart. Back away or mine the vein for 32 G per tile. The **Rad Suit** costs 55 G after reaching 118 m. Both protections activate automatically and survive death.

Each stall's sign shows the next item, its price and any depth requirement. Green depth numbers mean you've reached that depth. Buy the pickaxe first. Reach the required depth and return with enough gold to buy higher tiers.

The stall immediately right of the anvil sells a **Mine map** for **8 G** after you own the pickaxe. Press **M**, use **View** on a controller or tap **Map** under the depth counter. The map remembers explored tunnels, including those visited before purchase. Follow the green line to connected lifts, check the material legend, and pin a route to explore later. The map and pins stay with this mine after death or quitting. After reaching 74 m, buy the **Ore scanner** at the same stall for **38 G**. Gold sparks reveal valuables within 16 m on the map without charting unseen tunnels.

From 18 m down, extra creatures can appear on nearby ledges in dark tunnels. They arrive more often at greater depths. Light your route with torches to keep new arrivals away. Existing patrols can still walk into the light.

Buy a **repair kit** for **12 G** at the lodge anvil, even when your tools are in perfect condition. Carry one at a time. Press **K**, click the left stick (**L3**) or tap **Repair kit** to choose a worn shovel, pickaxe or drill. The kit restores that tool to 100%. Closing the menu keeps the kit.

The bars beneath your mining tools show their condition. At the **anvil just left of the map stall**, choose **Repair All** or repair any worn tool individually, regardless of what you have equipped. The anvil shows your gold and each price before you pay. The price depends on wear. The shovel lasts 240 successful digs and costs up to 3 G to repair. The pickaxe lasts 160 successful digs and costs up to 5 G. Dull hand tools work at half speed. The drill stops after cutting 48 blocks and costs up to 8 G to repair. Cooling the drill only removes heat. Upgrading a pickaxe or drill restores its condition and adds 20 digs or 8 blocks to its lifespan per tier.

| Stall | Later upgrades |
| --- | --- |
| Grappling hook | Reach 32 m to unlock the hook at the far left stall for 18 G. Aim for wood or stone, then reel up or down. |
| Torches | Buy four reusable wall torches for 5 G. Start with three. |
| Spin Jump | Jump while moving to spin. Unlock at 32 m for 18 G. High spin at 102 m and Sky spin at 228 m add 12% and 24% launch speed for 48 and 115 G. |
| Shovel | Iron, Steel and Sun spade cost 8, 24 and 70 G at 6, 46 and 144 m. They dig 30%, 60% and 100% faster. Each tier restores condition and adds 60 digs. Steel and above also stun regular enemies longer and hit harder against deep patrols from 76 m. |
| Hearts | Buy up to five extra hearts for 24, 55, 110, 190 and 320 G. They unlock at 15, 76, 198, 370 and 570 m. |
| Protection | After the scuba tank and Thermo Suit, three armour ranks cost gold plus 1, 2 and 3 guardian cores. Each rank absorbs one heart of enemy damage per trip. Return to the lodge to recharge. |
| Drill | Diamond and plasma drills cut faster and produce less heat. |
| Jetpack | Pressure, rescue and abyss tanks improve reserve capacity and refill speed. The last two carry one and two automatic emergency refills respectively, available from 12 m down. |
| Pickaxe | The cobalt and sunforge picks keep Stonebreaker's one-hit mining and swing 55% and 80% faster than the basic pickaxe. |

Guardians start at 12 HP, gain 5 HP per encounter up to 42 HP, then gain 1 HP per deeper lair. Defeating one gives you a core and marks the entrance and map with a green victory banner. Use any tool beside the large chest or tap **Open** to collect the gold. The lid stays open after you leave or reload. The chest marker disappears from the map once looted. Guardian fights are optional for reaching deeper crossings. Ordinary ore gains a depth premium starting at 298 m. Look for side passages near the shaft for guarded caches and rare deposits.

| Deposit | Possible first landings | Payout | Equipment |
| --- | --- | --- | --- |
| Star quartz | 46 or 88 m | 16 G | Return with a drill to mine the tungsten. |
| Glacier pearl | 46 or 88 m | 20 G | Dive under the ice. A scuba tank doubles your air. |
| Sunstone | 130 m | 24 G | Use the Thermo Suit, swim down and cool off on the far bank. |
| Tide emerald | 214, 256 or 298 m | 30 G | Swim under the arches in Verdigris Lake. Surface between them for air. |
| Star iron | 214, 256 or 298 m | 38 G | Drill through the tungsten beside the wheel in the Silent Foundry and cross beneath the press. |
| Dawn diamond | 214, 256 or 298 m | 46 G | Jump between the broken pillars of the Buried Sun Court. Use the jetpack to recover from a fall. |

Beyond 200 m, look for malachite, cobalt and heliodor in ordinary seams.

The first three side lairs at 60, 144 and 228 m hold the Knocker, the Cairn Hart and the Hollow Wyrm in random order. Jump the Knocker’s pick, strike the Hart’s glowing chest crystal, and watch for loose stones before the Wyrm bursts out.

At 312 and 396 m, encounter the Dreamer Below and the Tolling Shade in either order. The Dreamer throws glowing spores in pairs at half health. Jump the Shade’s ground wave and strike while it recovers.

From 480 through 732 m the next four chambers hold Emberhorn, Lantern Maw, the Vesper Moth and the Root King in seeded order. Emberhorn wakes the lava vents before charging. Lantern Maw alternates bouncing pearls with magic from its lure. The Moth follows its fan of shards with falling scales. The Root King sinks through the soil and reappears to cast thorn pods between outbreaks of roots. Each guardian pauses after attacking. The full nine then rotate again, with each group reshuffled.

Guardian chambers branch off the main shaft. The Knocker shakes rocks loose above the timber steps. The Hart sends ice ridges racing across the floor between charges. The Wyrm spits venom and leaves a bubbling wake as it dives between channels. Chase the Dreamer between perches and dodge the Shade’s converging echoes between shockwaves. Emberhorn spans lava vents, Lantern Maw jumps between dry banks, the Moth fires down from crystal spires and the Root King crosses a flooded grove. The arena floors are protected against drilling. Retreat through the entrance to leave the fight.

These depths describe a fresh mine. Older saves keep explored tunnels and introduce the new regions farther down.

### Underground lighting

In Goldshaft and Expedition the last ambient light fades around 70 m below the surface. Light fades gradually into nearby rock, revealing seams of ore while tunnels behind walls stay dark. Place a reusable torch on the tunnel wall to mark a junction or light the far side of a jump. Press **T**, tap **Torch**, or hold the right stick button. Repeat nearby to remove it. Torches stay in your save. Lava casts an orange glow that moves with the flow. Expedition glowcaps, crystal clusters and campfires also light nearby rock. A few ladder landings and mine galleries have permanent wall torches. Their glow is smaller than the torches you place.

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
| Right stick click | Tap to toggle target tiles. Hold underground to place or remove a torch. |
| Menu / Start | Pause or resume |

Use the D-pad or left stick to move the cyan focus outline. In Story, **Restart level** keeps your chapter. **Restart story** asks for confirmation before replacing your save. In Expedition, **New world** asks for confirmation before replacing your save. The game pauses if the active controller disconnects or the game window loses focus during controller play.

### Keyboard, mouse and touch

| Action | Control |
| --- | --- |
| Run | A / D or left / right arrows |
| Crouch or stand | Hold S / Down to crouch. Release to stand when there’s enough headroom. W / Up exits ball form. |
| Jump | Space |
| Fly with the jet pack | Hold F, hold the right mouse button in Mouse aim, or hold Fly on touch. Land and release to refuel. |
| Swim up | Hold Space, W, or Up while in water. With Gravity Boots, press Space to jump off the bottom. |
| Choose an unlocked tool | Scroll or click a badge. Press 1 for Hands, 2 for Shovel, 3 for Pickaxe, 4 for Grappling hook, or 5 for Drill. |
| Choose aim controls | Open the menu with Esc and choose **Aim**. **Auto** (default) aims at the cursor when you left-click and uses directional keys when you press E or Ctrl. Moving the mouse alone never switches modes. Select **Keyboard** or **Mouse** to lock aiming. Your choice is saved. |
| Show or hide level hints | Press H, use the arrow beside the timer, or change **Level hints** in the menu. Your browser remembers the setting. |
| Use the selected tool | Press Ctrl or E, or left-click. Mouse aim follows the cursor. In Keyboard aim, use W / S or Up / Down to aim vertically and add Left / Right for a diagonal. |
| Backpedal | In Keyboard aim, hold Alt with A / D or Left / Right to move backward while facing the other way. |
| Show targeted tiles | G or the crosshair button. Gold marks the first tile, and cyan marks additional tiles. |
| Carry or drop a crate | Equip Hands and aim at a nearby crate. Use Hands once to pick it up, then again to drop it. |
| Throw a snowball | Use Hands while standing on snow to scoop one up. Aim and use Hands again to throw. |
| Grapple | Fire the hook at stone or wood. It bounces off foundation, obsidian, and bedrock. Hitting an enemy deals half a heart of damage and retracts the hook. Hold W / Up to reel in or S / Down to pay out rope. Press Space to jump off, or use the hook again to release. |
| Restart the same layout | Ctrl+R or the circular arrow |
| Generate another Expedition world | New world |

Hands take many strokes to dig through sand or snow. The shovel digs grass, dirt, sand, clay, and snow. Use the pickaxe or drill for harder terrain. The pickaxe can smash crates. Dropped crates carry the miner’s momentum and shatter on hard impacts. Switching tools puts a carried crate down when there’s room and releases an active grapple. The rope wraps around rock as you swing, and the hook comes loose if you mine away its anchor.

Touchscreens have movement, jump/swim, and tool controls. The miner sinks slowly when idle in water and has 12 seconds of oxygen while their head is underwater. Reaching air refills it. Icy mountain water turns the miner blue and slows them until two seconds after they get out. Swamp mud stains them for two seconds after leaving, and wet clothes dry over three seconds. Thin lava residue is safe to cross. Your tunnels survive a respawn.

## Demolition in Expedition and Goldshaft

Use **Hands** on an unlit skull barrel or red bundle of dynamite to carry it. Use Hands again to set a barrel down, or aim at a nearby wall, floor or ceiling to stick dynamite to it. Switching tools sets the load down unlit.

- A tool strike or arrow lights a barrel. Its fuse lasts 1.45 seconds and the blast reaches four tiles.
- Planting dynamite lights a 2.4-second fuse. Get more than five tiles away or take cover.
- Green gas turns orange and hisses before it flashes through connected passages. Keep torches, jet exhaust and hot drills out of the cloud. Lava, burning oil and nearby explosions can also set it off.
- Red Blaststone seams chain with nearby charges. Reinforced rock, closed barriers and special mining seams withstand blasts.

## Power-ups

Touch a glowing pickup to unlock it. The pickaxe, shovel, drill, and grappling hook equip when collected. If you’re carrying a crate and there’s no room to drop it, the new tool equips once you put the crate down. The gear panel points to the nearest missing upgrade. In Story, recover the pickaxe in The Burrow and the shovel in The Buried Steps.

| Pickup | How to use it |
| --- | --- |
| Ball roll | Double-tap S / Down on the ground or in the air. W / Up returns you to standing. Hold Shift for a temporary roll. A fast roll can launch off a crest. |
| Spin jump | Hold left or right as you press Space. The miner spins and falls more slowly until landing. |
| Jet pack | Hold F to thrust above water and steer left or right. The tank holds three seconds of thrust. Land and release F to recharge. |
| Pickaxe | Strike reachable clay, stone, or obsidian. |
| Drill | Hold Ctrl, E, or the left mouse button to bore. Steer with the direction keys in Keyboard aim or move the mouse in Mouse aim. An overheated drill pauses for 2.5 seconds in air. Water cools the bit while you drill and shortens the pause. |
| Grappling hook | Fire at rock. Use Up and Down to adjust the rope and Space to jump off. |
| Gravity Boots | Run and jump normally on the cave floor underwater. You still need to surface for air. |

On touchscreens, tap a tool in the loadout and use the direction buttons to aim. In Story, reach a checkpoint to keep new upgrades after death.

## Sharing enemies across modes

Story and Expedition accept the same [enemy plan](src/enemy-roster.ts). Add the following fields to a level with a walkable floor at height 12 and a solid ceiling at height 22.

```ts
import { patrol, patrolBetween } from './src/enemy-catalog.ts';
import type { EnemyPlan } from './src/enemy-roster.ts';

const enemies: EnemyPlan = {
  patrols: [
    patrol('archer', 12, 12),
    patrol('monkey', 25, 12, 2),
    { ...patrolBetween('spider', 32, 39, 12), icy: true }
  ],
  roosts: [{ kind: 'bat', x: 45.5, roof: 22 }]
};
```

`patrol` takes a kind, spawn X, floor Y and optional patrol radius. `patrolBetween` starts the enemy halfway between two X coordinates. Ice variants follow the spawn location unless you set `icy`. Give swimmers water and place roosts on an actual ceiling. Arrows and coconuts work independently of castle traps and jungle vines.

Use `bossPatrol('bear', { x: 40, y: 12, left: 30, right: 50 })` for a guardian and `patrol('bear', 40, 12, 10)` for a regular bear. The captain, serpent and pharaoh also use `bossPatrol`. For the king, set `king: true` on a knight. The wizard, yeti and web spider each use their own arena fields in `EnemyPlan`. Expedition owns rewards, arena activation and progression. Story uses one main boss per room.

For a new species, add stats and Expedition health in [the catalog](src/enemy-catalog.ts), its model in [enemy art](src/enemy-art.ts) and its behavior in [PatrolMonster](src/patrol-monster.ts). Test it in a plain room with [the shared roster tests](tests/enemy-roster.test.mjs).

## Terrain port

The generator follows the original Unity random fill, in-place eight-neighbor smoothing, four-neighbor region cleanup, and nearest-room passage carving. The web version uses a repeatable JavaScript seed, a 100 × 62 grid, and a reserved starting grotto. The 16 marching-squares cases come from the original mesh generator, including the two joined-diagonal cases. Three.js draws the cave faces and extruded edges with the original rock texture. Rapier uses those same edges for collision. Digging and cooling lava invalidate the affected 16 × 16 chunks.

## Check and build

```sh
pnpm test
pnpm build
pnpm preview
```

The gameplay tests use the same material simulation and Rapier character as the browser. The production build is written to `dist/`.
