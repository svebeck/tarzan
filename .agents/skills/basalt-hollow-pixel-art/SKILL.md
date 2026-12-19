---
name: basalt-hollow-pixel-art
description: Use for Basalt Hollow (Tarzan cave-prototype) art tasks, including creating, replacing, animating, integrating or reviewing heroes, enemies, bosses, props, terrain, backgrounds, effects, HUD and menus. Hand-plot character sprites in the playable heroes' pixel style.
---

# Basalt Hollow pixel art

Use the playable heroes as the style reference whenever a feature adds visible art. Scope changes to the requested assets. Paths below are relative to `cave-prototype/`.

## Establish the target

Inspect the existing art, renderer and a representative gameplay view beside a hero. Determine the displayed dimensions, pose, facing, silhouette, identifying details and palette. The camera in `src/render-scale.ts` currently uses 22 art pixels per tile. Account for parent scale, especially on bosses.

## Characters and animated sprites

- Start from an approved reference when available. For new illustrated concepts use the built-in image generator and the imagegen skill. Keep generated character artwork as reference in `concepts/emberdeep/`. The playable heroes and their original concept paintings illustrate this workflow.
- Manually recreate the final sprite pixel by pixel in TypeScript. Write rows of palette keys with `.` for transparency. Choose each pixel deliberately at play size. Do not use automated tracing, image resampling, palette quantization, or cropped PNG parts as the final character art. This applies to heroes, enemies, bosses, companions, story characters and their equipment.
- Plan a dark contour, a few connected areas of light and shadow, and one or two readable accents such as eyes, tusks or a weapon edge. Redraw small variants when scaling hides a feature. Reuse rows with deliberate palette swaps for colour variants.
- Use `src/emberdeep.ts` for the heroes and character picker, `src/beast-sprites.ts` for the spider and bear, `src/raider-sprites.ts` for the wizard and trolls, and `src/captain-sprites.ts` for the captain and macaw. Use the existing rig's pixel helper or `spritePart` in `src/pixel-sheet.ts` with `src/pixel-palette.ts`. Drawing dimensions set the pixel detail. Local width, height and pivot set the size and joint in the rig.
- Separate moving parts at joints. Keep grips, boots and accessories attached across poses. Reuse cached textures, nearest-neighbour filtering and disabled mipmaps. Keep material effects independent per actor. Preserve reach, hitboxes, timing and controls unless changes were requested.

## Environments, effects and interface

- For new illustrated scenery use the built-in image generator and imagegen skill. Match texel size, clustered shading and contrast to neighbours. Preserve material readability, blended transitions, parallax and the snapped camera. Check tiling and shimmer while moving.
- For liquids, glow, weather and particles preserve transparency, depth and soft lighting where intended. Check shorelines, submerged actors and hazard visibility.
- Match HUD and menu art to in-game sprites and frames. Reuse character drawings for previews. Keep type readable and use crisp integer scaling where practical.

## Verify at play size

Inspect an in-game capture at normal zoom with nearby art. Use the debug map selector at `?debug` where available. Check mirrored poses, walking, windup, contact, recovery and attachments as relevant. Fix muddy colours, lost details, clipping, floating parts, seams or flicker and recheck. For a comparison, hold the camera, scale, pose and background constant.

Run the build and relevant tests for integrated changes. Share a screenshot or short gameplay clip when useful and say what was verified. For concept-only work, present the concept at its intended scale without changing the game.
