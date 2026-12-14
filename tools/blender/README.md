# Blender product models (portfolio)

Premium real-time GLB models for the services catalog and the industry scenes, generated 100% from code with Blender 5.2 (no hand-made .blend files).

## Rebuild

```bash
# (once) regenerate the small baked textures in tools/blender/textures  (system Python + numpy + Pillow)
python tools/blender/make_textures.py

# all models (GLB + 900x900 Cycles preview in tools/blender/previews)
"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/build.py -- all
# some models, GLB only
"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/build.py -- laptop coffee_cup --no-preview

# key-art stills (1920x1080, AgX, DOF) -> previews/keyart_*.png, then WebP into public/media/industries
"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/keyart.py -- coffee skincare restaurant music --samples 96
python tools/blender/to_webp.py
python tools/blender/make_readme.py   # refresh this file from build_report.json
```

Files: `oz3d.py` (shared helpers: lathe/sweep/slab builders, bevel + weighted normals, materials, normalise, GLB export, studio preview), `models_services.py`, `models_industries.py`, `build.py` (CLI entry), `keyart.py`, `make_textures.py`, `to_webp.py`.

## Conventions

- glTF binary, Y-up, metres, origin at the visual centre, each model normalised to fit a sphere of radius ~0.95 (`radius` per model).
- All modifiers (bevel, subdivision, solidify, booleans) applied on export; smooth shading with hardened/weighted normals.
- Materials: Principled BSDF only -> clean glTF PBR (base colour, metallic, roughness, normal, emissive, transmission/IOR, clearcoat, sheen). Small baked textures (JPEG/PNG, <=1024 px) only where needed.
- **SCREEN / LABEL UVs**: planes have UVs 0..1 in glTF convention (v=0 at the top). For a `CanvasTexture` set `texture.flipY = false` (and `colorSpace = SRGBColorSpace`), then assign it to `material.map` and `material.emissiveMap` of the `SCREEN` material.
- No cameras or lights inside the GLBs. No Draco/meshopt compression.

## Models

