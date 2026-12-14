"""Industry hero models (coffee, skincare, restaurant, academia, gym, music)."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from oz3d import *  # noqa
import oz3d

MODELS = {}


def model(name, group='industries', **kw):
    def deco(fn):
        MODELS[name] = dict(build=fn, group=group, **kw)
        return fn
    return deco


# =========================================================================== COFFEE
def _bean_half(name, side, nt=96, nphi=80, seed=3):
    """One half of a roasted coffee bean. Unit-sphere parametrisation split on
    the plane X=0 so both halves share the exact seam (= the crease)."""
    L, W, Ht, Hb = 0.0052, 0.0037, 0.0024, 0.0013   # half sizes in metres
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    rows = []
    # side: +1 right half (x>=0), -1 left half
    for i in range(nt + 1):
        t = math.pi * i / nt
        row = []
        for j in range(nphi + 1):
            s = j / nphi
            # dense sampling near the crease (s=0 -> bottom seam)
            s2 = s ** 1.7
            if side > 0:
                phi = -math.pi / 2 + math.pi * s2
            else:
                phi = 3 * math.pi / 2 - math.pi * s2
            X, Y, Z = math.sin(t) * math.cos(phi), math.cos(t), math.sin(t) * math.sin(phi)
            if i in (0, nt):
                X, Z = 0.0, 0.0
            row.append((X, Y, Z, s2))
        rows.append(row)
    P = np.array([[r[:3] for r in row] for row in rows])  # (nt+1, nphi+1, 3)
    X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
    yn = Y
    taper = np.clip(1 - np.abs(yn) ** 3, 0, 1) ** 0.6
    bottom = np.clip(-Z * 2.2, 0, 1)
    w = W * (1 - 0.07 * yn)
    x = X * w
    y = Y * L * (1 + 0.02 * X)
    ztop = Z * Ht * (1 - 0.06 * yn) * (1 - 0.18 * np.abs(X) ** 3)
    zb = -Hb * (1 - (1 - np.abs(Z)) ** 1.9)
    z = np.where(Z >= 0, ztop, zb)
    # crease: deep narrow S-groove on the flat side
    sc = 0.00032 * np.sin(math.pi * yn * 0.95)
    x = x + sc * bottom
    groove = 0.00135 * np.exp(-(X / 0.065) ** 2) * taper * bottom
    lips = -0.00010 * np.exp(-((np.abs(X) - 0.15) / 0.08) ** 2) * taper * bottom
    z = z + groove + lips
    # organic irregularity
    pts = np.stack([X, Y, Z], -1).reshape(-1, 3)
    nz = noise3(pts, scale=2.3, seed=seed, octaves=3).reshape(X.shape)
    k = 1 + 0.025 * nz
    x, y, z = x * k, y * (1 + 0.01 * nz), z * k
    V = [[None] * (nphi + 1) for _ in range(nt + 1)]
    pole0 = bm.verts.new((x[0, 0], y[0, 0], z[0, 0]))
    pole1 = bm.verts.new((x[nt, 0], y[nt, 0], z[nt, 0]))
    for i in range(nt + 1):
        for j in range(nphi + 1):
            if i == 0:
                V[i][j] = pole0
            elif i == nt:
                V[i][j] = pole1
            else:
                V[i][j] = bm.verts.new((x[i, j], y[i, j], z[i, j]))
    for i in range(nt):
        for j in range(nphi):
            q = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]]
            uvs = [(rows[i][j][3], i / nt), (rows[i][j + 1][3], i / nt),
                   (rows[i + 1][j + 1][3], (i + 1) / nt), (rows[i + 1][j][3], (i + 1) / nt)]
            uniq, uu = [], []
            for v, uv in zip(q, uvs):
                if v not in uniq:
                    uniq.append(v); uu.append(uv)
            if len(uniq) < 3:
                continue
            f = bm.faces.new(uniq)
            for lp, uv in zip(f.loops, uu):
                lp[uvl].uv = uv
            f.material_index = 0
            f.smooth = True
    # cap the cut (seam loop = column 0 bottom seam + column nphi top seam)
    bm.verts.ensure_lookup_table()
    boundary = [e for e in bm.edges if e.is_boundary]
    res = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=boundary,
                                  normal=(-side, 0, 0))
    cap_faces = [f for f in res['geom'] if isinstance(f, bmesh.types.BMFace)]
    for f in cap_faces:
        f.material_index = 1
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = (0.5 + lp.vert.co.y / (2 * L) * 0.9, 0.5 + lp.vert.co.z / (2 * L))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        if any(f.material_index == 1 for f in e.link_faces) and any(f.material_index == 0 for f in e.link_faces):
            e.smooth = False
    ob = mesh_obj(name, bm)
    return ob


@model('coffee_bean', preview=dict(elev=32, azim=-28))
def coffee_bean():
    roast = mat('BEAN_ROAST', (0.2, 0.11, 0.06), 0.0, 0.42, coat=0.25, coat_rough=0.25,
                base_tex='bean_albedo.jpg')
    inner = mat('BEAN_INNER', (0.24, 0.13, 0.07), 0.0, 0.72)
    halves = []
    for nm, side in (('bean_right', 1), ('bean_left', -1)):
        ob = _bean_half(nm, side)
        assign(ob, roast, inner)
        halves.append(ob)
    # stand the bean up: long axis -> Z, flat creased side -> -Y (faces the
    # viewer, glTF +Z). Pivot of both halves = centre of the crease (origin),
    # so they separate along +-X (left/right) or hinge open around Z.
    for ob in halves:
        ob.data.transform(Matrix.Rotation(math.radians(-90), 4, 'X'))
    update()
    return halves


# --------------------------------------------------------------------------- cup
def _cup_profile():
    mm = 0.001
    outer = catmull([(26, 3.2), (31, 9), (37.5, 22), (42.5, 38), (45.2, 54), (46.0, 66.5)], per_seg=7)
    rim = []
    cxr, czr, rr = 44.75, 66.5, 1.25
    for k in range(1, 12):
        a = math.pi * k / 12
        rim.append((cxr + rr * math.cos(a), czr + rr * math.sin(a)))
    inner = catmull([(43.5, 66.5), (42.9, 55), (40.3, 39), (35.0, 24), (27, 13.6), (15, 8.6), (0.0, 7.6)], per_seg=7)
    foot = fillet([(0.0, 1.6), (20.5, 1.6), (21.8, 0.0), (25.0, 0.0), (26, 3.2)], [0, 0.6, 0.7, 1.0, 0], seg=5)
    prof = foot[:-1] + outer + rim + inner
    return [(r * mm, z * mm) for r, z in prof]


def _handle(mm=0.001):
    path = catmull([(44.2, 0, 57.5), (52, 0, 61), (61.5, 0, 55), (62.5, 0, 43),
                    (55.5, 0, 32.5), (45.5, 0, 26), (37.2, 0, 24.5)], per_seg=14)
    path = [(x * mm, y * mm, z * mm) for x, y, z in path]
    sec = [(math.cos(a) * 2.6 * mm, math.sin(a) * 3.6 * mm) for a in np.linspace(0, TAU, 28, endpoint=False)]

    def sc(t):
        return (1.0 - 0.28 * math.sin(math.pi * min(1, t * 1.1)) ** 2, 1.05 - 0.25 * math.sin(math.pi * t))
    h = sweep('handle', path, sec, up=(0, 1, 0), scale_fn=sc)
    return h


@model('coffee_cup', preview=dict(elev=30, azim=-22))
def coffee_cup():
    mm = 0.001
    ceramic = mat('CERAMIC_WHITE', (0.88, 0.87, 0.84), 0.0, 0.18, coat=1.0, coat_rough=0.03)
    coffee = mat('COFFEE', (0.035, 0.015, 0.006), 0.0, 0.08, coat=0.6, coat_rough=0.02)
    crema = mat('CREMA', (0.55, 0.33, 0.15), 0.0, 0.5, specular=0.12, base_tex='crema.jpg')
    saucer_z = 4.6 * mm
    cup = lathe("cup", _cup_profile(), segs=96)
    h = _handle()
    join([cup, h], 'cup')
    cup.data.transform(Matrix.Rotation(math.radians(-38), 4, 'Z'))  # handle towards front-right
    smooth_by_angle(cup, 50)
    assign(cup, ceramic)
    cup.location = (0, 0, saucer_z)
    # saucer
    sp = fillet([(0, 1.5), (34, 1.5), (35.5, 0), (40, 0), (45, 2.5), (62, 7.5), (74, 12.5), (76, 13.6),
                 (75.4, 14.6), (73.5, 14.0), (61, 9.8), (44, 5.6), (34, 4.6), (0.0, 4.6)],
                [0, .6, .6, 1.2, 10, 20, 4, 1.0, 1.0, 3, 20, 6, 3, 0], seg=6)
    saucer = lathe("saucer", [(r * mm, z * mm) for r, z in sp], segs=96)
    smooth_by_angle(saucer, 50)
    assign(saucer, ceramic)
    # coffee: volume following the inner wall, origin at the inner bottom
    fill = 58.0
    inner = catmull([(42.9, 55), (40.3, 39), (35.0, 24), (27, 13.6), (15, 8.6), (0.0, 7.6)], per_seg=7)
    inner = [(r, z) for r, z in inner]
    # inner wall radius at fill height (extrapolate from 55 -> 66.5)
    r_fill = 42.9 + (43.5 - 42.9) * (fill - 55) / 11.5
    prof = [(0.0, fill), (r_fill - 0.35, fill)] + [(r - 0.35, z + 0.15) for r, z in inner if z < fill]
    prof = [(r * mm, z * mm) for r, z in prof]
    liq = lathe('coffee_liquid', prof, segs=96)
    # material split: top disc = crema, rest = coffee
    assign(liq, coffee, crema)
    me = liq.data
    me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        if p.normal.z > 0.99 and p.center.z > (fill - 0.5) * mm:
            p.material_index = 1
    planar_uv(liq, 'Z')
    smooth_by_angle(liq, 40)
    liq.location = (0, 0, saucer_z)
    set_origin(liq, (0, 0, saucer_z + 7.6 * mm))
    set_parent(liq, cup)
    strip_uv(cup)
    strip_uv(saucer)
    return [cup, saucer]


# =========================================================================== SKINCARE
def _glass(name='GLASS_CLEAR', color=(0.97, 0.98, 0.98), rough=0.04):
    return mat(name, color, 0.0, rough, transmission=1.0, ior=1.5, specular=0.5)


def ribbed(r_in, r_out, ribs, per=6):
    pts = []
    n = ribs * per
    for i in range(n):
        a = TAU * i / n
        t = (i % per) / per
        r = r_in + (r_out - r_in) * (0.5 + 0.5 * math.cos(TAU * t))
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


@model('serum_bottle', preview=dict(elev=10, azim=-20, lens=85))
def serum_bottle():
    mm = 0.001
    glass = _glass()
    serum = mat('SERUM', (1.0, 0.66, 0.30), 0.0, 0.0, transmission=1.0, ior=1.36)
    gold = mat('CAP_SATIN_GOLD', (0.86, 0.72, 0.52), 1.0, 0.30)
    bulb_m = mat('CAP_SATIN', (0.012, 0.012, 0.012), 0.0, 0.38)
    label_m = mat('LABEL', (1, 1, 1), 0.0, 0.55, base_tex='serum_label.jpg')
    R = 17.0
    outer = [(0, 0)] + fillet([(0, 0), (R, 0), (R, 60)], [0, 2.2, 0], seg=6)[1:-1]
    outer += catmull([(R, 60), (16.2, 66), (12.8, 71.2), (9.6, 74.5), (9.5, 76)], per_seg=6)
    outer += [(9.5, 84), (9.0, 85.2), (8.2, 85.6), (7.6, 85.0), (7.4, 84)]
    inner = [(7.4, 76)] + catmull([(7.6, 75), (10.6, 72.4), (14.2, 67.5), (15.2, 61)], per_seg=6)[1:]
    inner += fillet([(15.2, 61), (15.2, 5.2), (0, 5.2)], [0, 2.0, 0], seg=5)[1:]
    prof = outer + inner
    b = lathe('bottle_glass', [(a * mm, c * mm) for a, c in prof], segs=96)
    assign(b, glass)
    smooth_by_angle(b, 60)
    strip_uv(b)
    # liquid
    fill = 60.0
    lp = [(0, fill)] + fillet([(14.9, fill), (14.9, 5.5), (0, 5.5)], [0, 1.8, 0], seg=5)
    liq = lathe('bottle_liquid', [(a * mm, c * mm) for a, c in lp], segs=96)
    assign(liq, serum)
    smooth_by_angle(liq, 60)
    strip_uv(liq)
    # label band (closed thin ring, cylindrical UVs)
    lab = lathe('bottle_label', [(a * mm, c * mm) for a, c in [(17.04, 16), (17.24, 16), (17.24, 50), (17.04, 50)]],
                segs=128, closed=True)
    cyl_uv(lab, 16 * mm, 50 * mm)
    assign(lab, label_m)
    smooth_by_angle(lab, 60)
    # cap: ribbed collar + rounded bulb
    col = slab('collar', ribbed(11.6 * mm, 12.0 * mm, 44, 6), 77 * mm, 95 * mm)
    assign(col, gold)
    bevel(col, 0.5 * mm, 2, 60, weighted=False)
    apply_mods(col)
    ring = lathe('collar_top', [(a * mm, c * mm) for a, c in fillet([(0, 94.6), (11.9, 94.6), (11.9, 97), (8.5, 98.2), (0, 98.2)], [0, 0, 1.2, 0.8, 0], 4)], segs=96)
    assign(ring, gold)
    bp = [(0, 97)] + catmull([(8.2, 97), (8.6, 104), (7.6, 112), (8.4, 121), (6.8, 129), (3.5, 132), (0, 132.6)], per_seg=7)
    bulb = lathe('bulb', [(a * mm, c * mm) for a, c in bp], segs=64)
    assign(bulb, bulb_m)
    smooth_by_angle(bulb, 60)
    join([col, ring, bulb], 'bottle_cap')
    strip_uv(col)
    # glass pipette (hollow tube with tapered tip)
    pp = [(1.0, 13.5), (3.4, 23), (3.4, 96), (2.3, 96), (2.3, 24), (0.55, 14.6)]
    pip = lathe('bottle_pipette', [(a * mm, c * mm) for a, c in pp], segs=48, closed=True)
    assign(pip, _glass('GLASS_PIPETTE'))
    smooth_by_angle(pip, 50)
    strip_uv(pip)
    set_origin(b, (0, 0, 0))
    set_origin(col, (0, 0, 77 * mm))
    set_origin(pip, (0, 0, 77 * mm))
    for o in (liq, lab, col):
        set_parent(o, b)
    set_parent(pip, col)
    return [b]


@model('cream_jar', preview=dict(elev=22, azim=-20, lens=85))
def cream_jar():
    mm = 0.001
    jglass = mat('JAR_GLASS', (0.96, 0.86, 0.84), 0.0, 0.32, transmission=1.0, ior=1.5)
    cream = mat('CREAM', (0.95, 0.93, 0.90), 0.0, 0.38, sheen=0.4)
    gold = mat('LID_GOLD', (0.95, 0.76, 0.52), 1.0, 0.24)
    R = 34.0
    prof = fillet([(0, 0), (R - 2, 0), (R, 3), (R, 36), (31.5, 38.5), (31.5, 44), (30.5, 45), (27.5, 45), (27, 44),
                   (27, 11), (25, 9), (0, 9)], [0, 3, 2, 5, 1, .5, .5, .5, .5, 3, 2, 0], seg=6)
    body = lathe('jar_body', [(a * mm, c * mm) for a, c in prof], segs=128)
    assign(body, jglass)
    smooth_by_angle(body, 50)
    cp = [(0, 38.2)] + catmull([(10, 38.6), (20, 38.0), (26.7, 37.0)], per_seg=6) + fillet([(26.7, 37), (26.7, 9.3), (0, 9.3)], [0, 2.5, 0], seg=4)[1:]
    cr = lathe('cream', [(a * mm, c * mm) for a, c in cp], segs=96)
    assign(cr, cream)
    smooth_by_angle(cr, 60)
    join([body, cr], 'jar_body')
    strip_uv(body)
    # lid: knurled side + polished domed top + inset disc
    side = slab('lid_side', ribbed(35.2 * mm, 35.8 * mm, 90, 4), 40 * mm, 58 * mm)
    assign(side, gold)
    bevel(side, 0.5 * mm, 2, 60, weighted=False)
    apply_mods(side)
    tp = fillet([(0, 57.5), (35.8, 57.5), (35.8, 59), (34.2, 60.4), (29, 60.6), (28.4, 60.0), (0, 60.3)], [0, 0, 1.0, 0.8, 0.4, 0.4, 0], seg=4)
    top = lathe('lid_top', [(a * mm, c * mm) for a, c in tp], segs=128)
    gold_pol = mat('LID_GOLD_POLISHED', (0.96, 0.8, 0.58), 1.0, 0.16)
    assign(top, gold_pol)
    smooth_by_angle(top, 40)
    inner = lathe('lid_inner', [(a * mm, c * mm) for a, c in [(32.3, 40), (32.3, 57.6), (0, 57.6)]], segs=96)
    assign(inner, gold)
    lid = join([side, top, inner], 'jar_lid')
    strip_uv(lid)
    set_origin(lid, (0, 0, 40 * mm))
    return [body, lid]


# =========================================================================== RESTAURANT
@model('frying_pan', preview=dict(elev=34, azim=-24, lens=70))
def frying_pan():
    mm = 0.001
    iron = mat('PAN_IRON', (1, 1, 1), 1.0, 0.5, base_tex='pan_seasoning.jpg')
    steel = mat('PAN_STEEL', (0.62, 0.62, 0.63), 1.0, 0.30)
    pr = fillet([(0, 0), (104, 0), (137, 46), (140.5, 50), (139.5, 52), (136.2, 49.5), (103, 4.2), (0, 4.2)],
                [0, 14, 4, 1.2, 1.2, 4, 11, 0], seg=8)
    body = lathe('pan_body', [(a * mm, c * mm) for a, c in pr], segs=144)
    # base rings on the underside
    rings = []
    for rr in (60, 75):
        g = lathe('ring', [(a * mm, c * mm) for a, c in [(rr - 1.2, -0.01), (rr + 1.2, -0.01), (rr + 1.2, 0.6), (rr - 1.2, 0.6)]], segs=144, closed=True)
        rings.append(g)
    assign(body, iron)
    smooth_by_angle(body, 40)
    for g in rings:
        assign(g, iron)
    join([body] + rings, 'pan_body')
    planar_uv(body, 'Z', bounds=(-0.141, 0.141, -0.141, 0.141))
    # handle: forged flat bar, angled up, riveted to the wall
    ang = math.radians(16)
    x0, z0 = 128.0, 30.0
    length = 250.0
    path = []
    for t in np.linspace(0, 1, 40):
        x = x0 + t * length * math.cos(ang)
        z = z0 + t * length * math.sin(ang) + 10 * math.sin(math.pi * t) * 0.6
        path.append((x * mm, 0, z * mm))
    sec = rounded_rect(1.0, 1.0, 0.32, 6)

    def sc(t):
        w = 30 - 12 * min(1, t * 2.2) + 8 * max(0, (t - 0.72) / 0.28) ** 1.4
        h = 9.5 - 2.5 * t
        if t < 0.08:
            h = 9.5 + (0.08 - t) * 40
        return (h * mm, w * mm)
    handle = sweep('pan_handle', path, sec, up=(0, 1, 0), scale_fn=sc)
    # hang hole
    hx = x0 + 0.9 * length * math.cos(ang)
    hz = z0 + 0.9 * length * math.sin(ang) + 6 * math.sin(math.pi * 0.9)
    hole = slab('hang', rounded_rect(26 * mm, 11 * mm, 5.5 * mm, 8), -30 * mm, 30 * mm)
    hole.rotation_euler = (0, -ang, 0)
    hole.location = (hx * mm, 0, hz * mm)
    apply_rot_loc(hole)
    boolean(handle, hole)
    assign(handle, steel)
    bevel(handle, 0.8 * mm, 2, 40)
    apply_mods(handle)
    parts = [handle]
    # wall plate + rivets
    for sy in (-9, 9):
        for side, rr in ((1, 1.0), (-1, 1.0)):
            pass
    for sy in (-10, 10):
        for (rx, rz, rad) in ((129.5, 34, 4.6), (134.6, 33, 4.6)):
            pass
    for sy in (-10, 10):
        rv = uvsphere('rivet', 4.2 * mm, 24, 12)
        rv.scale = (0.45, 1, 1)
        apply_scale(rv)
        # inner wall point (wall slope)
        zz = 32.0
        rin = 103 + (136.2 - 103) * (zz - 4.2) / (49.5 - 4.2) - 0.6
        rv.location = (rin * mm, sy * mm, zz * mm)
        rv.rotation_euler = (0, -math.atan2(33.2, 45.3), 0)
        apply_rot_loc(rv)
        assign(rv, steel)
        smooth(rv)
        parts.append(rv)
    join(parts, 'pan_handle')
    strip_uv(handle)
    set_origin(handle, (x0 * mm, 0, z0 * mm))
    return [body, handle]


def _sear_tex_mat():
    return mat('SEAR_CRUST', (1, 1, 1), 0.0, 0.55, coat=0.35, coat_rough=0.35, base_tex='sear.jpg')


@model('food_pieces', preview=dict(elev=40, azim=-18, lens=70))
def food_pieces():
    mm = 0.001
    sear = mat('SEAR_CRUST', (1, 1, 1), 0.0, 0.7, base_tex='sear.jpg')
    side_m = mat('SEAR_SIDE', (0.085, 0.032, 0.016), 0.0, 0.6)
    green = mat('ASPARAGUS', (0.05, 0.15, 0.02), 0.0, 0.4, coat=0.3, coat_rough=0.25)
    tipm = mat('ASPARAGUS_TIP', (0.10, 0.13, 0.045), 0.0, 0.42, coat=0.25)
    tom = mat('TOMATO', (0.42, 0.018, 0.008), 0.0, 0.14, coat=0.8, coat_rough=0.04)
    calyx = mat('CALYX', (0.09, 0.19, 0.04), 0.0, 0.5)
    objs = []
    # ---- steak medallion (filet): organic outline + crust bumps, crust top/bottom, browned sides
    prof = fillet([(0, 0), (36, 0), (38, 14), (36, 29), (0, 29)], [0, 7, 0, 7, 0], seg=8)
    prof = resample(prof, 30)
    st = lathe('food_0', [(a * mm, c * mm) for a, c in prof], segs=72)
    me = st.data
    co = np.array([v.co[:] for v in me.vertices])
    ang = np.arctan2(co[:, 1], co[:, 0])
    r = np.linalg.norm(co[:, :2], axis=1)
    k = 1 + 0.05 * np.sin(2 * ang + 0.4) + 0.03 * np.sin(3 * ang + 1.3) + 0.02 * np.sin(5 * ang)
    n = noise3(co * 1000, scale=0.22, seed=5, octaves=4)
    co[:, 0] *= k
    co[:, 1] *= k
    co[:, 2] += n * 0.0011 * (co[:, 2] > 0.014) - n * 0.0007 * (co[:, 2] <= 0.014)
    rr = np.linalg.norm(co[:, :2], axis=1) + 1e-9
    side = np.clip((r / 0.036) ** 6, 0, 1)
    co[:, 0] += (co[:, 0] / rr) * n * 0.0009 * side
    co[:, 1] += (co[:, 1] / rr) * n * 0.0009 * side
    me.vertices.foreach_set('co', co.ravel())
    me.update()
    planar_uv(st, 'Z')
    assign(st, sear, side_m)
    for p in me.polygons:
        if abs(p.normal.z) < 0.55:
            p.material_index = 1
    subsurf(st, 1)
    apply_mods(st)
    smooth(st)
    st.location = (-6 * mm, 4 * mm, 0)
    objs.append(st)
    # ---- asparagus spears: tapered stem, flat bracts, scaly bud tip
    for i, (ox, oy, rot, ln) in enumerate(((22, 34, 10, 165), (30, 48, 4, 158), (16, 60, -3, 170))):
        def path_pt(t):
            return Vector((t * ln * mm, (2.0 * math.sin(t * 2.4 + i)) * mm, (5.6 + 0.6 * math.sin(t * 3.1)) * mm))
        pts = [path_pt(t)[:] for t in np.linspace(0, 1, 50)]

        def sc(t):
            if t < 0.86:
                return 1.0 - 0.2 * t
            u = (t - 0.86) / 0.14
            return max(0.05, 0.83 * (1 - u ** 2.2) ** 0.8)
        sp = sweep(f'food_{i + 1}', pts, circle(5.6 * mm, 22), scale_fn=sc)
        assign(sp, green, tipm)
        for p in sp.data.polygons:
            if p.center.x > 0.9 * ln * mm:
                p.material_index = 1
        smooth(sp)
        extras = []
        # bracts: thin triangular flaps pressed against the stem
        for j, t in enumerate(np.linspace(0.22, 0.78, 5)):
            a = j * 2.3 + i
            r0 = 5.6 * (1 - 0.2 * t) * mm
            radial = Vector((0, math.cos(a), math.sin(a)))
            base = path_pt(t) + radial * r0 * 0.96
            lp = [base + Vector((u * 9 * mm, 0, 0)) + radial * (0.25 * u) * mm for u in np.linspace(0, 1, 8)]
            fl = sweep('bract', [v[:] for v in lp], [(math.cos(q) * 1.9 * mm, math.sin(q) * 0.35 * mm) for q in np.linspace(0, TAU, 10, endpoint=False)],
                       up=radial[:], scale_fn=lambda u: max(0.04, 1 - u) ** 0.9)
            assign(fl, tipm)
            smooth(fl)
            extras.append(fl)
        # bud: spiral of overlapping scales around the tip
        for j in range(22):
            t = 0.83 + 0.15 * (j / 22)
            a = j * 2.4
            r0 = 5.6 * sc(t) * mm
            radial = Vector((0, math.cos(a), math.sin(a)))
            base = path_pt(t) + radial * r0 * 0.75
            scl = uvsphere('scale', 1.0, 10, 6)
            scl.scale = (3.4 * mm * (1.1 - (t - 0.83) * 3), 1.6 * mm, 0.7 * mm)
            apply_scale(scl)
            xa = Vector((1, 0, 0))
            ya = radial.cross(xa).normalized()
            scl.rotation_euler = Matrix((xa, ya, radial)).transposed().to_euler()
            scl.location = base + Vector((1.2 * mm, 0, 0))
            apply_rot_loc(scl)
            assign(scl, tipm)
            smooth(scl)
            extras.append(scl)
        join([sp] + extras, f'food_{i + 1}')
        strip_uv(sp)
        sp.rotation_euler = (0, 0, math.radians(rot))
        sp.location = (ox * mm, oy * mm, 0)
        apply_rot_loc(sp)
        objs.append(sp)
    # ---- cherry tomatoes
    for i, (tx, ty, s, rz) in enumerate(((-52, -30, 1.0, 0.3), (-26, -48, 0.92, 1.4), (-60, -2, 0.86, 2.2))):
        R = 13.0 * s
        t = uvsphere(f'food_{i + 4}', R * mm, 40, 24)
        me = t.data
        co = np.array([v.co[:] for v in me.vertices])
        a = np.arctan2(co[:, 1], co[:, 0])
        k = 1 + 0.025 * np.sin(5 * a + rz)
        co[:, :2] *= k[:, None]
        co[:, 2] *= 0.9
        top = co[:, 2] / (R * mm * 0.9)
        co[:, 2] -= np.clip(top - 0.9, 0, 1) * 9 * 0.0012 * s  # stem dimple
        me.vertices.foreach_set('co', co.ravel())
        me.update()
        assign(t, tom)
        smooth(t)
        parts = [t]
        for k5 in range(5):
            aa = TAU * k5 / 5 + rz
            sep_path = []
            for u in np.linspace(0, 1, 10):
                rad = u * 9 * s
                sep_path.append((math.cos(aa) * rad * mm, math.sin(aa) * rad * mm, (R * 0.9 - 0.6 - 3.2 * u ** 2) * mm + 0.0008))
            leaf = sweep('sepal', sep_path, [(math.cos(q) * 1.0 * mm, math.sin(q) * 0.25 * mm) for q in np.linspace(0, TAU, 10, endpoint=False)],
                         up=(0, 0, 1), scale_fn=lambda u: (1.6 * math.sin(math.pi * min(0.98, u * 0.9 + 0.08)) + 0.1))
            assign(leaf, calyx)
            smooth(leaf)
            parts.append(leaf)
        stem = cylinder('stem', 1.0 * mm, 7 * mm, 12, loc=(0, 0, (R * 0.9 + 2.0) * mm))
        stem.rotation_euler = (0.3, 0.2, 0)
        apply_rot_loc(stem)
        assign(stem, calyx)
        smooth(stem)
        parts.append(stem)
        join(parts, f'food_{i + 4}')
        strip_uv(t)
        t.location = (tx * mm, ty * mm, (R * 0.9) * mm)
        objs.append(t)
    for o in objs:
        origin_to_center(o)
    return objs


# =========================================================================== KETTLE
@model('kettle', preview=dict(elev=14, azim=-18, lens=70))
def kettle():
    mm = 0.001
    black = mat('KETTLE_MATTE_BLACK', (0.025, 0.025, 0.027), 0.0, 0.55, coat=0.1, coat_rough=0.4)
    copper = mat('BRUSHED_COPPER', (0.93, 0.56, 0.38), 1.0, 0.3)
    dark = mat('SPOUT_OPENING', (0.003, 0.003, 0.003), 0.0, 0.9)
    prof = fillet([(0, 0), (58, 0), (61, 6), (61, 78), (54, 93), (44, 96.5), (44, 98), (0, 98)], [0, 3, 6, 4, 10, 3, 0.8, 0], seg=8)
    body = lathe('kettle', [(a * mm, b * mm) for a, b in prof], segs=96)
    assign(body, black)
    smooth_by_angle(body, 40)
    parts = [body]
    # copper base ring
    br = lathe('basering', [(a * mm, b * mm) for a, b in fillet([(57.5, -0.6), (61.3, -0.6), (61.3, 6.5), (57.5, 6.5)], [0.4, 0.6, 0.6, 0.4], 3, closed=True)], segs=96, closed=True)
    assign(br, copper)
    smooth_by_angle(br, 40)
    parts.append(br)
    # lid + knob
    lid = lathe('lid', [(a * mm, b * mm) for a, b in fillet([(0, 97.5), (45.5, 97.5), (45.5, 101.5), (40, 103.2), (0, 104)], [0, 0, 1.2, 4, 0], 6)], segs=96)
    assign(lid, black)
    smooth_by_angle(lid, 40)
    knob = lathe('knob', [(a * mm, b * mm) for a, b in fillet([(0, 103), (8, 103), (8.5, 112), (12.5, 124), (12.5, 128), (0, 129)], [0, .5, 1.5, 2, 2, 0], 6)], segs=48)
    assign(knob, copper)
    smooth_by_angle(knob, 40)
    parts += [lid, knob]
    # gooseneck spout
    sp = catmull([(54, 0, 18), (78, 0, 22), (96, 0, 42), (104, 0, 76), (114, 0, 104), (132, 0, 120), (152, 0, 124), (166, 0, 121)], per_seg=10)
    spout = sweep('spout', [(x * mm, y * mm, z * mm) for x, y, z in sp], circle(6.2 * mm, 28), up=(0, 1, 0),
                  scale_fn=lambda t: 1.15 - 0.5 * t)
    assign(spout, black)
    smooth(spout)
    parts.append(spout)
    # dark opening disc at the tip
    end = Vector((166 * mm, 0, 121 * mm))
    dirv = (Vector((166, 0, 121)) - Vector((152, 0, 124))).normalized()
    op = cylinder('open', 2.6 * mm, 0.4 * mm, 24)
    op.rotation_euler = dirv.to_track_quat('Z', 'Y').to_euler()
    op.location = end + dirv * 0.05 * mm
    apply_rot_loc(op)
    assign(op, dark)
    parts.append(op)
    # handle: squared loop with copper collar
    hp = catmull([(-56, 0, 86), (-80, 0, 92), (-104, 0, 86), (-110, 0, 62), (-104, 0, 34), (-86, 0, 26), (-60, 0, 30)], per_seg=10)
    handle = sweep('handle', [(x * mm, y * mm, z * mm) for x, y, z in hp], rounded_rect(14 * mm, 22 * mm, 6 * mm, 6), up=(0, 1, 0),
                   scale_fn=lambda t: (1.0, 1.0 - 0.2 * math.sin(math.pi * t)))
    assign(handle, black)
    smooth_by_angle(handle, 50)
    parts.append(handle)
    for (zc,) in ((86,), (30,)):
        col = cylinder('collar', 10 * mm, 8 * mm, 32, axis='X', loc=(-62 * mm, 0, zc * mm))
        assign(col, copper)
        bevel(col, 1.2 * mm, 2, 40)
        apply_mods(col)
        parts.append(col)
    for o in parts:
        strip_uv(o)
    join(parts, 'kettle')
    tip = empty('spout_tip', end)
    set_parent(tip, body)
    body.rotation_euler = (0, 0, math.radians(0))
    return [body]


# =========================================================================== MUSIC
def _guitar_outline(n=180):
    # half outline (x>=0) of an acoustic dreadnought-ish body, y from 0 (tail) to 505 (neck)
    half = [(0, 0), (120, 12), (185, 70), (200, 150), (180, 245), (128, 290), (122, 318), (140, 365), (146, 420),
            (125, 478), (70, 503), (0, 508)]
    pts = catmull(half, per_seg=12)
    right = [(x, y) for x, y in pts]
    left = [(-x, y) for x, y in reversed(pts[1:-1])]
    poly = right + left
    return resample(poly, n, closed=True)


@model('guitar', preview=dict(elev=10, azim=-20, lens=85))
def guitar():
    mm = 0.001
    top_m = mat('SPRUCE_TOP', (1, 1, 1), 0.0, 0.25, coat=1.0, coat_rough=0.04, base_tex='spruce.jpg')
    rose = mat('ROSEWOOD', (1, 1, 1), 0.0, 0.3, coat=1.0, coat_rough=0.05, base_tex='rosewood.jpg')
    binding = mat('BINDING', (0.92, 0.88, 0.8), 0.0, 0.25, coat=1.0)
    ebony = mat('FRETBOARD', (0.03, 0.022, 0.018), 0.0, 0.45)
    fret_m = mat('FRET_NICKEL', (0.85, 0.85, 0.86), 1.0, 0.18)
    pearl = mat('INLAY', (0.92, 0.92, 0.9), 0.0, 0.15, coat=1.0)
    string_m = mat('STRING', (0.86, 0.72, 0.5), 1.0, 0.22)
    tuner_m = mat('TUNER_CHROME', (0.9, 0.9, 0.91), 1.0, 0.1)
    hole_m = mat('SOUNDHOLE', (0.01, 0.007, 0.005), 0.0, 0.9)
    DEPTH = 100.0
    out = [(x * mm, y * mm) for x, y in _guitar_outline()]
    body = slab('guitar_body', out, -DEPTH * mm, 0)
    # soundhole pocket
    sh = cylinder('sh', 50 * mm, 40 * mm, 64, loc=(0, 345 * mm, 0))
    boolean(body, sh)
    assign(body, rose, top_m, binding, hole_m)
    for p in body.data.polygons:
        c = p.center
        if p.normal.z > 0.9 and c.z > -0.5 * mm:
            p.material_index = 1
        elif abs(p.normal.z) > 0.9 and c.z < -1 * mm and math.hypot(c.x, c.y - 0.345) < 0.0505:
            p.material_index = 3  # floor of soundhole
        elif abs(p.normal.z) < 0.5 and math.hypot(c.x, c.y - 0.345) < 0.0505:
            p.material_index = 3
    # UVs: planar top (rosette is in the texture)
    planar_uv(body, 'Z', bounds=(-0.205, 0.205, -0.005, 0.515))
    bevel(body, 3.2 * mm, 3, 30)
    apply_mods(body)
    parts = [body]
    # dark interior disc inside the soundhole (reads as the hollow body)
    cav = cylinder('cavity', 49.6 * mm, 1.0 * mm, 64, loc=(0, 345 * mm, -12 * mm))
    assign(cav, hole_m)
    strip_uv(cav)
    parts.append(cav)
    # binding strip near the top edge
    bd = slab('binding', offset_outline(out, 0.7 * mm), -6.5 * mm, -2.2 * mm)
    assign(bd, binding)
    smooth_by_angle(bd, 30)
    strip_uv(bd)
    parts.append(bd)
    # bridge + saddle
    br = slab('bridge', rounded_rect(150 * mm, 30 * mm, 6 * mm, 6, 0, 105 * mm), 0, 9 * mm)
    assign(br, ebony)
    bevel(br, 2 * mm, 3, 30)
    apply_mods(br)
    sad = slab('saddle', rounded_rect(78 * mm, 3 * mm, 1.4 * mm, 4, 0, 111 * mm), 8 * mm, 12.5 * mm)
    assign(sad, binding)
    bevel(sad, 0.8 * mm, 2, 40, weighted=False)
    apply_mods(sad)
    parts += [br, sad]
    for k in range(6):  # bridge pins
        pn = cylinder('pin', 2.6 * mm, 3 * mm, 16, loc=((-25 + k * 10) * mm, 98 * mm, 9.5 * mm))
        assign(pn, binding)
        bevel(pn, 0.9 * mm, 2, 40, weighted=False)
        apply_mods(pn)
        parts.append(pn)
    for o in parts[1:]:
        strip_uv(o)
    join(parts, 'guitar_body')
    # neck + headstock
    NUT_Y = 105 + 645
    neck_parts = []
    neck = sweep('neck', [(0, (480 + t * (NUT_Y + 5 - 480)) * mm, -10 * mm) for t in np.linspace(0, 1, 12)],
                 [(math.cos(a) * 1.0, max(0.0, math.sin(a)) * 1.0) for a in np.linspace(0, TAU, 32, endpoint=False)],
                 up=(0, 0, 1), scale_fn=lambda t: ((28 - 4 * t) * mm, (22 - 3 * t) * mm))
    neck.data.transform(Matrix.Rotation(0, 4, 'Z'))
    assign(neck, rose)
    smooth(neck)
    strip_uv(neck)
    neck_parts.append(neck)
    fb = slab('fretboard', [(-28 * mm, 425 * mm), (28 * mm, 425 * mm), (22 * mm, NUT_Y * mm), (-22 * mm, NUT_Y * mm)], -10 * mm, 5 * mm)
    assign(fb, ebony)
    bevel(fb, 1.0 * mm, 2, 40)
    apply_mods(fb)
    strip_uv(fb)
    neck_parts.append(fb)
    for f in range(1, 21):
        y = NUT_Y - 645 * (1 - 2 ** (-f / 12))
        if y < 432:
            break
        w = 22 + (27 - 22) * (NUT_Y - y) / (NUT_Y - 500)
        fr = cylinder('fret', 1.1 * mm, (2 * w - 1) * mm, 12, axis='X', loc=(0, y * mm, 5.0 * mm))
        assign(fr, fret_m)
        smooth(fr)
        strip_uv(fr)
        neck_parts.append(fr)
        if f in (3, 5, 7, 9, 15, 17, 12):
            yy = (y + NUT_Y - 645 * (1 - 2 ** (-(f - 1) / 12))) / 2
            xs = (-9, 9) if f == 12 else (0,)
            for xx in xs:
                dot = cylinder('inlay', 3.2 * mm, 0.3 * mm, 24, loc=(xx * mm, yy * mm, 5.0 * mm))
                assign(dot, pearl)
                strip_uv(dot)
                neck_parts.append(dot)
    nut = box('nut', (46 * mm, 5 * mm, 6 * mm), loc=(0, (NUT_Y + 2) * mm, 4 * mm))
    assign(nut, binding)
    bevel(nut, 0.8 * mm, 2, 40, weighted=False)
    apply_mods(nut)
    neck_parts.append(nut)
    hs_out = fillet([(-26, NUT_Y + 4), (26, NUT_Y + 4), (44, NUT_Y + 150), (38, NUT_Y + 188), (0, NUT_Y + 180), (-38, NUT_Y + 188), (-44, NUT_Y + 150)],
                    [4, 4, 14, 8, 30, 8, 14], seg=6, closed=True)
    hs = slab('headstock', [(x * mm, y * mm) for x, y in hs_out], -14 * mm, 2 * mm)
    hs.rotation_euler = (math.radians(-13), 0, 0)
    hs.location = (0, 0, 0)
    # tilt around the nut line
    hs.data.transform(Matrix.Translation((0, -NUT_Y * mm, 0)))
    hs.location = (0, NUT_Y * mm, 0)
    apply_rot_loc(hs)
    assign(hs, rose)
    bevel(hs, 1.5 * mm, 3, 30)
    apply_mods(hs)
    strip_uv(hs)
    neck_parts.append(hs)
    # tuners: posts on top, keys on the sides
    tilt = math.radians(-13)
    posts = []
    for k in range(6):
        side = -1 if k < 3 else 1
        j = k % 3
        ly = 40 + j * 46
        lx = side * (30 + j * 1.5)
        py = NUT_Y + ly * math.cos(tilt)
        pz = ly * math.sin(tilt) + 2
        post = cylinder('post', 3.0 * mm, 14 * mm, 20, loc=(lx * mm, py * mm, (pz + 6) * mm))
        assign(post, tuner_m)
        bevel(post, 0.8 * mm, 2, 40, weighted=False)
        apply_mods(post)
        key = uvsphere('key', 7 * mm, 24, 12, loc=((lx + side * 26) * mm, py * mm, (pz - 6) * mm))
        key.scale = (0.5, 1.0, 1.0)
        apply_scale(key)
        key.data.transform(Matrix.Translation(((lx + side * 26) * mm * -0.5 + (lx + side * 26) * mm * 0.5, 0, 0)))
        shaft = cylinder('shaft', 2.0 * mm, 26 * mm, 16, axis='X', loc=((lx + side * 13) * mm, py * mm, (pz - 6) * mm))
        for o in (key, shaft):
            assign(o, tuner_m)
            smooth(o)
        posts.append(((lx, py, pz + 12), side))
        neck_parts += [post, key, shaft]
    for o in neck_parts:
        if o in (neck, hs):
            planar_uv(o, 'Z', bounds=(-0.205, 0.205, -0.005, 0.515))
        else:
            strip_uv(o)
    join([body] + neck_parts, 'guitar_body')
    # strings: bridge saddle -> nut -> tuner post
    strs = []
    gauges = [0.66, 0.53, 0.41, 0.33, 0.24, 0.20]
    order = [0, 1, 2, 3, 4, 5]
    post_xy = sorted([p for p in posts], key=lambda p: p[0][0])
    for k in range(6):
        xb = -25 + k * 10
        xs = -32 + k * 12.8
        xn = -18 + k * 7.2
        px, py, pz = post_xy[k][0]
        path = [(xs * mm, 111 * mm, 12.6 * mm), (xn * mm, (NUT_Y + 2) * mm, 7.2 * mm), (px * mm, py * mm, pz * mm)]
        r = gauges[k] * mm
        for a, b in ((path[0], path[1]), (path[1], path[2])):
            pa, pb = Vector(a), Vector(b)
            d = pb - pa
            c = cylinder('str', r, d.length, 8)
            c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
            c.location = (pa + pb) / 2
            apply_rot_loc(c)
            strs.append(c)
        # tail to the bridge pin
        pa, pb = Vector((xb * mm, 98 * mm, 11 * mm)), Vector(path[0])
        d = pb - pa
        c = cylinder('str', r, d.length, 8)
        c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        c.location = (pa + pb) / 2
        apply_rot_loc(c)
        strs.append(c)
    sj = join(strs, 'guitar_strings')
    assign(sj, string_m)
    smooth(sj)
    strip_uv(sj)
    set_parent(sj, body)
    # stand upright: top faces -Y (viewer), neck up
    body.rotation_euler = (math.radians(90), 0, 0)
    bake_rotation(body)
    return [body]


@model('vinyl', preview=dict(elev=38, azim=-20, lens=70))
def vinyl():
    mm = 0.001
    vin = mat('VINYL', (0.006, 0.006, 0.007), 0.0, 0.32,
              normal_tex='vinyl_grooves_n.jpg', normal_strength=0.25)
    lab = mat('LABEL', (1, 1, 1), 0.0, 0.55, base_tex='vinyl_label.png')
    R, T = 150.0, 1.9
    # profile: lip rim, playing surface (with track-gap rings), raised label area, spindle hole
    top = [(3.6, T / 2 + 0.25), (50, T / 2 + 0.25), (52, T / 2 + 0.25), (56, T / 2 - 0.05)]
    gaps = [60, 74, 88, 104, 120, 138]
    for g in gaps:
        top += [(g - 0.4, T / 2 - 0.05), (g, T / 2 - 0.12), (g + 0.4, T / 2 - 0.05)]
    top += [(146, T / 2 - 0.05), (148.5, T / 2 + 0.15), (R, T / 2)]
    bot = [(x, -z) for x, z in reversed(top)]
    prof = top + [(R + 0.2, 0)] + bot
    disc = lathe('vinyl', [(a * mm, b * mm) for a, b in prof], segs=160, closed=True)
    disc.data.transform(Matrix.Rotation(0, 4, 'Z'))
    assign(disc, vin, lab)
    for p in disc.data.polygons:
        r = math.hypot(p.center.x, p.center.y) / mm
        if r < 51 and abs(p.normal.z) > 0.9:
            p.material_index = 1
    planar_uv(disc, 'Z', bounds=(-R * mm, R * mm, -R * mm, R * mm))
    smooth_by_angle(disc, 30)
    return [disc]



# =========================================================================== GYM
@model('dumbbell', preview=dict(elev=20, azim=-30, lens=70))
def dumbbell():
    mm = 0.001
    rubber = mat('RUBBER_HEAD', (0.022, 0.022, 0.024), 0.0, 0.62, sheen=0.05)
    chrome = mat('CHROME', (0.92, 0.92, 0.93), 1.0, 0.06)
    knurl = mat('KNURLED_CHROME', (0.88, 0.88, 0.89), 1.0, 0.22, normal_tex='knurl_n.jpg', normal_strength=1.0)
    accent = mat('DUMBBELL_ACCENT', (0.62, 0.71, 1.0), 0.0, 0.3, coat=0.8)
    parts = []
    GRIP = 132.0
    # knurled grip (axis X) with cylindrical UVs repeated
    grip = lathe('grip', [(a * mm, b * mm) for a, b in [(16, -GRIP / 2), (16, GRIP / 2)]] , segs=64)
    grip = lathe('grip', [(a * mm, b * mm) for a, b in fillet([(0, -GRIP / 2), (16.5, -GRIP / 2), (16.5, GRIP / 2), (0, GRIP / 2)], [0, 1, 1, 0], 3)], segs=64)
    cyl_uv(grip)
    for l in grip.data.uv_layers.active.data:
        l.uv = (l.uv[0] * 10, l.uv[1] * 5)
    assign(grip, knurl)
    smooth_by_angle(grip, 40)
    parts.append(grip)
    # chrome collars + raised rings at grip ends
    for sg in (-1, 1):
        for (z0, z1, r) in ((GRIP / 2 - 6, GRIP / 2, 19.0), (GRIP / 2, GRIP / 2 + 14, 24.0)):
            zz0, zz1 = (z0, z1) if sg > 0 else (-z1, -z0)
            c = lathe('collar', [(a * mm, b * mm) for a, b in fillet([(0, zz0), (r, zz0), (r, zz1), (0, zz1)], [0, 1.2, 1.2, 0], 4)], segs=64)
            assign(c, chrome)
            smooth_by_angle(c, 40)
            parts.append(c)
        # hex head (rubber), circumradius 62, length 58, beveled
        z0 = GRIP / 2 + 14
        hx = slab('head', circle(62 * mm, 6), z0 * mm, (z0 + 58) * mm)
        if sg < 0:
            hx.data.transform(Matrix.Scale(-1, 4, (0, 0, 1)))
            hx.data.flip_normals()
        hx.data.transform(Matrix.Rotation(math.radians(30), 4, 'Z'))
        assign(hx, rubber)
        bevel(hx, 4.5 * mm, 4, 25)
        apply_mods(hx)
        parts.append(hx)
        # chrome end cap with accent ring
        zc = (z0 + 58)
        cap = lathe('cap', [(a * mm, b * mm) for a, b in fillet([(0, zc - 1), (34, zc - 1), (34, zc + 3), (30, zc + 5), (0, zc + 5)], [0, 0, 1.2, 1.5, 0], 4)], segs=64)
        ring = lathe('ring', [(a * mm, b * mm) for a, b in [(24, zc + 5.0), (27, zc + 5.0), (27, zc + 5.4), (24, zc + 5.4)]], segs=64, closed=True)
        if sg < 0:
            for o in (cap, ring):
                o.data.transform(Matrix.Scale(-1, 4, (0, 0, 1)))
                o.data.flip_normals()
        assign(cap, chrome)
        smooth_by_angle(cap, 40)
        assign(ring, accent)
        parts += [cap, ring]
    db = join(parts, 'dumbbell')
    db.data.transform(Matrix.Rotation(math.radians(90), 4, 'Y'))  # axis -> X
    return [db]


@model('kettlebell', preview=dict(elev=14, azim=-22, lens=85))
def kettlebell():
    mm = 0.001
    coat = mat('POWDER_COAT', (0.03, 0.031, 0.034), 0.0, 0.62, normal_tex='powder_n.jpg', normal_strength=0.35)
    steel = mat('BRUSHED_STEEL', (0.7, 0.7, 0.72), 1.0, 0.3)
    R = 105.0
    prof = [(0, 8)] + [(R * math.sin(a), R + R * -math.cos(a) * 0.98) for a in np.linspace(0.35, math.pi - 0.42, 40)] + [(0, 2 * R - 6)]
    prof = [(0, 4)] + fillet([(32, 4), (R * math.sin(0.35), R - R * math.cos(0.35) * 0.98)], [0, 0], 1)[:1] + prof[1:]
    body = lathe('kettlebell', [(a * mm, b * mm) for a, b in prof], segs=96)
    cyl_uv(body)
    for l in body.data.uv_layers.active.data:
        l.uv = (l.uv[0] * 10, l.uv[1] * 5)
    assign(body, coat)
    smooth(body)
    # handle (horn): arch from left shoulder to right shoulder
    hp = catmull([(-62, 0, 178), (-74, 0, 220), (-64, 0, 262), (-30, 0, 282), (30, 0, 282), (64, 0, 262), (74, 0, 220), (62, 0, 178)], per_seg=10)
    hd = sweep('handle', [(x * mm, y * mm, z * mm) for x, y, z in hp], circle(17.5 * mm, 32), up=(0, 1, 0))
    me = hd.data
    me.uv_layers.new(name='UVMap')
    assign(hd, coat)
    smooth(hd)
    # flat base ring
    br = lathe('base', [(a * mm, b * mm) for a, b in fillet([(28, 1), (48, 1), (48, 6), (28, 6)], [.8, .8, .8, .8], 3, closed=True)], segs=96, closed=True)
    br.data.uv_layers.new(name='UVMap')
    assign(br, steel)
    smooth_by_angle(br, 40)
    join([body, hd, br], 'kettlebell')
    return [body]


# =========================================================================== ACADEMIA
BOOKS = [  # (length, width, thickness, cover rgb, spine strip index)
    (246, 172, 38, (0.06, 0.12, 0.24), 0),
    (234, 160, 30, (0.42, 0.06, 0.06), 1),
    (222, 150, 44, (0.09, 0.20, 0.14), 2),
    (240, 168, 26, (0.70, 0.55, 0.32), 3),
    (210, 140, 34, (0.05, 0.05, 0.06), 4),
]


def _book(idx, L, Wd, T, color, strip, nstrips, mm):
    cover = mat(f'BOOK_COVER_{idx}', color, 0.0, 0.62)
    spine_m = mat('BOOK_SPINES', (1, 1, 1), 0.0, 0.5, base_tex='spines.jpg')
    pages = mat('BOOK_PAGES', (1, 1, 1), 0.0, 0.85, base_tex='pages.jpg')
    bt = 2.6  # board thickness
    sr = T / 2
    # spine centred on y = 0 (front), boards run from y = 0 to Wd - sr
    parts = []
    for zc in (bt / 2, T - bt / 2):
        b = box('board', (L * mm, (Wd - sr) * mm, bt * mm), loc=(0, ((Wd - sr) / 2) * mm, zc * mm))
        assign(b, cover)
        bevel(b, 0.9 * mm, 2, 35)
        apply_mods(b)
        parts.append(b)
    # spine: half tube with UVs -> spine strip of the atlas
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    nu, nv = 24, 2
    rows = []
    for i in range(nu + 1):
        a = math.pi / 2 + math.pi * i / nu   # from top (+z) around the front (-y) to bottom
        ro, ri = sr, sr - bt
        row = []
        for x in (-L / 2, L / 2):
            row.append((bm.verts.new((x * mm, (math.cos(a) * ro * 1.08) * mm, (T / 2 + math.sin(a) * ro) * mm)),
                        bm.verts.new((x * mm, (math.cos(a) * ri) * mm, (T / 2 + math.sin(a) * ri) * mm))))
        rows.append(row)
    for i in range(nu):
        (o0, i0), (o1, i1) = rows[i]
        (p0, j0), (p1, j1) = rows[i + 1]
        f = bm.faces.new((o0, p0, p1, o1))
        for lp, (u, v) in zip(f.loops, ((0, i / nu), (0, (i + 1) / nu), (1, (i + 1) / nu), (1, i / nu))):
            lp[uvl].uv = (u, (strip + 1 - v) / nstrips)
        f.material_index = 1
        f2 = bm.faces.new((i0, i1, j1, j0))
        f2.material_index = 0
    # end caps of the spine (between outer and inner) at both x ends
    for e in (0, 1):
        for i in range(nu):
            o_a, i_a = rows[i][e]
            o_b, i_b = rows[i + 1][e]
            q = (o_a, i_a, i_b, o_b) if e == 0 else (o_a, o_b, i_b, i_a)
            f = bm.faces.new(q)
            f.material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    sp = mesh_obj('spine', bm)
    assign(sp, cover, spine_m)
    smooth_by_angle(sp, 50)
    parts.append(sp)
    # page block (inset), page-edge texture
    pb = box('pages', ((L - 7) * mm, (Wd - sr - 3.5 + sr - bt) * mm, (T - 2 * bt - 0.6) * mm))
    lo_y = -(sr - bt) + 0.0
    pb.location = (0, (lo_y + (Wd - sr - 3.5 + sr - bt) / 2) * mm, T / 2 * mm)
    apply_rot_loc(pb)
    planar_uv(pb, 'X')
    for l, poly in ((None, None),):
        pass
    me = pb.data
    uvl2 = me.uv_layers.active.data
    for poly in me.polygons:
        n = poly.normal
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if abs(n.x) > 0.5:
                uvl2[li].uv = ((co.y / mm + Wd) / (2 * Wd), (co.z / mm) / T)
            else:
                uvl2[li].uv = ((co.x / mm + L) / (2 * L) * 0.1, (co.z / mm) / T)
    assign(pb, pages)
    bevel(pb, 0.6 * mm, 2, 35)
    apply_mods(pb)
    parts.append(pb)
    return join(parts, f'book_{idx}')


@model('book_stack', preview=dict(elev=16, azim=-18, lens=70))
def book_stack():
    mm = 0.001
    objs = []
    z = 0.0
    rots = [2, -5, 4, -2, 7]
    offs = [(0, 0), (6, -4), (-8, 3), (4, 2), (-3, -6)]
    for i, (L, Wd, T, col, strip) in enumerate(BOOKS):
        b = _book(i, L, Wd, T, col, strip, len(BOOKS), mm)
        b.rotation_euler = (0, 0, math.radians(rots[i]))
        b.location = (offs[i][0] * mm, offs[i][1] * mm, z * mm)
        update()
        z += T + 0.4
        objs.append(b)
    return objs


@model('grad_cap', preview=dict(elev=24, azim=-24, lens=85))
def grad_cap():
    mm = 0.001
    cloth = mat('CAP_CLOTH', (0.018, 0.018, 0.022), 0.0, 0.78, sheen=0.25, sheen_tint=(0.3, 0.32, 0.38))
    gold = mat('TASSEL_GOLD', (0.86, 0.64, 0.22), 0.3, 0.42, sheen=0.15, sheen_tint=(1, 0.9, 0.6))
    S = 250.0
    board = slab('board', rounded_rect(S * mm, S * mm, 6 * mm, 4), 0, 6 * mm)
    board.location = (0, 0, 88 * mm)
    apply_rot_loc(board)
    assign(board, cloth)
    bevel(board, 1.8 * mm, 3, 35)
    apply_mods(board)
    # skull cap: slightly oval dome open at the bottom (with thickness)
    sk = catmull([(96, 0), (98, 30), (94, 62), (82, 86), (60, 90)], per_seg=8)
    prof = sk + [(0, 90.0)]
    skull = lathe('skull', [(a * mm, b * mm) for a, b in prof], segs=96)
    skull.data.transform(Matrix.Diagonal((1.0, 1.12, 1.0, 1.0)))
    solidify(skull, 2.5 * mm, offset=-1)
    assign(skull, cloth)
    apply_mods(skull)
    smooth(skull)
    rim = sweep('rim', [(98 * math.cos(a) * mm, 98 * 1.12 * math.sin(a) * mm, 0.5 * mm) for a in np.linspace(0, TAU, 97)[:-1]],
                circle(2.2 * mm, 12), closed_path=True)
    assign(rim, cloth)
    smooth(rim)
    button = lathe('button', [(a * mm, b * mm) for a, b in fillet([(0, 94), (9, 94), (9, 97), (6, 100), (0, 100.5)], [0, 0, 1.5, 2, 0], 4)], segs=32)
    assign(button, cloth)
    smooth_by_angle(button, 40)
    cap = join([board, skull, rim, button], 'grad_cap')
    strip_uv(cap)
    # tassel: cord from the button to the front-right corner, then hanging bundle
    cord_pts = catmull([(0, 0, 97), (40, -40, 95.5), (88, -88, 95), (112, -112, 93), (118, -118, 80), (119, -119, 40)], per_seg=8)
    cord = sweep('cord', [(x * mm, y * mm, z * mm) for x, y, z in cord_pts], circle(1.8 * mm, 10))
    knot = uvsphere('knot', 6.0 * mm, 20, 12, loc=(119 * mm, -119 * mm, 40 * mm))
    knot.scale = (1, 1, 1.3)
    apply_scale(knot)
    strands = []
    rng = np.random.default_rng(3)
    for k in range(70):
        a = rng.uniform(0, TAU)
        rr = rng.uniform(0, 5.5)
        x0, y0 = 119 + math.cos(a) * rr * 0.6, -119 + math.sin(a) * rr * 0.6
        x1, y1 = 119 + math.cos(a) * (rr * 1.4 + 2), -119 + math.sin(a) * (rr * 1.4 + 2)
        ln = rng.uniform(62, 70)
        pts = [(x0 * mm, y0 * mm, 36 * mm), (x1 * mm, y1 * mm, (36 - ln) * mm)]
        strands.append(sweep('strand', pts, circle(0.75 * mm, 5)))
    for o in [cord, knot] + strands:
        assign(o, gold)
        smooth(o)
    tassel = join([cord, knot] + strands, 'tassel')
    strip_uv(tassel)
    set_origin(tassel, (0, 0, 97 * mm))
    set_parent(tassel, cap)
    return [cap]
