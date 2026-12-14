"""Service-catalog hero models."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from oz3d import *  # noqa

MODELS = {}


def model(name, group='services', **kw):
    def deco(fn):
        MODELS[name] = dict(build=fn, group=group, **kw)
        return fn
    return deco


# =========================================================================== LAPTOP
def _alu(name='ALUMINIUM'):
    return mat(name, (0.80, 0.81, 0.82), 1.0, 0.30)


def _screen_mat(tex='screen_code.jpg', strength=1.0):
    return mat('SCREEN', (0.02, 0.02, 0.03), 0.0, 0.25, emission=(1, 1, 1), emission_strength=strength,
               emission_tex=tex)


KEY_ROWS = [
    # (row height in u, [key widths in u])
    (0.62, [1.5] + [1.0] * 12 + [1.0]),
    (1.0, [1.0] * 13 + [1.5]),
    (1.0, [1.5] + [1.0] * 13),
    (1.0, [1.75] + [1.0] * 11 + [1.75]),
    (1.0, [2.25] + [1.0] * 10 + [2.25]),
    (1.0, [1.0, 1.0, 1.0, 1.25, 5.0, 1.25, 1.0, 'arrows']),
]


@model('laptop', preview=dict(elev=20, azim=-32, lens=70))
def laptop():
    mm = 0.001
    W, D, H = 304.0, 214.0, 12.5
    alu = _alu()
    alu_dark = mat('ALUMINIUM_DARK', (0.18, 0.185, 0.19), 1.0, 0.38)
    keycap = mat('KEYCAP', (0.018, 0.018, 0.02), 0.0, 0.48, coat=0.15, coat_rough=0.3)
    bezel = mat('DISPLAY_BEZEL', (0.005, 0.005, 0.006), 0.0, 0.06, coat=1.0, coat_rough=0.01)
    rubber = mat('RUBBER', (0.02, 0.02, 0.02), 0.0, 0.8)
    screen_m = _screen_mat()

    # ---- base
    base = slab('laptop_base', rounded_rect(W * mm, D * mm, 11 * mm, seg=12), 0, H * mm)
    # keyboard well
    u = 18.6
    kb_w, kb_h = 14.5 * u + 3, (5 + 0.62) * u + 3
    kb_cy = 28.0
    well = slab('well', rounded_rect(kb_w * mm, kb_h * mm, 3 * mm, 6, 0, kb_cy * mm), (H - 0.9) * mm, (H + 2) * mm)
    boolean(base, well)
    # trackpad recess
    tpr = slab('tprec', rounded_rect(129 * mm, 81 * mm, 5.5 * mm, 8, 0, -58 * mm), (H - 0.35) * mm, (H + 2) * mm)
    boolean(base, tpr)
    # side ports (2x USB-C left, 1 right)
    for k, (sx, py) in enumerate(((-1, 40), (-1, 20), (1, 30))):
        port = slab('port', rounded_rect(9 * mm, 3.2 * mm, 1.55 * mm, 6), -6 * mm, 6 * mm)
        port.rotation_euler = (0, math.pi / 2, 0)
        port.location = (sx * W / 2 * mm, py * mm, 5.2 * mm)
        apply_rot_loc(port)
        boolean(base, port)
    # trackpad (separate inset glass-like plate, joined later)
    tp = slab('trackpad', rounded_rect(128 * mm, 80 * mm, 5 * mm, 8, 0, -58 * mm), (H - 1.2) * mm, (H - 0.12) * mm)
    tp_m = mat('TRACKPAD', (0.76, 0.77, 0.78), 1.0, 0.22)
    assign(tp, tp_m)
    bevel(tp, 0.3 * mm, 2, 40)
    apply_mods(tp)
    # hinge barrel
    hinge = cylinder('hinge', 4.4 * mm, 262 * mm, 48, loc=(0, (D / 2 - 6.5) * mm, (H + 0.6) * mm), axis='X')
    assign(hinge, alu_dark)
    bevel(hinge, 0.8 * mm, 3, 40)
    apply_mods(hinge)
    # feet
    feet = []
    for fx in (-1, 1):
        for fy in (-1, 1):
            f = cylinder('foot', 6 * mm, 1.6 * mm, 32, loc=(fx * 125 * mm, fy * 85 * mm, -0.3 * mm))
            assign(f, rubber)
            bevel(f, 0.6 * mm, 2, 40)
            apply_mods(f)
            feet.append(f)
    assign(base, alu)
    bevel(base, 1.4 * mm, 3, 35)
    apply_mods(base)
    join([base, tp, hinge] + feet, 'laptop_base')

    # ---- keys
    keys = []
    x0 = -14.5 * u / 2
    ytop = kb_cy + kb_h / 2 - 1.5
    y = ytop
    for rh, widths in KEY_ROWS:
        x = x0
        for wu in widths:
            if wu == 'arrows':
                aw = u
                for ax in range(3):
                    cx = x + ax * aw + aw / 2
                    if ax == 1:
                        for hy in (0, 1):
                            keys.append(_keycap(cx, y - u * 0.25 - hy * u * 0.5, aw - 2.0, u * 0.5 - 1.6, mm, H))
                    else:
                        keys.append(_keycap(cx, y - u * 0.75, aw - 2.0, u * 0.5 - 1.6, mm, H))
                x += 3 * aw
                continue
            kw = wu * u
            keys.append(_keycap(x + kw / 2, y - rh * u / 2, kw - 2.4, rh * u - 2.4, mm, H))
            x += kw
        y -= rh * u
    kobj = join(keys, 'laptop_keys')
    assign(kobj, keycap)
    strip_uv(kobj)
    strip_uv(base)

    # ---- lid (modelled closed, origin on the hinge axis, then opened)
    LT = 4.8
    hinge_y, hinge_z = (D / 2 - 6.5), H + 0.6
    lid = slab('laptop_lid', rounded_rect(W * mm, (D - 2) * mm, 11 * mm, seg=12, cy=-1 * mm), (H + 0.6) * mm, (H + 0.6 + LT) * mm)
    # bottom (display side) faces -> bezel material
    assign(lid, alu, bezel)
    for p in lid.data.polygons:
        if p.normal.z < -0.9:
            p.material_index = 1
    bevel(lid, 1.2 * mm, 3, 35)
    apply_mods(lid)
    # inset black glass panel covering the display side
    glass = slab('glass', rounded_rect((W - 3) * mm, (D - 5) * mm, 9.5 * mm, seg=12, cy=-1 * mm), (H + 0.45) * mm, (H + 0.62) * mm)
    assign(glass, bezel)
    cam = cylinder('cam', 1.3 * mm, 0.2 * mm, 24, loc=(0, (-D / 2 + 5.2) * mm, (H + 0.42) * mm))
    assign(cam, mat('CAMERA_LENS', (0.0, 0.0, 0.0), 0.0, 0.05, coat=1.0))
    join([lid, glass, cam], 'laptop_lid')
    strip_uv(lid)
    # screen plane (UV 0..1, u -> right, v -> up when open). Faces -Z when closed.
    sw, sh = 286.0, 182.0
    scr = plane('laptop_screen', sw * mm, sh * mm)
    scr.data.transform(Matrix.Rotation(math.pi, 4, 'X'))  # face -Z, v runs towards -Y (lid top)
    scr.location = (0, (hinge_y - 14.5 - sh / 2) * mm, (H + 0.40) * mm)
    assign(scr, screen_m)
    set_origin(lid, (0, hinge_y * mm, hinge_z * mm))
    set_parent(scr, lid)
    lid.rotation_euler = (math.radians(-105), 0, 0)
    update()
    return [base, kobj, lid]


def _keycap(cx, cy, w, h, mm, H):
    k = slab('key', rounded_rect(w * mm, h * mm, 1.6 * mm, 3, cx * mm, cy * mm), (H - 0.9) * mm, (H - 0.9 + 1.35) * mm)
    bevel(k, 0.38 * mm, 2, 40, weighted=False)
    apply_mods(k)
    return k


# =========================================================================== CINEMA CAMERA
def gear_outline(r_root, r_tip, teeth, flat=0.35):
    pts = []
    for i in range(teeth):
        a0 = TAU * i / teeth
        da = TAU / teeth
        # root -> flank -> tip -> flank
        for (f, r) in ((0.0, r_root), (0.18, r_root), (0.32, r_tip), (0.68, r_tip), (0.82, r_root)):
            a = a0 + da * f
            pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def ribbed_outline(r_in, r_out, ribs, per=6):
    pts = []
    n = ribs * per
    for i in range(n):
        a = TAU * i / n
        t = (i % per) / per
        r = r_in + (r_out - r_in) * (0.5 + 0.5 * math.cos(TAU * t))
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def _axis_y(ob, y0, z0=0.0, x0=0.0):
    """Object built along +Z from z=0 -> rotate so its axis points -Y starting at y0."""
    ob.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # +Z -> -Y
    ob.data.transform(Matrix.Translation((x0, y0, z0)))
    return ob


def _reel(name, mm, r=52, t=13, holes=5):
    alu = mat('REEL_ALU', (0.72, 0.73, 0.75), 1.0, 0.26)
    hubm = mat('METAL_DARK', (0.05, 0.05, 0.055), 1.0, 0.35)
    prof = fillet([(0, -t / 2), (r - 3, -t / 2), (r, -t / 2 + 1.5), (r, t / 2 - 1.5), (r - 3, t / 2), (0, t / 2)],
                  [0, 1.2, 0.8, 0.8, 1.2, 0], seg=4)
    disc = lathe(name, [(a * mm, b * mm) for a, b in prof], segs=72)
    # recessed faces
    for sgn in (-1, 1):
        rec = cylinder('rec', (r - 6) * mm, 6 * mm, 72, loc=(0, 0, sgn * (t / 2 + 3 - 1.6) * mm))
        boolean(disc, rec)
    for k in range(holes):
        a = TAU * k / holes + math.pi / 2
        h = slab('hole', fillet([(math.cos(a + d) * rr, math.sin(a + d) * rr) for rr, d in
                                 ((16, -0.42), (40, -0.36), (40, 0.36), (16, 0.42))], 4.0, seg=6, closed=True), -t, t)
        h.data.transform(Matrix.Scale(mm, 4))
        boolean(disc, h)
    hub = cylinder('hub', 9 * mm, (t + 4) * mm, 48)
    assign(disc, alu)
    bevel(disc, 0.6 * mm, 2, 40)
    apply_mods(disc)
    assign(hub, hubm)
    bevel(hub, 1.0 * mm, 2, 40)
    apply_mods(hub)
    cap = cylinder('cap', 4 * mm, (t + 7) * mm, 32)
    assign(cap, mat('METAL_BRIGHT', (0.85, 0.85, 0.86), 1.0, 0.18))
    bevel(cap, 0.8 * mm, 2, 40)
    apply_mods(cap)
    join([disc, hub, cap], name)
    # axis Z -> X (spin axis = X)
    disc.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y'))
    strip_uv(disc)
    return disc


@model('cinema_camera', preview=dict(elev=16, azim=-48, lens=70))
def cinema_camera():
    mm = 0.001
    paint = mat('BODY_PAINT', (0.028, 0.028, 0.03), 0.0, 0.42, coat=0.25, coat_rough=0.3)
    mdark = mat('METAL_DARK', (0.05, 0.05, 0.055), 1.0, 0.35)
    mbright = mat('METAL_BRIGHT', (0.85, 0.85, 0.86), 1.0, 0.18)
    rubber = mat('RUBBER', (0.018, 0.018, 0.018), 0.0, 0.75)
    red = mat('ACCENT_RED', (0.55, 0.02, 0.015), 0.0, 0.3, coat=0.6)
    lcd = mat('LCD_GLASS', (0.01, 0.012, 0.016), 0.0, 0.05, coat=1.0, emission=(0.05, 0.12, 0.2), emission_strength=1.0)
    glass = mat('LENS_GLASS', (0.02, 0.025, 0.035), 0.0, 0.02, coat=1.0, coat_rough=0.0, specular=1.0)
    try:
        glass.node_tree.nodes['Principled BSDF'].inputs['Thin Film Thickness'].default_value = 380
    except Exception:
        pass
    BW, BL, BH = 116, 190, 132
    lz = 74.0  # lens axis height

    # ---------------- body
    body = slab('camera_body', rounded_rect(BW * mm, BL * mm, 7 * mm, 6), 0, BH * mm)
    # side recess panel on -X face
    pnl = box('pnl', (6 * mm, 120 * mm, 82 * mm), loc=(-BW / 2 * mm, 18 * mm, 72 * mm))
    boolean(body, pnl)
    assign(body, paint)
    bevel(body, 3.2 * mm, 3, 35)
    apply_mods(body)
    parts = [body]
    # inner panel plate
    plate = slab('plate', rounded_rect(78 * mm, 116 * mm, 4 * mm, 5), 0, 1.2 * mm)
    plate.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Y'))
    plate.location = (-(BW / 2 - 3) * mm, 18 * mm, 72 * mm)
    apply_rot_loc(plate)
    assign(plate, mdark)
    bevel(plate, 0.5 * mm, 2, 40)
    apply_mods(plate)
    parts.append(plate)
    # LCD + buttons on the plate
    lc = slab('lcd', rounded_rect(30 * mm, 54 * mm, 2.5 * mm, 4), 0, 1.0 * mm)
    lc.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Y'))
    lc.location = (-(BW / 2 - 4.2) * mm, 40 * mm, 90 * mm)
    apply_rot_loc(lc)
    assign(lc, lcd)
    bevel(lc, 0.3 * mm, 2, 40)
    apply_mods(lc)
    parts.append(lc)
    for i in range(4):
        b = cylinder('btn', 4.2 * mm, 3 * mm, 24, axis='X', loc=(-(BW / 2 - 0.6) * mm, (-18 + i * 13) * mm, 56 * mm))
        assign(b, red if i == 0 else mbright)
        bevel(b, 0.7 * mm, 2, 40)
        apply_mods(b)
        parts.append(b)
    # screws
    for (sy, sz) in ((-33, 39), (-33, 105), (69, 39), (69, 105)):
        s = cylinder('screw', 2.6 * mm, 2 * mm, 20, axis='X', loc=(-(BW / 2 - 1.5) * mm, sy * mm, sz * mm))
        assign(s, mbright)
        bevel(s, 0.5 * mm, 2, 40)
        apply_mods(s)
        parts.append(s)
    # front mount ring
    mount = lathe('mount', [(a * mm, b * mm) for a, b in fillet([(0, 0), (54, 0), (54, 10), (47, 10), (47, 14), (0, 14)], [0, 1, 1, .5, .5, 0], 3)], segs=96)
    _axis_y(mount, -BL / 2 * mm, lz * mm)
    assign(mount, mdark)
    parts.append(mount)
    # eyepiece (back, -X side)
    ep = lathe('eyepiece', [(a * mm, b * mm) for a, b in fillet([(0, 0), (13, 0), (13, 40), (19, 46), (19, 62), (14, 62), (12, 58), (0, 58)], [0, 1, 4, 3, 2, 1, 1, 0], 4)], segs=64)
    ep.data.transform(Matrix.Rotation(math.radians(-90), 4, 'X'))  # +Z -> +Y
    ep.data.transform(Matrix.Translation((-(BW / 2 - 14) * mm, (BL / 2 - 4) * mm, 104 * mm)))
    assign(ep, rubber)
    parts.append(ep)
    # rods + matte box bracket
    for sx in (-30, 30):
        rod = cylinder('rod', 7.5 * mm, 215 * mm, 32, axis='Y', loc=(sx * mm, (-BL / 2 - 100) * mm, 14 * mm))
        assign(rod, mbright)
        bevel(rod, 1 * mm, 2, 40)
        apply_mods(rod)
        parts.append(rod)
    brk = slab('bracket', rounded_rect(96 * mm, 26 * mm, 6 * mm, 5), 0, 20 * mm)
    brk.location = (0, (-BL / 2 - 4) * mm, 2 * mm)
    apply_rot_loc(brk)
    assign(brk, mdark)
    bevel(brk, 1.5 * mm, 2, 35)
    apply_mods(brk)
    parts.append(brk)
    # matte box (loft shell) at the front
    mb_y0, mb_len = -BL / 2 - 158, 44
    path = [(0, (mb_y0 - t * mb_len) * mm, lz * mm) for t in np.linspace(0, 1, 8)]
    sec = rounded_rect(102 * mm, 128 * mm, 10 * mm, 6)
    shell = sweep('mattebox', path, sec, cap=False, up=(1, 0, 0),
                  scale_fn=lambda t: (1 + 0.18 * t, 1 + 0.25 * t))
    solidify(shell, 3.2 * mm, offset=1)
    assign(shell, paint)
    apply_mods(shell)
    bevel(shell, 0.9 * mm, 2, 40)
    apply_mods(shell)
    parts.append(shell)
    # matte box rear plate (donut) + support arm
    rp = slab('mbrear', rounded_rect(130 * mm, 104 * mm, 11 * mm, 6), 0, 6 * mm)
    hole = cylinder('mbhole', 50 * mm, 30 * mm, 64)
    boolean(rp, hole)
    rp.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    rp.location = (0, (mb_y0 + 6) * mm, lz * mm)
    apply_rot_loc(rp)
    assign(rp, mdark)
    bevel(rp, 1 * mm, 2, 40)
    apply_mods(rp)
    parts.append(rp)
    arm = box('mbarm', (90 * mm, 18 * mm, 14 * mm), loc=(0, (mb_y0 - 2) * mm, 14 * mm))
    up = box('mbup', (16 * mm, 12 * mm, 26 * mm), loc=(0, (mb_y0 + 2) * mm, 26 * mm))
    for o in (arm, up):
        assign(o, mdark)
        bevel(o, 2 * mm, 2, 35)
        apply_mods(o)
        parts.append(o)
    # flags (french flag on top, side wings)
    fy = (mb_y0 - mb_len) * mm
    top = slab('flag_top', rounded_rect(166 * mm, 52 * mm, 4 * mm, 4), 0, 2.4 * mm)
    top.data.transform(Matrix.Translation((0, -26 * mm, 0)))
    top.rotation_euler = (math.radians(-14), 0, 0)
    top.location = (0, fy + 2 * mm, (lz + 51 * 1.18 + 2) * mm)
    apply_rot_loc(top)
    parts.append(top)
    for sx in (-1, 1):
        wing = slab('wing', rounded_rect(116 * mm, 42 * mm, 4 * mm, 4), 0, 2.4 * mm)
        wing.data.transform(Matrix.Translation((0, -21 * mm, 0)))  # hinge on local y=0
        wing.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y'))
        wing.rotation_euler = (0, 0, sx * math.radians(18))
        wing.location = (sx * (64 * 1.25 + 1.5) * mm, fy + 2 * mm, lz * mm)
        apply_rot_loc(wing)
        parts.append(wing)
    for fl in parts[-3:]:
        assign(fl, paint)
        bevel(fl, 0.8 * mm, 2, 40)
        apply_mods(fl)
    # top handle on the -X top edge
    hp = [(-34, -78, BH - 2), (-34, -70, BH + 30), (-34, -56, BH + 44), (-34, 20, BH + 44), (-34, 34, BH + 30), (-34, 42, BH - 2)]
    hpath = catmull([(a * mm, b * mm, c * mm) for a, b, c in hp], per_seg=10)
    handle = sweep('handle', hpath, circle(8.5 * mm, 28), up=(1, 0, 0))
    assign(handle, rubber)
    parts.append(handle)
    for hy in (-74, 38):
        blk = box('hblock', (22 * mm, 22 * mm, 14 * mm), loc=(-34 * mm, hy * mm, (BH + 5) * mm))
        assign(blk, mdark)
        bevel(blk, 2.5 * mm, 3, 35)
        apply_mods(blk)
        parts.append(blk)
    # magazine saddle under the reels
    sad = slab('saddle', rounded_rect(30 * mm, 170 * mm, 8 * mm, 5, cx=14 * mm, cy=8 * mm), BH * mm, (BH + 16) * mm)
    assign(sad, mdark)
    bevel(sad, 2 * mm, 3, 35)
    apply_mods(sad)
    parts.append(sad)
    for o in parts:
        strip_uv(o)
    join(parts, 'camera_body')

    # ---------------- lens (built along +Z, then pointed to -Y)
    L = 150
    lp = fillet([(0, 0), (44, 0), (44, 10), (41, 12), (41, 120), (45, 124), (47.5, 150), (42, 150), (39.8, 146), (39.8, 128), (0, 128)],
                [0, .6, 1, 1, 1, 2, 1, 1, 1, .5, 0], seg=4)
    barrel = lathe('camera_lens', [(a * mm, b * mm) for a, b in lp], segs=80)
    assign(barrel, mdark)
    smooth_by_angle(barrel, 40)
    lens_parts = [barrel]
    for (z0, z1, kind) in ((22, 40, 'gear'), (46, 84, 'rib'), (92, 104, 'gear'), (110, 114, 'red')):
        if kind == 'gear':
            g = slab('gear', gear_outline(45.5 * mm, 48.5 * mm, 60), z0 * mm, z1 * mm)
            assign(g, mdark)
        elif kind == 'rib':
            g = slab('rib', ribbed_outline(44.2 * mm, 46.4 * mm, 40, 5), z0 * mm, z1 * mm)
            assign(g, rubber)
        else:
            g = cylinder('redring', 41.7 * mm, (z1 - z0) * mm, 96, loc=(0, 0, (z0 + z1) / 2 * mm))
            assign(g, red)
        smooth_by_angle(g, 50)
        lens_parts.append(g)
    # inner black baffles behind the glass
    for o in lens_parts:
        strip_uv(o)
    join(lens_parts, 'camera_lens')
    _axis_y(barrel, (-BL / 2 - 14) * mm, lz * mm)
    # glass front element (spherical cap)
    R = 70.0
    cap_h = R - math.sqrt(R * R - 39.6 ** 2)
    gp = [(R * math.sin(a), 130 + R * math.cos(a) - (R - cap_h)) for a in np.linspace(0, math.asin(39.6 / R), 18)]
    gp = gp + [(39.6, 129.0), (0, 129.0)]
    g = lathe('camera_glass', [(a * mm, b * mm) for a, b in gp], segs=96)
    assign(g, glass)
    smooth_by_angle(g, 45)
    strip_uv(g)
    _axis_y(g, (-BL / 2 - 14) * mm, lz * mm)
    set_origin(barrel, (0, (-BL / 2 - 14) * mm, lz * mm))
    set_origin(g, (0, (-BL / 2 - 14 - 130) * mm, lz * mm))

    # ---------------- reels (spin about their own X axis)
    rf = _reel('reel_front', mm)
    rb = _reel('reel_back', mm)
    rz = BH + 16 + 55
    rf.location = (14 * mm, -34 * mm, rz * mm)
    rb.location = (14 * mm, 76 * mm, rz * mm)
    update()
    set_parent(barrel, body)
    set_parent(g, barrel)
    set_parent(rf, body)
    set_parent(rb, body)
    set_origin(body, (0, 0, 0))
    return [body]


# =========================================================================== CLAPPER
def _front_uv(ob):
    """Planar UV on the XZ plane (front view, u -> +X, v -> +Z)."""
    planar_uv(ob, 'Y')


@model('clapper', preview=dict(elev=12, azim=-24, lens=70), pose='_clapper_pose')
def clapper():
    mm = 0.001
    W, H, T = 270.0, 228.0, 10.0
    slate = mat('SLATE_BLACK', (0.012, 0.012, 0.014), 0.0, 0.22, coat=0.8, coat_rough=0.05)
    stripes = mat('STRIPES', (1, 1, 1), 0.0, 0.25, coat=0.6, base_tex='clapper_stripes.png')
    hingem = mat('METAL_BRIGHT', (0.85, 0.85, 0.86), 1.0, 0.18)
    label_m = mat('LABEL', (1, 1, 1), 0.0, 0.55, base_tex='clapper_label.jpg')

    def board_xz(name, w, h, t, z0, r=4.0):
        ob = slab(name, rounded_rect(w * mm, h * mm, r * mm, 5), -t / 2 * mm, t / 2 * mm)
        ob.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # XY -> XZ, thickness along Y
        ob.data.transform(Matrix.Translation((0, 0, (z0 + h / 2) * mm)))
        return ob

    board = board_xz('clapper_board', W, H, T, 0, 6)
    assign(board, slate)
    bevel(board, 1.6 * mm, 3, 35)
    apply_mods(board)
    strip_uv(board)
    # fixed lower stick
    SH, ST = 40.0, 13.0
    low = board_xz('lowstick', W, SH, ST, H + 1, 3)
    _front_uv(low)
    assign(low, stripes)
    bevel(low, 1.2 * mm, 3, 35)
    apply_mods(low)
    # hinge knuckles + pin
    hx, hz = -W / 2 + 9, H + 1 + SH + 1.0
    pin = cylinder('pin', 5.2 * mm, (ST + 6) * mm, 32, axis='Y', loc=(hx * mm, 0, hz * mm))
    assign(pin, hingem)
    bevel(pin, 1.0 * mm, 2, 40)
    apply_mods(pin)
    plate = board_xz('hplate', 26, 24, ST + 2, H + SH - 12, 3)
    plate.data.transform(Matrix.Translation(((hx + 2) * mm, 0, 0)))
    assign(plate, hingem)
    bevel(plate, 0.8 * mm, 2, 35)
    apply_mods(plate)
    join([board, low, pin, plate], 'clapper_board')
    # label plane on the front face
    lab = plane('clapper_label', (W - 22) * mm, (H - 22) * mm)
    lab.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # face -Y, v -> +Z
    lab.location = (0, (-T / 2 - 0.15) * mm, H / 2 * mm)
    assign(lab, label_m)
    set_parent(lab, board)
    # hinged top arm (pivot at the hinge pin, rotate around the board normal)
    top = board_xz('clapper_top', W, SH, ST, H + 1 + SH + 2, 3)
    _front_uv(top)
    # mirror stripe direction on the arm
    for l in top.data.uv_layers.active.data:
        l.uv = (1 - l.uv[0], l.uv[1])
    assign(top, stripes)
    bevel(top, 1.2 * mm, 3, 35)
    apply_mods(top)
    set_origin(top, (hx * mm, 0, hz * mm))
    set_parent(top, board)
    return [board]


def _clapper_pose(roots):
    top = bpy.data.objects['clapper_top']
    top.rotation_euler = (0, math.radians(-24), 0)


# =========================================================================== DATA / SECURITY
ACCENT = (0.62, 0.71, 1.0)   # site accent #9fb6ff


def _glow(strength=6.0, color=ACCENT, name='GLOW'):
    return mat(name, color, 0.0, 0.3, emission=color, emission_strength=strength)


@model('database', preview=dict(elev=24, azim=-25, lens=70))
def database():
    mm = 0.001
    metal = mat('DB_METAL', (0.36, 0.37, 0.40), 1.0, 0.36, normal_tex='brushed_radial_n.jpg', normal_strength=0.35)
    dark = mat('DB_METAL_DARK', (0.05, 0.052, 0.058), 1.0, 0.3)
    glow = _glow(1.2, (0.12, 0.3, 1.0))
    side_m = mat('DB_METAL_SIDE', (0.50, 0.51, 0.54), 1.0, 0.3)
    R, H, G = 120.0, 48.0, 14.0
    roots = []
    for i in range(3):
        z0 = i * (H + G)
        p = fillet([(0, 0), (R, 0), (R, H), (0, H)], [0, 5, 5, 0], seg=6)
        if i == 2:  # top face: inlaid groove for the glow ring
            p = p[:-1] + [(R - 26, H), (R - 26, H - 3), (R - 34, H - 3), (R - 34, H), (0, H)]
        p += []
        disk = lathe(f'db_disk_{i}', [(a * mm, (c + z0) * mm) for a, c in p], segs=128)
        planar_uv(disk, 'Z', bounds=(-R * mm, R * mm, -R * mm, R * mm))
        assign(disk, metal, side_m)
        for poly in disk.data.polygons:
            if abs(poly.normal.z) < 0.7:
                poly.material_index = 1
        smooth_by_angle(disk, 35)
        parts = [disk]
        # two fine machined grooves around the side
        for gz in (H * 0.22, H * 0.78):
            gr = lathe('groove', [(a * mm, (c + z0) * mm) for a, c in [(R - 0.8, gz - 0.7), (R + 0.15, gz - 0.7), (R + 0.15, gz + 0.7), (R - 0.8, gz + 0.7)]], segs=128, closed=True)
            assign(gr, dark)
            parts.append(gr)
        # status LEDs on the front
        for k in range(3):
            a = math.radians(-90 - 14 + k * 7)
            d = cylinder('led', 2.6 * mm, 2 * mm, 20, axis='Y')
            d.rotation_euler = (0, 0, a + math.pi / 2)
            d.location = (math.cos(a) * (R - 0.4) * mm, math.sin(a) * (R - 0.4) * mm, (z0 + H / 2) * mm)
            apply_rot_loc(d)
            assign(d, glow)
            parts.append(d)
        join(parts, f'db_disk_{i}')
        set_origin(disk, (0, 0, (z0 + H / 2) * mm))
        roots.append(disk)
    # glow rings: two in the gaps (with a dark core behind), one inlaid on the top face
    for i in range(3):
        if i < 2:
            zc = (i + 1) * (H + G) - G / 2
            rp = fillet([(R - 18, -2.0), (R - 3, -2.0), (R - 3, 2.0), (R - 18, 2.0)], [0.8] * 4, 3, closed=True)
        else:
            zc = 3 * (H + G) - G - 2.2
            rp = fillet([(R - 33.4, -1.0), (R - 26.6, -1.0), (R - 26.6, 1.0), (R - 33.4, 1.0)], [0.5] * 4, 3, closed=True)
        ring = lathe(f'db_ring_{i}', [(a * mm, (c + zc) * mm) for a, c in rp], segs=128, closed=True)
        assign(ring, glow)
        smooth_by_angle(ring, 35)
        strip_uv(ring)
        set_origin(ring, (0, 0, zc * mm))
        roots.append(ring)
    for i in (1, 2):
        zc = i * (H + G) - G / 2
        core = cylinder('core', (R - 20) * mm, (G + 2) * mm, 96, loc=(0, 0, zc * mm))
        assign(core, dark)
        smooth_by_angle(core, 35)
        planar_uv(core, 'Z')
        join([roots[i - 1], core], f'db_disk_{i - 1}')
    return roots


@model('padlock', preview=dict(elev=14, azim=-26, lens=85))
def padlock():
    mm = 0.001
    body_m = mat('LOCK_BODY', (0.11, 0.115, 0.125), 1.0, 0.28)
    chrome = mat('LOCK_CHROME', (0.92, 0.92, 0.93), 1.0, 0.07)
    brass = mat('LOCK_BRASS', (0.86, 0.64, 0.32), 1.0, 0.22)
    hole_m = mat('LOCK_KEYHOLE', (0.005, 0.005, 0.005), 0.0, 0.6)
    W, D, H = 64.0, 30.0, 54.0
    body = slab('lock_body', superellipse(W * mm, D * mm, 5.0, 96), 0, H * mm)
    # shackle bores
    for sx in (-19.5, 19.5):
        bore = cylinder('bore', 6.4 * mm, 30 * mm, 32, loc=(sx * mm, 0, H * mm))
        boolean(body, bore)
    # keyhole: recess for the plug on the front (-Y) face
    plug_hole = cylinder('plugh', 10.5 * mm, 10 * mm, 64, axis='Y', loc=(0, -D / 2 * mm, 20 * mm))
    boolean(body, plug_hole)
    # decorative groove wrapping around the body near the top
    gz = H - 8.0
    ring = slab('ringcut', superellipse((W + 4) * mm, (D + 4) * mm, 5.0, 96), (gz - 0.6) * mm, (gz + 0.6) * mm)
    inner = slab('ringin', superellipse((W - 1.6) * mm, (D - 1.6) * mm, 5.0, 96), (gz - 1) * mm, (gz + 1) * mm)
    boolean(ring, inner)
    boolean(body, ring)
    assign(body, body_m)
    bevel(body, 2.4 * mm, 3, 30)
    apply_mods(body)
    # brass key plug + keyway
    plug = lathe('plug', [(a * mm, c * mm) for a, c in fillet([(0, 0), (10.0, 0), (10.0, 4.6), (9.2, 5.6), (0, 5.6)], [0, 0, .6, .6, 0], 4)], segs=64)
    plug.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # axis -> -Y
    plug.data.transform(Matrix.Translation((0, (-D / 2 + 4.6) * mm, 20 * mm)))
    kw = slab('keyway', [(x * mm, y * mm) for x, y in fillet([(-1.1, -6.5), (1.1, -6.5), (1.1, 2.2), (2.4, 3.2), (2.4, 6.2), (-2.4, 6.2), (-2.4, 3.2), (-1.1, 2.2)], 0.5, 3, closed=True)], -8 * mm, 8 * mm)
    kw.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    kw.data.transform(Matrix.Translation((0, (-D / 2 - 1.0) * mm, 20 * mm)))
    boolean(plug, kw)
    assign(plug, brass)
    smooth_by_angle(plug, 40)
    # dark keyway interior
    kin = slab('kin', [(x * mm, y * mm) for x, y in fillet([(-1.1, -6.5), (1.1, -6.5), (1.1, 2.2), (2.4, 3.2), (2.4, 6.2), (-2.4, 6.2), (-2.4, 3.2), (-1.1, 2.2)], 0.5, 3, closed=True)], 0, 0.3 * mm)
    kin.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    kin.data.transform(Matrix.Translation((0, (-D / 2 + 3.8) * mm, 20 * mm)))
    assign(kin, hole_m)
    join([body, plug, kin], 'lock_body')
    strip_uv(body)
    # shackle: U with long left leg, translate +Z (glTF +Y) to open
    r = 5.6
    span = 19.5
    top = H + 34
    pts = [(-span, 0, H - 18)]
    pts += [(-span, 0, top - span)]
    for a in np.linspace(math.pi, 0, 25)[1:-1]:
        pts.append((span * math.cos(a), 0, top - span + span * math.sin(a)))
    pts += [(span, 0, top - span), (span, 0, H - 10)]
    pts = resample(pts, 90)
    sh = sweep('lock_shackle', [(x * mm, y * mm, z * mm) for x, y, z in pts], circle(r * mm, 36), up=(0, 1, 0))
    assign(sh, chrome)
    smooth(sh)
    # rounded leg ends (domes)
    for (x, z) in ((-span, H - 18), (span, H - 10)):
        cap = uvsphere('legcap', r * mm, 36, 18, loc=(x * mm, 0, z * mm))
        assign(cap, chrome)
        smooth(cap)
        join([sh, cap], 'lock_shackle')
    strip_uv(sh)
    set_origin(sh, (0, 0, H * mm))
    set_origin(body, (0, 0, 0))
    return [body, sh]


@model('cloud', preview=dict(elev=10, azim=-15, lens=70))
def cloud():
    satin = mat('CLOUD_SATIN', (0.80, 0.81, 0.84), 0.0, 0.42, sheen=0.6, sheen_tint=(0.85, 0.9, 1.0), coat=0.15, coat_rough=0.3)
    mb = bpy.data.metaballs.new('cloudmb')
    mb.resolution = 0.034
    mb.render_resolution = 0.034
    mb.threshold = 0.6
    rng = np.random.default_rng(4)
    blobs = [(0.0, 0.0, 0.30, 0.78), (-0.66, 0.02, 0.12, 0.58), (0.70, -0.02, 0.16, 0.62), (-1.18, 0.0, -0.06, 0.40),
             (1.22, 0.02, -0.04, 0.44), (0.28, 0.0, 0.78, 0.46), (-0.32, 0.04, 0.66, 0.48), (0.22, -0.38, 0.02, 0.46),
             (-0.42, -0.32, -0.02, 0.42), (0.75, -0.3, -0.02, 0.36), (0.08, 0.38, 0.08, 0.52), (-0.75, 0.32, 0.0, 0.40),
             (0.62, 0.36, 0.05, 0.40), (0.95, 0.0, 0.45, 0.32), (-0.95, 0.0, 0.32, 0.30)]
    for (x, y, z, r) in blobs:
        e = mb.elements.new()
        e.co = (x, y, z)
        e.radius = r
        e.stiffness = 3.2
    # flat-ish bottom
    e = mb.elements.new(type='ELLIPSOID')
    e.co = (0, 0, -0.18)
    e.size_x, e.size_y, e.size_z = 1.2, 0.4, 0.1
    e.radius = 0.55
    e.stiffness = 3.0
    ob = bpy.data.objects.new('cloudtmp', mb)
    link(ob)
    update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True)
    c = mesh_obj('cloud', mesh=me)
    m = c.modifiers.new('sm2', 'SMOOTH')
    m.factor = 0.5
    m.iterations = 3
    apply_mods(c)
    assign(c, satin)
    smooth(c)
    strip_uv(c)
    print('cloud verts', len(c.data.vertices))
    return [c]


# =========================================================================== SERVER RACK
@model('server_rack', preview=dict(elev=16, azim=-32, lens=70))
def server_rack():
    mm = 0.001
    paint = mat('RACK_PAINT', (0.03, 0.032, 0.036), 0.0, 0.42, coat=0.2, coat_rough=0.3)
    blade_m = mat('BLADE_METAL', (0.20, 0.205, 0.215), 1.0, 0.33)
    fin_m = mat('VENT_FIN', (0.06, 0.062, 0.066), 1.0, 0.4)
    back_m = mat('VENT_BACK', (0.006, 0.006, 0.007), 0.0, 0.8)
    chrome = mat('HANDLE_CHROME', (0.9, 0.9, 0.91), 1.0, 0.1)
    led = mat('LED', ACCENT, 0.0, 0.3, emission=ACCENT, emission_strength=12.0)
    W, D, H = 460.0, 500.0, 600.0
    cab = slab('rack_body', rounded_rect(W * mm, D * mm, 16 * mm, 8), 0, H * mm)
    # front pocket, 470 mm deep, leaving a 18 mm frame + 30 mm top/bottom rails
    opening = box('open', ((W - 36) * mm, 500 * mm, (H - 60) * mm), loc=(0, (-D / 2 - 250 + 470) * mm, H / 2 * mm))
    boolean(cab, opening)
    # top vent slots
    slots = []
    for i in range(9):
        sl = slab('slot', rounded_rect(260 * mm, 7 * mm, 3.4 * mm, 6, 0, (-110 + i * 26) * mm), (H - 4) * mm, (H + 5) * mm)
        slots.append(sl)
    sl = join(slots, 'slots')
    boolean(cab, sl)
    assign(cab, paint)
    bevel(cab, 3.0 * mm, 3, 35)
    apply_mods(cab)
    parts = [cab]
    # back wall of the pocket (dark) so the gaps read deep
    bw = box('backwall', ((W - 40) * mm, 4 * mm, (H - 64) * mm), loc=(0, (-D / 2 + 470) * mm, H / 2 * mm))
    assign(bw, back_m)
    parts.append(bw)
    leds = []
    n = 5
    bh = (H - 60 - 8) / n
    for b in range(n):
        z0 = 30 + 4 + b * bh
        bz = z0 + bh / 2
        fy = -D / 2 + 10  # front face plane of the blades
        blade = box('blade', ((W - 44) * mm, 440 * mm, (bh - 5) * mm), loc=(0, (fy + 220) * mm, bz * mm))
        # vent recess
        vr = box('vr', (230 * mm, 12 * mm, (bh - 30) * mm), loc=(-60 * mm, fy * mm, bz * mm))
        boolean(blade, vr)
        assign(blade, blade_m)
        bevel(blade, 1.6 * mm, 2, 35)
        apply_mods(blade)
        parts.append(blade)
        vb = box('vb', (232 * mm, 2 * mm, (bh - 28) * mm), loc=(-60 * mm, (fy + 5.5) * mm, bz * mm))
        assign(vb, back_m)
        parts.append(vb)
        fins = []
        for f in range(26):
            fx = -60 - 112 + f * 8.96
            fin = box('fin', (1.8 * mm, 5 * mm, (bh - 30) * mm), loc=(fx * mm, (fy + 2.5) * mm, bz * mm))
            fins.append(fin)
        fj = join(fins, 'fins')
        assign(fj, fin_m)
        bevel(fj, 0.4 * mm, 1, 40, weighted=False)
        apply_mods(fj)
        parts.append(fj)
        # drive caddies on the right
        for d in range(3):
            cx = 100 + d * 46
            cad = box('caddy', (40 * mm, 4 * mm, (bh - 22) * mm), loc=(cx * mm, (fy - 1.5) * mm, bz * mm))
            assign(cad, fin_m)
            bevel(cad, 1.0 * mm, 2, 35)
            apply_mods(cad)
            parts.append(cad)
            l = box(f'led', (10 * mm, 2 * mm, 2.4 * mm), loc=(cx * mm, (fy - 3.8) * mm, (bz + (bh - 22) / 2 - 7) * mm))
            bevel(l, 0.6 * mm, 2, 40, weighted=False)
            apply_mods(l)
            leds.append(l)
        # power LED + handles
        pl = cylinder('pled', 2.4 * mm, 2.4 * mm, 20, axis='Y', loc=(-190 * mm, (fy - 1.2) * mm, (bz + 8) * mm))
        leds.append(pl)
        for hx in (-W / 2 + 34, W / 2 - 34):
            hp = [(hx, fy, bz - 22), (hx, fy - 14, bz - 18), (hx, fy - 16, bz), (hx, fy - 14, bz + 18), (hx, fy, bz + 22)]
            hp = catmull([(a * mm, c * mm, e * mm) for a, c, e in hp], per_seg=6)
            hd = sweep('handle', hp, circle(3.2 * mm, 16), up=(1, 0, 0))
            assign(hd, chrome)
            smooth(hd)
            parts.append(hd)
    # feet
    for fx in (-1, 1):
        for fy2 in (-1, 1):
            ft = cylinder('foot', 18 * mm, 14 * mm, 32, loc=(fx * (W / 2 - 40) * mm, fy2 * (D / 2 - 40) * mm, -7 * mm))
            assign(ft, fin_m)
            bevel(ft, 2 * mm, 2, 40)
            apply_mods(ft)
            parts.append(ft)
    for o in parts:
        strip_uv(o)
    join(parts, 'rack_body')
    lj = join(leds, 'rack_leds')
    assign(lj, led)
    strip_uv(lj)
    set_parent(lj, cab)
    return [cab]


# =========================================================================== PHONE / STYLUS
@model('phone', preview=dict(elev=12, azim=-28, lens=85))
def phone():
    mm = 0.001
    W, L, T = 71.5, 147.0, 8.25
    frame = mat('PHONE_FRAME', (0.62, 0.60, 0.58), 1.0, 0.24)          # natural titanium
    glass_front = mat('PHONE_GLASS', (0.004, 0.004, 0.005), 0.0, 0.03, coat=1.0, coat_rough=0.0)
    back_m = mat('PHONE_BACK', (0.20, 0.22, 0.27), 0.0, 0.32, coat=0.5, coat_rough=0.2)  # frosted back glass
    lens_ring = mat('CAMERA_RING', (0.5, 0.49, 0.48), 1.0, 0.16)
    lens_glass = mat('CAMERA_GLASS', (0.01, 0.012, 0.02), 0.0, 0.02, coat=1.0, specular=1.0)
    flash_m = mat('FLASH', (0.9, 0.85, 0.7), 0.0, 0.3)
    outline = rounded_rect(W * mm, L * mm, 11 * mm, 16)
    body = slab('phone_body', outline, 0, T * mm)
    assign(body, frame, glass_front, back_m)
    for p in body.data.polygons:
        if p.normal.z > 0.9:
            p.material_index = 1
        elif p.normal.z < -0.9:
            p.material_index = 2
    bevel(body, 1.5 * mm, 4, 30, profile=0.55)
    apply_mods(body)
    parts = [body]
    # side buttons
    for (sx, cy, ln) in ((-1, 34, 9), (-1, 19, 14), (-1, 2, 14), (1, 22, 20)):
        b = slab('btn', rounded_rect(1.0 * mm, ln * mm, 0.45 * mm, 4), (T / 2 - 1.2) * mm, (T / 2 + 1.2) * mm)
        b.location = (sx * (W / 2 + 0.25) * mm, cy * mm, 0)
        apply_rot_loc(b)
        assign(b, frame)
        bevel(b, 0.35 * mm, 2, 40, weighted=False)
        apply_mods(b)
        parts.append(b)
    # camera plateau
    cx, cy = -W / 2 + 21.5, L / 2 - 21.5
    plat = slab('plateau', rounded_rect(36 * mm, 36 * mm, 9 * mm, 10, cx * mm, cy * mm), -1.3 * mm, 0.2 * mm)
    assign(plat, back_m)
    bevel(plat, 0.6 * mm, 3, 30)
    apply_mods(plat)
    parts.append(plat)
    for (lx, ly) in ((-7.6, 7.6), (-7.6, -7.6), (7.6, 0)):
        ring = lathe('lens', [(a * mm, b * mm) for a, b in fillet([(0, -1.3), (7.0, -1.3), (7.0, -3.4), (6.2, -3.9), (5.0, -3.9), (5.0, -3.0), (0, -3.0)], [0, 0, .5, .4, .2, .2, 0], 3)], segs=64)
        ring.location = ((cx + lx) * mm, (cy + ly) * mm, 0)
        apply_rot_loc(ring)
        assign(ring, lens_ring)
        smooth_by_angle(ring, 40)
        g = lathe('lglass', [(a * mm, b * mm) for a, b in [(0, -3.25), (4.9, -3.05), (4.9, -2.9), (0, -2.9)]], segs=48)
        g.location = ((cx + lx) * mm, (cy + ly) * mm, 0)
        apply_rot_loc(g)
        assign(g, lens_glass)
        smooth_by_angle(g, 30)
        parts += [ring, g]
    fl = cylinder('flash', 2.6 * mm, 0.4 * mm, 32, loc=((cx + 7.6) * mm, (cy + 10.5) * mm, -1.4 * mm))
    assign(fl, flash_m)
    parts.append(fl)
    for o in parts:
        strip_uv(o)
    join(parts, 'phone_body')
    scr = grid_plane('phone_screen', (W - 3.4) * mm, (L - 3.4) * mm, 9.6 * mm, 16)
    scr.location = (0, 0, (T + 0.03) * mm)
    assign(scr, _screen_mat('screen_ui_phone.jpg', 1.0))
    set_parent(scr, body)
    # stand upright, screen facing -Y (glTF +Z)
    body.rotation_euler = (math.radians(90), 0, 0)
    bake_rotation(body)
    return [body]


@model('stylus', preview=dict(elev=18, azim=-30, lens=85))
def stylus():
    mm = 0.001
    body_m = mat('STYLUS_BODY', (0.03, 0.03, 0.033), 1.0, 0.32)
    gold = mat('STYLUS_GOLD', (0.88, 0.72, 0.48), 1.0, 0.16)
    ferrule_m = mat('FERRULE', (0.86, 0.86, 0.87), 1.0, 0.12)
    bristle = mat('BRISTLE', (0.80, 0.68, 0.50), 0.0, 0.42, sheen=0.5)
    ink = mat('INK', (0.25, 0.38, 1.0), 0.0, 0.1, coat=1.0)
    # body along +Z: z=0 at ferrule base, up to 150 mm, tapering to the back
    prof = [(0, 150.0)] + catmull([(1.2, 149.6), (3.4, 146.5), (4.3, 138), (4.6, 110), (4.8, 70), (4.7, 40), (4.2, 22), (4.0, 12)], per_seg=6)[1:]
    prof += [(4.0, 0.5), (3.6, 0.0), (0, 0.0)]
    body = lathe('stylus_body', [(a * mm, b * mm) for a, b in prof], segs=64)
    assign(body, body_m)
    smooth_by_angle(body, 35)
    parts = [body]
    # gold end cap + grip rings
    cap = lathe('cap', [(a * mm, b * mm) for a, b in [(0, 150.3), (1.3, 150.0), (3.5, 146.8), (3.75, 143.5), (3.9, 143.5)] + [(3.9, 142.0), (0, 142.0)]], segs=64)
    assign(cap, gold)
    smooth_by_angle(cap, 35)
    parts.append(cap)
    for zr in (26, 29, 32, 35, 38):
        r = 4.55
        ring = lathe('ring', [(a * mm, b * mm) for a, b in fillet([(r - 0.3, zr - 0.6), (r + 0.18, zr - 0.6), (r + 0.18, zr + 0.6), (r - 0.3, zr + 0.6)], [0, .25, .25, 0], 3)], segs=64, closed=True)
        assign(ring, gold)
        smooth_by_angle(ring, 40)
        parts.append(ring)
    # ferrule (crimped metal sleeve)
    fp = fillet([(4.05, 1.0), (4.15, -2), (3.9, -9), (4.05, -10), (3.6, -16), (3.0, -18.5), (2.6, -18.5), (2.6, 1.0)], [0, 1, .5, .5, 1.5, .6, 0, 0], 4)
    fer = lathe('ferrule', [(a * mm, b * mm) for a, b in fp], segs=64, closed=True)
    assign(fer, ferrule_m)
    smooth_by_angle(fer, 35)
    parts.append(fer)
    for o in parts:
        strip_uv(o)
    join(parts, 'stylus_body')
    # ---- bristles: sculpted round-pointed core (filbert belly) + loose strands
    tip_len, R0 = 34.0, 3.3
    def brush_r(t):
        return R0 * (1 - t) ** 0.62 * (1 + 0.32 * math.sin(math.pi * t) ** 1.3)
    core_p = [(brush_r(t), -17.5 - tip_len * t) for t in np.linspace(0.0, 1, 30)]
    core_p[-1] = (0, -17.5 - tip_len)
    core_p = [(0, -17.5)] + core_p
    core_p = list(reversed(core_p))
    core = lathe('stylus_tip', [(a * mm, b * mm) for a, b in core_p], segs=48)
    assign(core, bristle, ink)
    for p in core.data.polygons:
        if p.center.z < (-17.5 - tip_len * 0.58) * mm:
            p.material_index = 1
    smooth(core)
    rng = np.random.default_rng(9)
    strands = []
    for k in range(90):
        a = rng.uniform(0, TAU)
        t_end = rng.uniform(0.5, 0.95)
        pts = []
        for t in np.linspace(0, t_end, 9):
            rr = brush_r(t) + 0.09
            aa = a + 0.18 * t
            pts.append((math.cos(aa) * rr * mm, math.sin(aa) * rr * mm, (-17.0 - tip_len * t) * mm))
        s_ = sweep('strand', pts, circle(0.12 * mm, 5), scale_fn=lambda t: 1 - 0.85 * t)
        strands.append(s_)
    sj = join(strands, 'strands')
    assign(sj, bristle)
    smooth(sj)
    join([core, sj], 'stylus_tip')
    strip_uv(core)
    set_origin(core, (0, 0, -17.5 * mm))
    set_parent(core, body)
    # pose: diagonal hero tilt baked on the root only
    body.rotation_euler = (0, math.radians(-38), math.radians(20))
    bake_rotation(body)
    return [body]


# =========================================================================== AI / CHAT
def sphere_patch(name, R, lon0, lon1, lat0, lat1, nu=48, nv=32):
    """Patch of a sphere around -Y (front). lon: angle around Z from -Y (deg),
    lat: elevation (deg). UV 0..1 (u -> viewer's right, v -> up)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    V = []
    for j in range(nv + 1):
        row = []
        lat = math.radians(lat0 + (lat1 - lat0) * j / nv)
        for i in range(nu + 1):
            lon = math.radians(lon0 + (lon1 - lon0) * i / nu)
            x = R * math.cos(lat) * math.sin(lon)
            y = -R * math.cos(lat) * math.cos(lon)
            z = R * math.sin(lat)
            row.append(bm.verts.new((x, y, z)))
        V.append(row)
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (a / nu, b / nv)
            f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_obj(name, bm)
    # make sure normals point outwards (away from centre)
    me = ob.data
    p = me.polygons[len(me.polygons) // 2]
    if p.normal.dot(p.center) < 0:
        for poly in me.polygons:
            poly.flip()
    return ob


@model('assistant_orb', preview=dict(elev=10, azim=-22, lens=85))
def assistant_orb():
    pearl = mat('ORB_SHELL', (0.90, 0.90, 0.92), 0.0, 0.22, coat=1.0, coat_rough=0.02)
    visor = mat('ORB_VISOR', (0.004, 0.004, 0.006), 0.0, 0.05, coat=1.0, coat_rough=0.0)
    ring_m = mat('ORB_RING', (0.80, 0.81, 0.83), 1.0, 0.2)
    base_m = mat('ORB_BASE', (0.03, 0.03, 0.034), 0.0, 0.38, coat=0.3)
    glow = _glow(5.0)
    R = 0.5
    head = uvsphere('orb_head', R, 96, 64)
    assign(head, pearl, visor)
    # dark visor band on the front
    for p in head.data.polygons:
        c = p.center
        lon = math.degrees(math.atan2(c.x, -c.y))
        lat = math.degrees(math.asin(max(-1, min(1, c.z / R))))
        if abs(lon) < 58 and -24 < lat < 30:
            p.material_index = 1
    smooth(head)
    strip_uv(head)
    face = sphere_patch('orb_face', R * 1.004, -54, 54, -21, 27, 48, 28)
    assign(face, _screen_mat('screen_face.jpg', 1.6))
    # ring stand: torus cradle + glow inner ring + weighted base
    ring = sweep('orb_ring', [(0.40 * math.cos(a), 0.40 * math.sin(a), -0.40) for a in np.linspace(0, TAU, 129)[:-1]],
                 circle(0.035, 24), closed_path=True)
    assign(ring, ring_m)
    smooth(ring)
    gl = sweep('glowring', [(0.355 * math.cos(a), 0.355 * math.sin(a), -0.425) for a in np.linspace(0, TAU, 129)[:-1]],
               circle(0.008, 12), closed_path=True)
    assign(gl, glow)
    smooth(gl)
    neck = lathe('neck', fillet([(0, -0.62), (0.07, -0.62), (0.05, -0.5), (0.05, -0.44), (0.0, -0.44)], [0, .02, .02, .01, 0], 4), segs=48)
    assign(neck, ring_m)
    smooth_by_angle(neck, 40)
    base = lathe('base', fillet([(0, -0.72), (0.30, -0.72), (0.32, -0.69), (0.26, -0.62), (0, -0.615)], [0, .02, .03, .04, 0], 6), segs=96)
    assign(base, base_m)
    smooth_by_angle(base, 40)
    # spokes from ring to neck
    spokes = []
    for k in range(3):
        a = TAU * k / 3 + math.pi / 2
        pts = catmull([(0.37 * math.cos(a), 0.37 * math.sin(a), -0.41), (0.22 * math.cos(a), 0.22 * math.sin(a), -0.47), (0.05 * math.cos(a), 0.05 * math.sin(a), -0.5)], per_seg=8)
        sp = sweep('spoke', pts, circle(0.016, 12))
        assign(sp, ring_m)
        smooth(sp)
        spokes.append(sp)
    stand = join([ring, gl, neck, base] + spokes, 'orb_stand')
    strip_uv(stand)
    set_parent(face, head)
    return [head, stand]


@model('chat_bubble', preview=dict(elev=8, azim=-24, lens=85))
def chat_bubble():
    gloss = mat('BUBBLE_GLOSS', (0.16, 0.27, 0.95), 0.0, 0.16, coat=1.0, coat_rough=0.02)
    dot = mat('BUBBLE_DOT', (0.95, 0.96, 0.98), 0.0, 0.2, coat=0.6)
    W, H = 1.5, 1.0
    out = superellipse(W, H, 3.2, 160)
    # tail at bottom-left: insert a pointed lobe
    pts = []
    for (x, y) in out:
        pts.append((x, y))
    # find bottom-left region and replace with tail polygon
    tail = [(-0.42, -0.42), (-0.62, -0.72), (-0.70, -0.40)]
    idx = min(range(len(pts)), key=lambda i: (pts[i][0] + 0.5) ** 2 + (pts[i][1] + 0.48) ** 2)
    idx2 = min(range(len(pts)), key=lambda i: (pts[i][0] + 0.66) ** 2 + (pts[i][1] + 0.38) ** 2)
    a, b = sorted((idx, idx2))
    poly = pts[:a + 1] + [(-0.665, -0.50), (-0.70, -0.80), (-0.54, -0.585)] + pts[b:]
    rad = [0] * a + [0.05] + [0.08, 0.035, 0.08] + [0.05] + [0] * (len(pts) - b - 1)
    poly = fillet(poly, rad, seg=8, closed=True)
    ob = slab('chat_bubble', poly, -0.16, 0.16)
    ob.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # face -Y
    assign(ob, gloss)
    bevel(ob, 0.1, 8, 30, profile=0.5, weighted=False)
    apply_mods(ob)
    smooth(ob)
    dots = []
    for k in (-1, 0, 1):
        d = uvsphere('dot', 0.1, 32, 16, loc=(k * 0.34, -0.2, 0.02))
        d.scale = (1, 0.55, 1)
        apply_scale(d)
        assign(d, dot)
        smooth(d)
        dots.append(d)
    join([ob] + dots, 'chat_bubble')
    strip_uv(ob)
    return [ob]


@model('penguin_bot', preview=dict(elev=8, azim=-24, lens=85))
def penguin_bot():
    mm = 0.001
    satin = mat('PENGUIN_SATIN', (1, 1, 1), 0.0, 0.42, coat=0.25, coat_rough=0.35, base_tex='penguin_body.png')
    orange = mat('PENGUIN_ORANGE', (0.95, 0.42, 0.06), 0.0, 0.3, coat=0.5, coat_rough=0.2)
    black = mat('PENGUIN_BLACK', (0.02, 0.022, 0.026), 0.0, 0.4, coat=0.25, coat_rough=0.35)
    eye = mat('PENGUIN_EYE', (0.005, 0.005, 0.006), 0.0, 0.05, coat=1.0)
    # body: lathe silhouette (egg body + head), mm
    prof = catmull([(0, 2), (18, 3.5), (30, 12), (35, 28), (34, 46), (28.5, 62), (24, 74), (24.5, 86), (22, 99), (13, 108.5), (0, 111)], per_seg=8)
    body = lathe('penguin', [(a * mm, b * mm) for a, b in prof], segs=96)
    # slightly flatten front-back and lean
    def deform(co):
        co[:, 1] *= 0.9
        co[:, 1] -= (co[:, 2] / 0.111) ** 2 * 0.004
        return co
    displace_verts(body, deform)
    cyl_uv(body, 0.002, 0.111)
    assign(body, satin)
    smooth(body)
    parts = [body]
    # beak (front, -Y)
    bp = catmull([(0, 0), (5.2, 1), (4.6, 7), (2.4, 13), (0, 16)], per_seg=6)
    beak = lathe('beak', [(a * mm, b * mm) for a, b in bp], segs=32)
    beak.scale = (1.15, 0.8, 1)
    apply_scale(beak)
    beak.rotation_euler = (math.radians(98), 0, 0)
    beak.location = (0, -19.5 * mm, 88 * mm)
    apply_rot_loc(beak)
    assign(beak, orange)
    smooth(beak)
    parts.append(beak)
    # eyes: glossy beads
    for sx in (-1, 1):
        e = uvsphere('eye', 3.4 * mm, 24, 16, loc=(sx * 9.2 * mm, -19.2 * mm, 95 * mm))
        assign(e, eye)
        smooth(e)
        parts.append(e)
    # flippers
    for sx in (-1, 1):
        f = uvsphere('flipper', 1.0, 32, 20)
        f.scale = (4.5 * mm, 12 * mm, 26 * mm)
        apply_scale(f)
        f.data.transform(Matrix.Translation((0, 0, -22 * mm)))
        f.rotation_euler = (math.radians(4), sx * math.radians(-7), 0)
        f.location = (sx * 29.5 * mm, 2 * mm, 62 * mm)
        apply_rot_loc(f)
        assign(f, black)
        smooth(f)
        parts.append(f)
    # feet: webbed three-lobe shapes
    for sx in (-1, 1):
        o = fillet([(-7, 0), (-9, -12), (-4, -10), (0, -15), (4, -10), (9, -12), (7, 0)], [2, 2.5, 1.5, 2.5, 1.5, 2.5, 2], seg=5, closed=True)
        ft = slab('foot', [(x * mm, y * mm) for x, y in o], 0, 4.2 * mm)
        assign(ft, orange)
        bevel(ft, 1.6 * mm, 3, 30, weighted=False)
        apply_mods(ft)
        ft.location = (sx * 12 * mm, -14 * mm, 0)
        ft.rotation_euler = (0, 0, sx * math.radians(-12))
        apply_rot_loc(ft)
        parts.append(ft)
    for o in parts[1:]:
        strip_uv(o)
    join(parts, 'penguin')
    return [body]


# =========================================================================== FRONTEND / ERP
def _glass_panel(name, w, h, t, r, screen_mat, glass_m, chrome=None):
    """Glass slab in the XZ plane facing -Y + inset SCREEN plane (child)."""
    g = slab(name, rounded_rect(w, h, r, 10), -t / 2, t / 2)
    g.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    assign(g, glass_m)
    bevel(g, t * 0.35, 4, 30, profile=0.5)
    apply_mods(g)
    strip_uv(g)
    return g


@model('browser_frame', preview=dict(elev=8, azim=-26, lens=85))
def browser_frame():
    glass = mat('FRAME_GLASS', (0.94, 0.96, 1.0), 0.0, 0.05, transmission=1.0, ior=1.45)
    bar_m = mat('FRAME_BAR', (0.07, 0.075, 0.09), 0.0, 0.35, coat=0.6)
    pill = mat('FRAME_PILL', (0.16, 0.17, 0.2), 0.0, 0.4)
    W, H, T = 1.6, 1.04, 0.05
    g = _glass_panel('frame_glass', W, H, T, 0.07, None, glass)
    # chrome bar strip (behind the front face, inside the glass top area)
    bar_h = 0.11
    bar = slab('bar', rounded_rect(W - 0.05, bar_h, 0.04, 8), -0.004, 0.004)
    bar.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    bar.location = (0, -T / 2 - 0.003, H / 2 - 0.025 - bar_h / 2)
    apply_rot_loc(bar)
    assign(bar, bar_m)
    bevel(bar, 0.003, 2, 40, weighted=False)
    apply_mods(bar)
    parts = [bar]
    for k, col in enumerate(((1.0, 0.37, 0.34), (1.0, 0.74, 0.18), (0.15, 0.79, 0.25))):
        d = cylinder('dot', 0.017, 0.012, 32, axis='Y', loc=(-W / 2 + 0.08 + k * 0.055, -T / 2 - 0.009, H / 2 - 0.025 - bar_h / 2))
        assign(d, mat(f'DOT_{k}', col, 0.0, 0.25, coat=0.8))
        bevel(d, 0.004, 2, 40, weighted=False)
        apply_mods(d)
        parts.append(d)
    p = slab('addr', rounded_rect(0.62, 0.045, 0.0225, 8), -0.004, 0.004)
    p.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    p.location = (0.02, -T / 2 - 0.009, H / 2 - 0.025 - bar_h / 2)
    apply_rot_loc(p)
    assign(p, pill)
    parts.append(p)
    for o in parts:
        strip_uv(o)
    bj = join(parts, 'frame_chrome')
    # screen (UV 0..1), sits on the front face under the bar
    sw, sh = W - 0.05, H - 0.05 - bar_h - 0.012
    scr = grid_plane('frame_screen', sw, sh, 0.045, 10)
    scr.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    scr.location = (0, -T / 2 - 0.0015, -H / 2 + 0.025 + sh / 2)
    assign(scr, _screen_mat('screen_ui.jpg', 1.0))
    set_parent(bj, g)
    set_parent(scr, g)
    return [g]


@model('erp_dashboard', preview=dict(elev=10, azim=-30, lens=70))
def erp_dashboard():
    glass = mat('PANEL_GLASS', (0.92, 0.95, 1.0), 0.0, 0.08, transmission=1.0, ior=1.45)
    roots = []
    specs = [(1.5, 0.95, (0.0, 0.35, 0.10), 'erp_0.jpg'), (0.95, 0.62, (0.52, -0.05, -0.18), 'erp_1.jpg'),
             (0.62, 0.42, (-0.62, -0.35, -0.26), 'erp_2.jpg')]
    for i, (w, h, loc, tex) in enumerate(specs):
        g = _glass_panel(f'panel_{i}', w, h, 0.028, 0.045, None, glass)
        scr = grid_plane(f'panel_{i}_screen', w - 0.035, h - 0.035, 0.03, 10)
        scr.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
        scr.location = (0, -0.0155, 0)
        sm = mat(f'SCREEN_{i}', (0.02, 0.02, 0.03), 0.0, 0.25, emission=(1, 1, 1), emission_strength=1.0, emission_tex=tex)
        assign(scr, sm)
        p = join([scr, g], f'panel_{i}')
        set_origin(p, (0, 0, 0))
        p.location = loc
        p.rotation_euler = (0, 0, math.radians(-8 + 6 * i))
        update()
        roots.append(p)
    return roots