| Model | File | Nodes | Tris | Size | Materials |
|---|---|---|---:|---:|---|
| `coffee_bean` | `public/models/industries/coffee_bean.glb` | `bean_right`, `bean_left` | 30,780 | 725 KB | `BEAN_INNER`, `BEAN_ROAST` |
| `coffee_cup` | `public/models/industries/coffee_cup.glb` | `cup`, `coffee_liquid`, `saucer` | 48,340 | 968 KB | `CERAMIC_WHITE`, `COFFEE`, `CREMA` |
| `kettle` | `public/models/industries/kettle.glb` | `kettle`, `spout_tip` | 27,244 | 494 KB | `BRUSHED_COPPER`, `KETTLE_MATTE_BLACK`, `SPOUT_OPENING` |
| `serum_bottle` | `public/models/industries/serum_bottle.glb` | `bottle_glass`, `bottle_cap`, `bottle_pipette`, `bottle_label`, `bottle_liquid` | 25,500 | 686 KB | `CAP_SATIN`, `CAP_SATIN_GOLD`, `GLASS_CLEAR`, `GLASS_PIPETTE`, `LABEL`, `SERUM` |
| `cream_jar` | `public/models/industries/cream_jar.glb` | `jar_body`, `jar_lid` | 31,356 | 586 KB | `CREAM`, `JAR_GLASS`, `LID_GOLD`, `LID_GOLD_POLISHED` |
| `frying_pan` | `public/models/industries/frying_pan.glb` | `pan_body`, `pan_handle` | 21,940 | 568 KB | `PAN_IRON`, `PAN_STEEL` |
| `food_pieces` | `public/models/industries/food_pieces.glb` | `food_0`, `food_1`, `food_2`, `food_3`, `food_4`, `food_5`, `food_6` | 40,536 | 971 KB | `ASPARAGUS`, `ASPARAGUS_TIP`, `CALYX`, `SEAR_CRUST`, `SEAR_SIDE`, `TOMATO` |
| `book_stack` | `public/models/industries/book_stack.glb` | `book_0`, `book_1`, `book_2`, `book_3`, `book_4` | 2,580 | 104 KB | `BOOK_COVER_0`, `BOOK_COVER_1`, `BOOK_COVER_2`, `BOOK_COVER_3`, `BOOK_COVER_4`, `BOOK_PAGES`, `BOOK_SPINES` |
| `grad_cap` | `public/models/industries/grad_cap.glb` | `grad_cap`, `tassel` | 18,372 | 331 KB | `CAP_CLOTH`, `TASSEL_GOLD` |
| `dumbbell` | `public/models/industries/dumbbell.glb` | `dumbbell` | 10,888 | 396 KB | `CHROME`, `DUMBBELL_ACCENT`, `KNURLED_CHROME`, `RUBBER_HEAD` |
| `kettlebell` | `public/models/industries/kettlebell.glb` | `kettlebell` | 15,484 | 741 KB | `BRUSHED_STEEL`, `POWDER_COAT` |
| `guitar` | `public/models/industries/guitar.glb` | `guitar_body`, `guitar_strings` | 14,492 | 704 KB | `BINDING`, `FRETBOARD`, `FRET_NICKEL`, `INLAY`, `ROSEWOOD`, `SOUNDHOLE`, `SPRUCE_TOP`, `STRING`, `TUNER_CHROME` |
| `vinyl` | `public/models/industries/vinyl.glb` | `vinyl` | 16,320 | 604 KB | `LABEL`, `VINYL` |
| `laptop` | `public/models/services/laptop.glb` | `laptop_base`, `laptop_keys`, `laptop_lid`, `laptop_screen` | 21,522 | 600 KB | `ALUMINIUM`, `ALUMINIUM_DARK`, `CAMERA_LENS`, `DISPLAY_BEZEL`, `KEYCAP`, `RUBBER`, `SCREEN`, `TRACKPAD` |
| `phone` | `public/models/services/phone.glb` | `phone_body`, `phone_screen` | 10,294 | 278 KB | `CAMERA_GLASS`, `CAMERA_RING`, `FLASH`, `PHONE_BACK`, `PHONE_FRAME`, `PHONE_GLASS`, `SCREEN` |
| `stylus` | `public/models/services/stylus.glb` | `stylus_body`, `stylus_tip` | 26,780 | 509 KB | `BRISTLE`, `FERRULE`, `INK`, `STYLUS_BODY`, `STYLUS_GOLD` |
| `cinema_camera` | `public/models/services/cinema_camera.glb` | `camera_body`, `camera_lens`, `camera_glass`, `reel_back`, `reel_front` | 48,038 | 1344 KB | `ACCENT_RED`, `BODY_PAINT`, `LCD_GLASS`, `LENS_GLASS`, `METAL_BRIGHT`, `METAL_DARK`, `REEL_ALU`, `RUBBER` |
| `clapper` | `public/models/services/clapper.glb` | `clapper_board`, `clapper_label`, `clapper_top` | 1,806 | 160 KB | `LABEL`, `METAL_BRIGHT`, `SLATE_BLACK`, `STRIPES` |
| `database` | `public/models/services/database.glb` | `db_disk_0`, `db_disk_1`, `db_disk_2`, `db_ring_0`, `db_ring_1`, `db_ring_2` | 31,652 | 995 KB | `DB_METAL`, `DB_METAL_DARK`, `DB_METAL_SIDE`, `GLOW` |
| `padlock` | `public/models/services/padlock.glb` | `lock_body`, `lock_shackle` | 17,580 | 358 KB | `LOCK_BODY`, `LOCK_BRASS`, `LOCK_CHROME`, `LOCK_KEYHOLE` |
| `server_rack` | `public/models/services/server_rack.glb` | `rack_body`, `rack_leds` | 24,900 | 532 KB | `BLADE_METAL`, `HANDLE_CHROME`, `LED`, `RACK_PAINT`, `VENT_BACK`, `VENT_FIN` |
| `cloud` | `public/models/services/cloud.glb` | `cloud` | 24,952 | 440 KB | `CLOUD_SATIN` |
| `browser_frame` | `public/models/services/browser_frame.glb` | `frame_glass`, `frame_chrome`, `frame_screen` | 2,626 | 122 KB | `DOT_0`, `DOT_1`, `DOT_2`, `FRAME_BAR`, `FRAME_GLASS`, `FRAME_PILL`, `SCREEN` |
| `assistant_orb` | `public/models/services/assistant_orb.glb` | `orb_head`, `orb_face`, `orb_stand` | 30,684 | 578 KB | `GLOW`, `ORB_BASE`, `ORB_RING`, `ORB_SHELL`, `ORB_VISOR`, `SCREEN` |
| `chat_bubble` | `public/models/services/chat_bubble.glb` | `chat_bubble` | 9,896 | 185 KB | `BUBBLE_DOT`, `BUBBLE_GLOSS` |
| `penguin_bot` | `public/models/services/penguin_bot.glb` | `penguin` | 21,848 | 525 KB | `PENGUIN_BLACK`, `PENGUIN_EYE`, `PENGUIN_ORANGE`, `PENGUIN_SATIN` |
| `erp_dashboard` | `public/models/services/erp_dashboard.glb` | `panel_0`, `panel_1`, `panel_2` | 2,754 | 203 KB | `PANEL_GLASS`, `SCREEN_0`, `SCREEN_1`, `SCREEN_2` |

