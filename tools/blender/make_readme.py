"""Regenerate README.md from build_report.json (written by build.py).

    python tools/blender/make_readme.py
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
rep = json.load(open(os.path.join(HERE, 'build_report.json')))

NOTES = {
    'laptop': 'Lid pivot on the hinge axis. Exported open at 105 deg: `laptop_lid.rotation.x = -1.833` (rad). Closed = `0`. `laptop_screen` is a child of the lid.',
    'clapper': '`clapper_top` pivot on the hinge pin, exported closed (rotation 0). Open by rotating around Z: `clapper_top.rotation.z = +0.4` (lifts the free end). `clapper_label` (material `LABEL`) is a child of `clapper_board`.',
    'cinema_camera': '`reel_front` / `reel_back` pivot at their own centre, spin around local X. `camera_lens` and reels are children of `camera_body`; `camera_glass` is a child of `camera_lens`.',
    'coffee_bean': 'Bean stands upright, creased flat side facing +Z. Both halves pivot at the centre of the crease (origin): translate +-X to split, or rotate around Y to hinge open.',
    'coffee_cup': '`coffee_liquid` is a child of `cup`, origin at the inner bottom: `scale.y` 0..1 fills the cup (top disc uses material `CREMA`).',
    'kettle': '`spout_tip` is an empty at the spout opening (child of `kettle`), for particles / pour stream.',
    'serum_bottle': 'Hierarchy: `bottle_glass` > (`bottle_liquid`, `bottle_label`, `bottle_cap` > `bottle_pipette`). `bottle_cap` origin at the collar base: translate +Y to lift cap + pipette out.',
    'cream_jar': '`jar_lid` origin at its bottom centre (thread line): translate +Y / rotate Y to unscrew.',
    'padlock': '`lock_shackle` translates +Y to open (legs continue inside the body).',
    'database': '`db_disk_*` origins at each disk centre. `db_ring_0/1` glow in the gaps, `db_ring_2` is inlaid in the top face. Material `GLOW` (emissive) - tweak `emissiveIntensity` for pulses.',
    'server_rack': '`rack_leds` (material `LED`, emissive) is a child of `rack_body`.',
    'phone': '`phone_screen` child of `phone_body`; phone stands upright, screen facing +Z.',
    'stylus': '`stylus_tip` (bristles, ink-dipped point uses material `INK`) is a child of `stylus_body`, pivot at the ferrule.',
    'browser_frame': '`frame_glass` (transmission) > `frame_chrome` (bar + dots) and `frame_screen` (`SCREEN`).',
    'assistant_orb': '`orb_face` (`SCREEN`, child of `orb_head`) is a spherical patch; `orb_stand` is a separate root (head can float/bob).',
    'erp_dashboard': 'Each `panel_i` = glass slab + inset screen face. Screen materials are named `SCREEN_0`, `SCREEN_1`, `SCREEN_2` (distinct so each can get its own canvas texture).',
    'food_pieces': '`food_0` seared steak medallion, `food_1..3` asparagus spears, `food_4..6` cherry tomatoes; each origin at its own centre.',
    'book_stack': '`book_0..4`, each origin at its own base; spines face +Z (readable titles baked in `spines.jpg`).',
    'grad_cap': '`tassel` child of `grad_cap`, pivot at the top button (swing it with small rotations).',
    'guitar': 'Stands upright, top facing +Z. `guitar_strings` (6 strings, individual cylinders) child of `guitar_body`.',
    'vinyl': 'Origin at the spindle centre; spin around local Y. Grooves = real track-gap rings + baked normal map.',
    'penguin_bot': 'Single node `penguin` (body texture `penguin_body.png`).',
    'chat_bubble': 'Single node `chat_bubble` (typing dots included).',
    'cloud': 'Single node `cloud`, metaball sculpt, white satin.',
    'dumbbell': 'Single node `dumbbell`, axis along X. Knurling = baked normal map on the grip.',
    'kettlebell': 'Single node `kettlebell`, powder-coat micro-texture normal map.',
    'frying_pan': '`pan_handle` origin where the handle meets the wall.',
}

lines = []
lines.append('# Blender product models (portfolio)\n')
lines.append('Premium real-time GLB models for the services catalog and the industry scenes, generated 100% from code with Blender 5.2 (no hand-made .blend files).\n')
lines.append('## Rebuild\n')
lines.append('```bash')
lines.append('# (once) regenerate the small baked textures in tools/blender/textures  (system Python + numpy + Pillow)')
lines.append('python tools/blender/make_textures.py')
lines.append('')
lines.append('# all models (GLB + 900x900 Cycles preview in tools/blender/previews)')
lines.append('"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/build.py -- all')
lines.append('# some models, GLB only')
lines.append('"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/build.py -- laptop coffee_cup --no-preview')
lines.append('')
lines.append('# key-art stills (1920x1080, AgX, DOF) -> previews/keyart_*.png, then WebP into public/media/industries')
lines.append('"C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P tools/blender/keyart.py -- coffee skincare restaurant music --samples 96')
lines.append('python tools/blender/to_webp.py')
lines.append('python tools/blender/make_readme.py   # refresh this file from build_report.json')
lines.append('```\n')
lines.append('Files: `oz3d.py` (shared helpers: lathe/sweep/slab builders, bevel + weighted normals, materials, normalise, GLB export, studio preview), `models_services.py`, `models_industries.py`, `build.py` (CLI entry), `keyart.py`, `make_textures.py`, `to_webp.py`.\n')
lines.append('## Conventions\n')
lines.append('- glTF binary, Y-up, metres, origin at the visual centre, each model normalised to fit a sphere of radius ~0.95 (`radius` per model).')
lines.append('- All modifiers (bevel, subdivision, solidify, booleans) applied on export; smooth shading with hardened/weighted normals.')
lines.append('- Materials: Principled BSDF only -> clean glTF PBR (base colour, metallic, roughness, normal, emissive, transmission/IOR, clearcoat, sheen). Small baked textures (JPEG/PNG, <=1024 px) only where needed.')
lines.append('- **SCREEN / LABEL UVs**: planes have UVs 0..1 in glTF convention (v=0 at the top). For a `CanvasTexture` set `texture.flipY = false` (and `colorSpace = SRGBColorSpace`), then assign it to `material.map` and `material.emissiveMap` of the `SCREEN` material.')
lines.append('- No cameras or lights inside the GLBs. No Draco/meshopt compression.\n')
lines.append('## Models\n')
lines.append('| Model | File | Nodes | Tris | Size | Materials |')
lines.append('|---|---|---|---:|---:|---|')
order = ['coffee_bean', 'coffee_cup', 'kettle', 'serum_bottle', 'cream_jar', 'frying_pan', 'food_pieces', 'book_stack', 'grad_cap',
         'dumbbell', 'kettlebell', 'guitar', 'vinyl', 'laptop', 'phone', 'stylus', 'cinema_camera', 'clapper', 'database', 'padlock',
         'server_rack', 'cloud', 'browser_frame', 'assistant_orb', 'chat_bubble', 'penguin_bot', 'erp_dashboard']
for k in order + [k for k in rep if k not in order]:
    if k not in rep:
        continue
    r = rep[k]
    lines.append(f"| `{k}` | `{r['path']}` | {', '.join('`'+n+'`' for n in r['nodes'])} | {r['tris']:,} | {r['size']/1024:.0f} KB | {', '.join('`'+m+'`' for m in r['materials'])} |")
lines.append('')
lines.append('## Notes per model\n')
for k in order:
    if k in NOTES and k in rep:
        lines.append(f'- **{k}** - {NOTES[k]}')
lines.append('')
lines.append('## Key art\n')
lines.append('`public/media/industries/{coffee,skincare,restaurant,music}-keyart.webp` - 1920x1080 Cycles stills (AgX, shallow DOF): warm rim light for coffee, high-key glass for skincare, low-key fire-orange rim for restaurant, teal/orange for music. Built by `keyart.py` from the same model builders.\n')
lines.append('## Previews\n')
lines.append('`tools/blender/previews/<model>.png` - 900x900 Cycles studio shots (3-point light, dark cyclorama) used to review every model.\n')
open(os.path.join(HERE, 'README.md'), 'w', encoding='utf8').write('\n'.join(lines))
print('README.md written,', len(rep), 'models')
