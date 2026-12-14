"""
Cinematic key-art stills for the industry scenes (poster / fallback images).

    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
        -P tools/blender/keyart.py -- coffee skincare restaurant music [--samples 96] [--pct 100]
    python tools/blender/to_webp.py          # PNG -> public/media/industries/<name>-keyart.webp

Renders 1920x1080 Cycles, AgX, shallow depth of field, into
tools/blender/previews/keyart_<name>.png
"""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Vector, Matrix, Euler
import oz3d
from oz3d import *  # noqa
import models_industries as MI

REG = MI.MODELS


def place(name, radius, loc=(0, 0, 0), rot=(0, 0, 0), ground=True):
    """Build a registered model, normalise it to `radius`, group it under an
    empty and place it (sitting on z=0 when ground=True)."""
    before = set(bpy.data.objects)
    roots = REG[name]['build']()
    normalize(roots, radius=radius)
    objs = all_desc([o for o in roots if o.parent is None])
    grp = empty(f'grp_{name}')
    for o in [o for o in objs if o.parent is None]:
        set_parent(o, grp)
    grp.rotation_euler = rot
    update()
    if ground:
        lo, hi, _ = world_bounds([o for o in all_desc([grp]) if o.type == 'MESH'])
        grp.location = (loc[0], loc[1], loc[2] - lo[2])
    else:
        grp.location = loc
    update()
    return grp


def surface(name, color, rough, size=40, tex=None, scale=1.0, z=0.0):
    ob = plane(name, size, size, loc=(0, 0, z))
    if tex:
        me = ob.data
        for l in me.uv_layers.active.data:
            l.uv = (l.uv[0] * scale, l.uv[1] * scale)
    m = mat('__' + name, color, 0.0, rough, base_tex=tex)
    assign(ob, m)
    return ob


def wall(name, color, y=6, size=40, emission=None, strength=0.0):
    ob = plane(name, size, size, loc=(0, y, size / 2 - 1), rot=(math.radians(90), 0, 0))
    m = mat('__' + name, color, 0.0, 0.8, emission=emission, emission_strength=strength)
    assign(ob, m)
    return ob


def world(color=(0.0, 0.0, 0.0), strength=1.0):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (*color, 1)
    bg.inputs['Strength'].default_value = strength


