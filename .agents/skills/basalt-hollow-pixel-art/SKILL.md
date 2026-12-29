---
name: basalt-hollow-pixel-art
description: Use for Basalt Hollow (Tarzan cave-prototype) art tasks, including creating, replacing, animating, integrating or reviewing heroes, enemies, bosses, props, terrain, backgrounds, effects, HUD and menus. Hand-plot character sprites in the playable heroes' pixel style and diagnose shimmer, rotation distortion, jitter and gaps during animation.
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

## Readability and motion

- Judge the silhouette at gameplay size against a light and a dark area of the actual level. Give elites a distinctive profile or stance before they attack. Check a flat silhouette and a greyscale view. Preserve space around hands, jaws and weapons. Keep small accents connected to a stable colour cluster.
- Pose anticipation, contact and recovery around the existing simulation events. Show weight through a planted foot, a shifting hip and a clear line from shoulder to weapon. Keep the perceived volume consistent. Anchor a planted foot until push-off and let secondary details follow the main action.
- Prefer hand-plotted directions for small or detailed rotating parts, especially faces, thin blades, wings and long holds. For a bat, draw folded, up, spread and down silhouettes around one shoulder pivot. For a weapon, draw the grip and blade at key angles including the impact angle. Set the wrist, grip and weapon tip together at contact.
- Reuse the rig's continuous motion for positioning. Select directional art from the visual angle. Add a small dead band if adjacent directions flicker at a boundary. Leave simulation aim, collision, projectile direction and strike timing unchanged. Add intermediate drawings wherever the discrepancy is noticeable. Fast arcs and large, simple pieces can rotate freely if the result holds up in motion.
- Use the same anatomical anchor across frames, including mirrored poses and frames with different bounds. Overlap adjoining pieces under a cuff, shell or sleeve throughout the arc. On a segmented tail, keep a fixed base inside the shell and derive neighboring joints from shared endpoints. Avoid stretching textured joints, eyes or hands to bridge gaps.
- Check effective dimensions after all parent transforms. For example, a face spanning two tiles needs 44 authored pixels across for a 1:1 match at the current scale. Redraw it for that size while preserving the joint and world footprint. Keep intentional coarse pixels consistent across related parts. Cache pose textures and switch frames without per-frame canvas or texture allocation.

## Diagnose shimmer and distortion

Isolate the failing stage before changing the renderer. Compare the native WebGL buffer with the displayed canvas. Nearest sampling preserves hard edges but arbitrary rotations can still duplicate or erase pixels.

| Symptom | Test and correction |
| --- | --- |
| A rigid pose crawls during movement | Freeze animation. Move the actor and camera separately in small fractional steps. After compensating for whole-pixel translation, an isolated opaque pose should retain its shape. Keep physics and camera follow fractional. Use `snapActor` on the posed render root and `positionPixelCamera` in `src/render-scale.ts` for the final view. Preserve the depth correction in the tilted projection. |
| Eyes, outlines or a weapon change thickness | Hold the camera and root fixed. Sweep the actual angle range slowly with scale held constant, then test scale alone. Compare the same accent across adjacent frames. Use authored directions or a stable face with animated surrounding parts. Snapping the pivot alone cannot stabilize the interior. |
| A seam opens or a grip wanders | Check pivots, overlap, layer order, trim offsets, and dimensions that alternate between odd and even. Use `alignActorSprites` in `src/pixel-sheet.ts` for eligible native-size cutouts. Respect its exclusions for narrow or stretched parts. Independently rounding every joint can pull the rig apart. |
| The whole scene shimmers only after resizing | Check `resizePixelCamera`, the drawing buffer in `src/main.ts`, CSS canvas size and device pixel ratio. Compare integer and fractional display scales. Prefer equal whole-number magnification where the viewport allows. Preserve framing, HUD and pointer mapping. Test any letterboxing or final upscale change separately from sprite fixes. |

For moving sprites, step through a full cycle and watch it at normal speed with camera follow. Include both facings, relevant held angles, loop boundaries and impacts. Check for disappearing highlights, disconnected limbs, popping pivots, frame bleed and foot sliding. Compare at native size, a whole-number enlargement and a typical non-integer window scale. Separate deliberate sparks, trails and flashes from defects. Report which shots were posed in isolation and which were checked in game.

### Further reading

- [Pedro Medeiros on resolution and rotation](https://saint11.art/blog/consistency/) and [anticipation and volume](https://saint11.art/pixel_art_articles/article3/)
- [Unity on sprite pivots and render-time snapping](https://docs.unity3d.com/Packages/com.unity.2d.pixel-perfect@5.0/manual/index.html)
- [Godot on integer and fractional scaling](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) and [Three.js texture filtering](https://threejs.org/docs/pages/Texture.html)

## Environments, effects and interface

- For new illustrated scenery use the built-in image generator and imagegen skill. Match texel size, clustered shading and contrast to neighbours. Preserve material readability, blended transitions, parallax and the snapped camera. Check tiling and shimmer while moving.
- For liquids, glow, weather and particles preserve transparency, depth and soft lighting where intended. Check shorelines, submerged actors and hazard visibility.
- Match HUD and menu art to in-game sprites and frames. Reuse character drawings for previews. Keep type readable and use crisp integer scaling where practical.

## Falling water and other liquids

- Show a lip, spring or outlet feeding the sheet. Bind the flow to its source and clip it to terrain. Keep the stream continuous while fed, narrow it as supply drops, and preserve real dry gaps. Place distant cascades behind terrain and vegetation.
- Accelerate pixel streaks down the fall. Stop spray and rushing sounds on freeze. Use a short spray on the helmet and reserve foam, mist, ripples and the strongest rush for actual impacts. Use heavier glowing streaks and embers for lava, tinted fizz for acid. Respect particle limits and distance falloff.
- Inspect moving footage at play scale as a drain opens and empties. Check both ends, split streams, occlusion, thawing, and the final dry frame.

## Verify at play size

Inspect an in-game capture at normal zoom with nearby art. Use the debug map selector at `?debug` where available. Check mirrored poses, walking, windup, contact, recovery and attachments as relevant. Fix muddy colours, lost details, clipping, floating parts, seams or flicker and recheck. For a comparison, hold the camera, scale, pose and background constant.

Run the build and relevant tests for integrated changes. Share a screenshot or short gameplay clip when useful and say what was verified. For concept-only work, present the concept at its intended scale without changing the game.
