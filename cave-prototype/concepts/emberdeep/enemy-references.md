# Enemy concept sheets

Generate the concept first, then plot the sprite by hand. Keep the concept here for visual reference. The game loads the palette rows in `src/`. Keep the hero's pixel pitch from `ART_PIXELS` in `render-scale.ts` (currently 22 pixels per world tile). For a larger enemy draw more pixels and preserve the gameplay bounds. Check the assembled sprite beside a hero, including the world scale of the parent groups, and verify overlapping joints during windup and release.

| Sheet | Designs | Sprite sources in `src/` |
| --- | --- | --- |
| [Bosses](boss-reference.png) | Yeti, usurper king, abyss demon | `yeti-art.ts`, `royal-court.ts`, `exploration-art.ts`, `abyss-art.ts` |
| [Court](court-reference.png) | Black knight, skeleton guards and archer, vampire, bandit, pirate, gargoyle, imp, vault fiend | `castle-enemies.ts`, `forest-enemies.ts`, `island-enemies.ts`, `gargoyle-art.ts`, `imp-art.ts`, `leaper-art.ts` |
| [Wild](wild-reference.png) | Wolf, gnome, ram, cactus, mummy, scorpion, cobra, monkey, crocodile | `forest-enemies.ts`, `mountain-enemies.ts`, `desert-enemies.ts`, `jungle-art.ts` |
| [Cave and water](cave-reference.png) | Bat, cave hopper, maggot, lava fly, eel, piranha, shark, crab, cannon gunner | `bat-art.ts`, `leaper-art.ts`, `maggot-art.ts`, `lava-fly-art.ts`, `eel-art.ts`, `jungle-art.ts`, `island-enemies.ts` |
| [Bristleback](bristleback.png) | Armoured forest bear | `bristleback-art.ts` |

The ice and infernal variants share their base drawing where possible. Run `node --experimental-strip-types --test tests/enemy-animation.test.mjs` to check the native sprite dimensions, palettes and attack handoffs.