def spot(name, loc, target, energy, color=(1, 1, 1), size=0.2, angle=40, blend=0.6):
    ld = bpy.data.lights.new(name, 'SPOT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = size
    ld.spot_size = math.radians(angle)
    ld.spot_blend = blend
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def finish(name, samples, pct, look='AgX - Medium High Contrast', exposure=0.0):
    render_setup((1920, 1080), samples, look=look, exposure=exposure)
    s = bpy.context.scene
    s.render.resolution_percentage = pct
    s.cycles.adaptive_threshold = 0.015
    path = os.path.join(PREVIEW_DIR, f'keyart_{name}.png')
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('[keyart] saved', path)


# --------------------------------------------------------------------------- scenes
def coffee(samples, pct):
    reset()
    world((0.012, 0.008, 0.006), 1.0)
    surface('table', (0.35, 0.3, 0.28), 0.42, tex='rosewood.jpg', scale=3)
    wall('bg', (0.03, 0.02, 0.015), y=5)
    place('coffee_cup', 0.62, loc=(0.15, 0.1, 0), rot=(0, 0, math.radians(-10)))
    place('kettle', 0.75, loc=(-1.05, 1.25, 0), rot=(0, 0, math.radians(200)))
    rng = np.random.default_rng(2)
    spots = [(-0.55, -0.55), (-0.3, -0.85), (0.75, -0.6), (0.95, -0.25), (-0.85, -0.2), (0.45, -0.95), (-0.05, -1.15), (1.25, -0.9)]
    for i, (x, y) in enumerate(spots):
        g = place('coffee_bean', 0.075, loc=(x, y, 0), rot=(math.radians(rng.uniform(70, 110)), 0, rng.uniform(0, math.tau)))
    # warm rim from behind-right, soft cool-neutral key from front-left, low fill
    area_light('rim', (1.6, 2.4, 1.3), (0.1, 0.1, 0.4), 900, size=0.6, size_y=1.6, color=(1.0, 0.62, 0.32))
    area_light('rim2', (-1.4, 2.6, 1.6), (-0.6, 0.8, 0.5), 500, size=0.5, size_y=1.2, color=(1.0, 0.55, 0.25))
    area_light('key', (-2.2, -1.6, 1.8), (0.1, 0.0, 0.3), 260, size=1.8, size_y=1.2, color=(1.0, 0.9, 0.8))
    area_light('fill', (2.4, -2.2, 0.6), (0, 0, 0.3), 40, size=2.0, color=(0.9, 0.8, 0.7))
    target = Vector((0.15, 0.1, 0.40))
    cam = Vector((0.5, -3.2, 1.55))
    camera(cam, target + Vector((-0.05, 0, -0.12)), lens=60, dof=(cam - target).length, fstop=2.0)
    finish('coffee', samples, pct)


def skincare(samples, pct):
    reset()
    world((0.85, 0.83, 0.82), 0.9)
    surface('table', (0.86, 0.82, 0.80), 0.25)
    wall('bg', (0.92, 0.88, 0.86), y=4)
    # pedestal (frosted acrylic) under the serum
    ped = lathe('pedestal', fillet([(0, 0), (0.42, 0), (0.42, 0.16), (0, 0.16)], [0, 0.02, 0.02, 0], 6), segs=96)
    assign(ped, mat('__acrylic', (0.97, 0.95, 0.95), 0.0, 0.18, transmission=1.0, ior=1.49))
    smooth_by_angle(ped, 40)
    ped.location = (0.05, 0.15, 0)
    place('serum_bottle', 0.72, loc=(0.05, 0.15, 0.16), rot=(0, 0, math.radians(8)))
    place('cream_jar', 0.42, loc=(-0.78, -0.25, 0), rot=(0, 0, math.radians(-20)))
    # droplets
    rng = np.random.default_rng(5)
    drop_m = mat('__drop', (1, 1, 1), 0.0, 0.0, transmission=1.0, ior=1.33)
    for i in range(7):
        r = rng.uniform(0.012, 0.03)
        d = uvsphere(f'drop{i}', r, 32, 16, loc=(rng.uniform(0.45, 1.1), rng.uniform(-0.7, -0.2), r * 0.45))
        d.scale = (1, 1, 0.55)
        assign(d, drop_m)
        smooth(d)
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 4.0
    sun.angle = math.radians(1.5)
    so = bpy.data.objects.new('sun', sun)
    link(so)
    so.rotation_euler = Euler((math.radians(52), 0, math.radians(140)))
    area_light('key', (-2.0, -2.0, 2.2), (0, 0, 0.5), 600, size=2.5, size_y=2.5, color=(1.0, 0.98, 0.96))
    area_light('fill', (2.2, -1.5, 1.2), (0, 0, 0.5), 200, size=2.5, size_y=2.5)
    area_light('back', (0.0, 2.5, 2.0), (0, 0, 0.6), 300, size=3, size_y=1.5)
    target = Vector((0.05, 0.15, 0.62))
    cam = Vector((0.55, -4.6, 1.35))
    camera(cam, Vector((-0.2, 0.0, 0.62)), lens=58, dof=(cam - target).length, fstop=2.8)
    finish('skincare', samples, pct, look='AgX - Medium High Contrast', exposure=0.35)


def restaurant(samples, pct):
    reset()
    world((0.0, 0.0, 0.0), 0.0)
    surface('table', (0.012, 0.011, 0.010), 0.75)
    wall('bg', (0.0, 0.0, 0.0), y=3.0)
    pan = place('frying_pan', 1.05, loc=(0.25, 0.25, 0), rot=(0, 0, math.radians(200)))
    # food inside the pan (bowl centre = pan_body origin)
    c = bpy.data.objects['pan_body'].matrix_world.translation
    food = place('food_pieces', 0.5, loc=(c.x, c.y, c.z + 0.02), rot=(0, 0, math.radians(30)))
    # fire-orange rim from behind + embers glow, dim cool key
    area_light('fire', (0.2, 1.9, 0.55), (0, 0.2, 0.25), 650, size=1.6, size_y=0.3, color=(1.0, 0.42, 0.12))
    area_light('fire2', (-1.6, 1.2, 0.7), (0, 0.2, 0.3), 260, size=0.6, size_y=0.6, color=(1.0, 0.36, 0.08))
    area_light('key', (-1.2, -1.8, 2.4), (0, 0.2, 0.1), 140, size=0.8, size_y=0.8, color=(0.75, 0.82, 1.0))
    area_light('top', (0.0, 0.2, 3.0), (0, 0.2, 0), 60, size=1.0, color=(1.0, 0.9, 0.8))
    c = bpy.data.objects['pan_body'].matrix_world.translation
    target = Vector((c.x, c.y, c.z + 0.12))
    cam = target + Vector((0.35, -1.9, 1.25))
    camera(cam, target + Vector((0.1, 0, -0.05)), lens=55, dof=(cam - target).length, fstop=2.0)
    finish('restaurant', samples, pct, look='AgX - High Contrast', exposure=0.2)


def music(samples, pct):
    reset()
    world((0.004, 0.012, 0.014), 1.0)
    surface('floor', (0.02, 0.022, 0.025), 0.4)
    wall('bg', (0.02, 0.05, 0.055), y=1.75)
    g = place('guitar', 1.2, loc=(0.4, 0.95, 0), rot=(math.radians(-12), 0, math.radians(-14)))
    v = place('vinyl', 0.6, loc=(-0.75, -0.25, 0), rot=(math.radians(0), 0, math.radians(15)))
    # second record leaning
    v2 = place('vinyl', 0.6, loc=(-0.85, 1.2, 0.0), rot=(math.radians(76), 0, math.radians(-8)))
    area_light('teal', (-2.6, -0.6, 2.0), (-0.3, 0.6, 0.4), 380, size=1.4, size_y=1.0, color=(0.15, 0.8, 0.85))
    area_light('orange', (2.2, 1.2, 1.6), (0.4, 0.9, 0.9), 1300, size=0.5, size_y=2.2, color=(1.0, 0.45, 0.12))
    area_light('key', (0.8, -2.6, 2.2), (0.3, 0.8, 0.9), 160, size=1.2, size_y=1.2, color=(1.0, 0.85, 0.7))
    area_light('fill', (0.5, -2.5, 0.8), (0, 0, 0.5), 30, size=2.0, color=(0.6, 0.7, 0.8))
    target = Vector((0.0, 0.6, 0.95))
    cam = Vector((0.2, -3.6, 1.2))
    camera(cam, target + Vector((0, 0, -0.05)), lens=50, dof=(cam - Vector((0.4, 0.9, 1.0))).length, fstop=2.0)
    finish('music', samples, pct, look='AgX - Punchy')


SCENES = dict(coffee=coffee, skincare=skincare, restaurant=restaurant, music=music)

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    samples = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 96
    pct = int(argv[argv.index('--pct') + 1]) if '--pct' in argv else 100
    names = [a for a in argv if a in SCENES] or list(SCENES)
    for n in names:
        SCENES[n](samples, pct)