## Notes per model

- **coffee_bean** - Bean stands upright, creased flat side facing +Z. Both halves pivot at the centre of the crease (origin): translate +-X to split, or rotate around Y to hinge open.
- **coffee_cup** - `coffee_liquid` is a child of `cup`, origin at the inner bottom: `scale.y` 0..1 fills the cup (top disc uses material `CREMA`).
- **kettle** - `spout_tip` is an empty at the spout opening (child of `kettle`), for particles / pour stream.
- **serum_bottle** - Hierarchy: `bottle_glass` > (`bottle_liquid`, `bottle_label`, `bottle_cap` > `bottle_pipette`). `bottle_cap` origin at the collar base: translate +Y to lift cap + pipette out.
- **cream_jar** - `jar_lid` origin at its bottom centre (thread line): translate +Y / rotate Y to unscrew.
- **frying_pan** - `pan_handle` origin where the handle meets the wall.
- **food_pieces** - `food_0` seared steak medallion, `food_1..3` asparagus spears, `food_4..6` cherry tomatoes; each origin at its own centre.
- **book_stack** - `book_0..4`, each origin at its own base; spines face +Z (readable titles baked in `spines.jpg`).
- **grad_cap** - `tassel` child of `grad_cap`, pivot at the top button (swing it with small rotations).
- **dumbbell** - Single node `dumbbell`, axis along X. Knurling = baked normal map on the grip.
- **kettlebell** - Single node `kettlebell`, powder-coat micro-texture normal map.
- **guitar** - Stands upright, top facing +Z. `guitar_strings` (6 strings, individual cylinders) child of `guitar_body`.
- **vinyl** - Origin at the spindle centre; spin around local Y. Grooves = real track-gap rings + baked normal map.
- **laptop** - Lid pivot on the hinge axis. Exported open at 105 deg: `laptop_lid.rotation.x = -1.833` (rad). Closed = `0`. `laptop_screen` is a child of the lid.
- **phone** - `phone_screen` child of `phone_body`; phone stands upright, screen facing +Z.
- **stylus** - `stylus_tip` (bristles, ink-dipped point uses material `INK`) is a child of `stylus_body`, pivot at the ferrule.
- **cinema_camera** - `reel_front` / `reel_back` pivot at their own centre, spin around local X. `camera_lens` and reels are children of `camera_body`; `camera_glass` is a child of `camera_lens`.
- **clapper** - `clapper_top` pivot on the hinge pin, exported closed (rotation 0). Open by rotating around Z: `clapper_top.rotation.z = +0.4` (lifts the free end). `clapper_label` (material `LABEL`) is a child of `clapper_board`.
- **database** - `db_disk_*` origins at each disk centre. `db_ring_0/1` glow in the gaps, `db_ring_2` is inlaid in the top face. Material `GLOW` (emissive) - tweak `emissiveIntensity` for pulses.
- **padlock** - `lock_shackle` translates +Y to open (legs continue inside the body).
- **server_rack** - `rack_leds` (material `LED`, emissive) is a child of `rack_body`.
- **cloud** - Single node `cloud`, metaball sculpt, white satin.
- **browser_frame** - `frame_glass` (transmission) > `frame_chrome` (bar + dots) and `frame_screen` (`SCREEN`).
- **assistant_orb** - `orb_face` (`SCREEN`, child of `orb_head`) is a spherical patch; `orb_stand` is a separate root (head can float/bob).
- **chat_bubble** - Single node `chat_bubble` (typing dots included).
- **penguin_bot** - Single node `penguin` (body texture `penguin_body.png`).
- **erp_dashboard** - Each `panel_i` = glass slab + inset screen face. Screen materials are named `SCREEN_0`, `SCREEN_1`, `SCREEN_2` (distinct so each can get its own canvas texture).

## Key art

`public/media/industries/{coffee,skincare,restaurant,music}-keyart.webp` - 1920x1080 Cycles stills (AgX, shallow DOF): warm rim light for coffee, high-key glass for skincare, low-key fire-orange rim for restaurant, teal/orange for music. Built by `keyart.py` from the same model builders.

## Previews

`tools/blender/previews/<model>.png` - 900x900 Cycles studio shots (3-point light, dark cyclorama) used to review every model.
