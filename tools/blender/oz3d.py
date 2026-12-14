"""
oz3d -- shared helpers for the portfolio product models.

Run through Blender 5.2 CLI (see build.py). Everything here is plain bpy/bmesh,
no add-ons. Geometry is generated procedurally (lathe, sweep, rounded slabs),
hard edges get a Bevel modifier (+ harden normals), organic parts get
Subdivision Surface; everything is applied on export.
"""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix, Euler
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
TEX_DIR = os.path.join(HERE, 'textures')
PREVIEW_DIR = os.path.join(HERE, 'previews')
OUT_SERVICES = os.path.join(REPO, 'public', 'models', 'services')
OUT_INDUSTRIES = os.path.join(REPO, 'public', 'models', 'industries')

TAU = math.tau


# --------------------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    s.unit_settings.scale_length = 1.0
    return s


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_obj(name, bm=None, mesh=None):
    me = mesh or bpy.data.meshes.new(name)
    if bm is not None:
        bm.to_mesh(me)
        bm.free()
    ob = bpy.data.objects.new(name, me)
    return link(ob)


def empty(name, loc=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.05
    link(ob)
    ob.location = loc
    if parent:
        set_parent(ob, parent)
    return ob


def set_parent(child, parent):
    update()  # make sure pending location/rotation edits are in matrix_world
    mw = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    bpy.context.view_layer.update()
    # bake parent inverse into the local transform so glTF gets clean TRS
    child.matrix_parent_inverse = Matrix.Identity(4)
    child.matrix_world = mw
    bpy.context.view_layer.update()


def update():
    bpy.context.view_layer.update()


# --------------------------------------------------------------------------- materials
def mat(name, color=(0.8, 0.8, 0.8), metal=0.0, rough=0.5, *, transmission=0.0, ior=1.45,
        coat=0.0, coat_rough=0.03, emission=None, emission_strength=0.0, alpha=1.0,
        specular=0.5, sheen=0.0, sheen_tint=(1, 1, 1), base_tex=None, normal_tex=None,
        normal_strength=1.0, rough_tex=None, uv_scale=None, blend=None, emission_tex=None):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    p = nt.nodes.get('Principled BSDF')
    if len(color) == 3:
        color = (*color, 1.0)
    p.inputs['Base Color'].default_value = color
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    p.inputs['IOR'].default_value = ior
    p.inputs['Transmission Weight'].default_value = transmission
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = coat_rough
    p.inputs['Specular IOR Level'].default_value = specular
    # glTF exports sheen as the tint colour alone (weight ignored), so fold the
    # weight into the tint: identical in Cycles, correct sheenColorFactor in GLB
    p.inputs['Sheen Weight'].default_value = 1.0 if sheen > 0 else 0.0
    p.inputs['Sheen Tint'].default_value = (*[c * sheen for c in sheen_tint], 1.0)
    if emission is not None:
        p.inputs['Emission Color'].default_value = (*emission[:3], 1.0)
        p.inputs['Emission Strength'].default_value = emission_strength
    p.inputs['Alpha'].default_value = alpha
    m.diffuse_color = color
    m.metallic = metal
    m.roughness = rough
    if alpha < 1.0 or blend == 'BLEND':
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    if transmission > 0:
        try:
            m.use_screen_refraction = True
        except Exception:
            pass
    y = 300
    if base_tex:
        img = load_image(base_tex, 'sRGB')
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        n.location = (-500, y)
        nt.links.new(n.outputs['Color'], p.inputs['Base Color'])
        y -= 300
    if emission_tex:
        img = load_image(emission_tex, 'sRGB')
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        n.location = (-500, y)
        nt.links.new(n.outputs['Color'], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = emission_strength or 1.0
        if not base_tex:
            nt.links.new(n.outputs['Color'], p.inputs['Base Color'])
        y -= 300
    if rough_tex:
        img = load_image(rough_tex, 'Non-Color')
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        n.location = (-800, y)
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        sep.location = (-500, y)
        nt.links.new(n.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Green'], p.inputs['Roughness'])
        y -= 300
    if normal_tex:
        img = load_image(normal_tex, 'Non-Color')
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        n.location = (-800, y)
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nm.location = (-500, y)
        nm.inputs['Strength'].default_value = normal_strength
        nt.links.new(n.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    return m


def load_image(path, colorspace='sRGB'):
    if not os.path.isabs(path):
        path = os.path.join(TEX_DIR, path)
    key = os.path.basename(path)
    img = bpy.data.images.get(key)
    if img is None:
        img = bpy.data.images.load(path)
        img.name = key
    img.colorspace_settings.name = colorspace
    img.pack()
    return img


def assign(obj, *materials):
    obj.data.materials.clear()
    for m in materials:
        obj.data.materials.append(m)
    return obj


# --------------------------------------------------------------------------- 2D profiles
def fillet(points, radius, seg=6, closed=False):
    """Round the corners of a 2D polyline. `radius` may be a scalar or a list
    (one per point; 0 keeps the corner sharp). End points of open lines stay."""
    pts = [Vector((p[0], p[1])) for p in points]
    n = len(pts)
    rads = radius if isinstance(radius, (list, tuple)) else [radius] * n
    out = []
    for i in range(n):
        p = pts[i]
        r = rads[i]
        if (not closed and (i == 0 or i == n - 1)) or r <= 0:
            out.append(p.copy())
            continue
        a = pts[i - 1]
        b = pts[(i + 1) % n]
        d1 = (a - p)
        d2 = (b - p)
        l1, l2 = d1.length, d2.length
        d1.normalize(); d2.normalize()
        cosang = max(-1.0, min(1.0, d1.dot(d2)))
        ang = math.acos(cosang)
        if ang < 1e-4 or abs(ang - math.pi) < 1e-4:
            out.append(p.copy())
            continue
        t = r / math.tan(ang / 2)
        t = min(t, l1 * 0.49, l2 * 0.49)
        rr = t * math.tan(ang / 2)
        p1 = p + d1 * t
        p2 = p + d2 * t
        bis = (d1 + d2).normalized()
        c = p + bis * (rr / math.sin(ang / 2))
        a1 = math.atan2(p1.y - c.y, p1.x - c.x)
        a2 = math.atan2(p2.y - c.y, p2.x - c.x)
        da = a2 - a1
        while da > math.pi:
            da -= TAU
        while da < -math.pi:
            da += TAU
        for k in range(seg + 1):
            aa = a1 + da * k / seg
            out.append(Vector((c.x + rr * math.cos(aa), c.y + rr * math.sin(aa))))
    return [(v.x, v.y) for v in out]


def rounded_rect(w, h, r, seg=8, cx=0.0, cy=0.0):
    """CCW rounded rectangle outline."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
               (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for (x, y, a0) in corners:
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + x + r * math.cos(a), cy + y + r * math.sin(a)))
    return pts


def superellipse(w, h, n=4.0, count=96):
    pts = []
    for i in range(count):
        t = TAU * i / count
        c, s = math.cos(t), math.sin(t)
        x = (abs(c) ** (2 / n)) * w / 2 * (1 if c >= 0 else -1)
        y = (abs(s) ** (2 / n)) * h / 2 * (1 if s >= 0 else -1)
        pts.append((x, y))
    return pts


def circle(r, count=64, cx=0.0, cy=0.0):
    return [(cx + r * math.cos(TAU * i / count), cy + r * math.sin(TAU * i / count)) for i in range(count)]


def resample(points, count, closed=False):
    pts = np.array(points, dtype=float)
    if closed:
        pts = np.vstack([pts, pts[:1]])
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)])
    total = cum[-1]
    ts = np.linspace(0, total, count, endpoint=not closed)
    out = np.stack([np.interp(ts, cum, pts[:, i]) for i in range(pts.shape[1])], axis=1)
    return [tuple(p) for p in out]


def catmull(points, per_seg=8, closed=False):
    P = [np.array(p, dtype=float) for p in points]
    n = len(P)
    out = []
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = P[(i - 1) % n] if (closed or i > 0) else P[i] * 2 - P[i + 1]
        p1 = P[i]
        p2 = P[(i + 1) % n]
        p3 = P[(i + 2) % n] if (closed or i + 2 < n) else P[(i + 1) % n] * 2 - P[i]
        for k in range(per_seg):
            t = k / per_seg
            t2, t3 = t * t, t * t * t
            v = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(tuple(v))
    if not closed:
        out.append(tuple(P[-1]))
    return out


# --------------------------------------------------------------------------- mesh builders
def slab(name, outline, z0, z1, uv=False):
    """Extrude a CCW 2D outline (XY) between z0 and z1 -> closed prism with ngon caps."""
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, z0)) for x, y in outline]
    top = [bm.verts.new((x, y, z1)) for x, y in outline]
    n = len(outline)
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    ob = mesh_obj(name, bm)
    if uv:
        planar_uv(ob)
    return ob


def lathe(name, profile, segs=96, angle=TAU, axis_eps=1e-6, cap_ends=False, closed=False):
    """Spin a (r, z) profile around Z. Points with r<=axis_eps collapse to a pole.
    Profile order defines normal direction: go *outer-bottom -> top -> inner* so
    that the outside is on the left when walking (i.e. counter-clockwise in r-z)."""
    bm = bmesh.new()
    full = abs(angle - TAU) < 1e-6
    cols = segs if full else segs + 1
    rings = []
    for (r, z) in profile:
        if r <= axis_eps:
            v = bm.verts.new((0, 0, z))
            rings.append([v] * cols)
        else:
            ring = []
            for k in range(cols):
                a = angle * k / segs
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
            rings.append(ring)
    nring = len(rings) if closed else len(rings) - 1
    for i in range(nring):
        A, B = rings[i], rings[(i + 1) % len(rings)]
        for k in range(segs):
            k2 = (k + 1) % cols
            vs = [A[k], A[k2], B[k2], B[k]]
            uniq = []
            for v in vs:
                if v not in uniq:
                    uniq.append(v)
            if len(uniq) >= 3:
                try:
                    bm.faces.new(uniq)
                except ValueError:
                    pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    if full and (closed or profile[0][0] <= axis_eps):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_obj(name, bm)
    return ob


def sweep(name, path, section, closed_path=False, cap=True, up=(0, 0, 1), twist=0.0, scale_fn=None):
    """Sweep a closed 2D `section` (list of (x,y), CCW) along a 3D `path`.
    scale_fn(t)->float or (sx,sy) scales the section along the path (t in 0..1)."""
    P = [Vector(p) for p in path]
    n = len(P)
    T = []
    for i in range(n):
        if closed_path:
            d = P[(i + 1) % n] - P[i - 1]
        else:
            d = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]
        T.append(d.normalized())
    # parallel transport frames
    upv = Vector(up)
    N0 = T[0].cross(upv)
    if N0.length < 1e-6:
        N0 = T[0].cross(Vector((1, 0, 0)))
    N0.normalize()
    Ns = [N0]
    for i in range(1, n):
        v = T[i - 1].cross(T[i])
        N = Ns[-1].copy()
        if v.length > 1e-8:
            ang = math.asin(max(-1, min(1, v.length)))
            if T[i - 1].dot(T[i]) < 0:
                ang = math.pi - ang
            N.rotate(Matrix.Rotation(ang, 3, v.normalized()))
        Ns.append(N.normalized())
    bm = bmesh.new()
    rings = []
    m = len(section)
    for i in range(n):
        t = i / (n - 1) if n > 1 else 0
        N = Ns[i]
        B = T[i].cross(N).normalized()
        if twist:
            q = Matrix.Rotation(twist * t, 3, T[i])
            N = q @ N
            B = q @ B
        sc = scale_fn(t) if scale_fn else 1.0
        sx, sy = (sc, sc) if not isinstance(sc, (tuple, list)) else sc
        ring = []
        for (x, y) in section:
            ring.append(bm.verts.new(P[i] + N * (x * sx) + B * (y * sy)))
        rings.append(ring)
    last = n if closed_path else n - 1
    for i in range(last):
        A, Bq = rings[i], rings[(i + 1) % n]
        for k in range(m):
            k2 = (k + 1) % m
            bm.faces.new((A[k], A[k2], Bq[k2], Bq[k]))
    if cap and not closed_path:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def box(name, size, loc=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    return mesh_obj(name, bm)


def cylinder(name, r, h, segs=64, loc=(0, 0, 0), axis='Z', r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r,
                          radius2=r if r2 is None else r2, depth=h)
    if axis == 'X':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif axis == 'Y':
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    return mesh_obj(name, bm)


def uvsphere(name, r=1.0, u=64, v=32, loc=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    return mesh_obj(name, bm)


def plane(name, w, h, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Plane in XY facing +Z with UVs 0..1 (u along +X, v along +Y)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new((-w / 2, -h / 2, 0)), bm.verts.new((w / 2, -h / 2, 0)),
          bm.verts.new((w / 2, h / 2, 0)), bm.verts.new((-w / 2, h / 2, 0))]
    f = bm.faces.new(vs)
    for lp, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        lp[uvl].uv = uv
    ob = mesh_obj(name, bm)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def grid_plane(name, outline_w, outline_h, r, seg=8, loc=(0, 0, 0)):
    """Rounded-rect flat panel with UVs 0..1 spanning its bounds (for SCREEN parts)."""
    ob = slab(name, rounded_rect(outline_w, outline_h, r, seg), 0, 0)
    # slab with zero height -> remove bottom duplicate by rebuilding as single face
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, 0)) for x, y in rounded_rect(outline_w, outline_h, r, seg)]
    bm.faces.new(vs)
    bm.to_mesh(ob.data)
    bm.free()
    planar_uv(ob)
    ob.location = loc
    return ob


def planar_uv(ob, axis='Z', bounds=None):
    """Planar projection UVs 0..1 over the object's bounding box (or given bounds)."""
    me = ob.data
    if not me.uv_layers:
        me.uv_layers.new(name='UVMap')
    uvl = me.uv_layers.active.data
    co = np.array([v.co[:] for v in me.vertices])
    ia, ib = {'Z': (0, 1), 'Y': (0, 2), 'X': (1, 2)}[axis]
    if bounds is None:
        amin, amax = co[:, ia].min(), co[:, ia].max()
        bmin, bmax = co[:, ib].min(), co[:, ib].max()
    else:
        amin, amax, bmin, bmax = bounds
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uvl[li].uv = ((co[vi, ia] - amin) / (amax - amin), (co[vi, ib] - bmin) / (bmax - bmin))


def cyl_uv(ob, zmin=None, zmax=None):
    """Cylindrical UV around Z: u = angle, v = height."""
    me = ob.data
    if not me.uv_layers:
        me.uv_layers.new(name='UVMap')
    uvl = me.uv_layers.active.data
    co = np.array([v.co[:] for v in me.vertices])
    zmin = co[:, 2].min() if zmin is None else zmin
    zmax = co[:, 2].max() if zmax is None else zmax
    for poly in me.polygons:
        us = []
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            us.append((math.atan2(co[vi, 1], co[vi, 0]) / TAU) % 1.0)
        # fix seam
        if max(us) - min(us) > 0.5:
            us = [u + 1.0 if u < 0.5 else u for u in us]
        for li, u in zip(poly.loop_indices, us):
            vi = me.loops[li].vertex_index
            uvl[li].uv = (u, (co[vi, 2] - zmin) / (zmax - zmin))


def strip_uv(ob):
    me = ob.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])


# --------------------------------------------------------------------------- modifiers
def smooth(ob, flat=False):
    me = ob.data
    for p in me.polygons:
        p.use_smooth = not flat
    return ob


def smooth_by_angle(ob, angle=35):
    """Smooth shading + sharp edges by angle (replacement for legacy auto-smooth)."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(angle)
    for e in bm.edges:
        if len(e.link_faces) == 2:
            e.smooth = e.calc_face_angle(0) < lim
        else:
            e.smooth = True
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    return ob


def bevel(ob, width=0.002, segs=3, angle=30, harden=True, profile=0.6, clamp=True, weighted=True, limit='ANGLE'):
    smooth(ob)
    m = ob.modifiers.new('Bevel', 'BEVEL')
    m.width = width
    m.segments = segs
    m.limit_method = limit
    m.angle_limit = math.radians(angle)
    m.profile = profile
    m.harden_normals = harden
    m.use_clamp_overlap = clamp
    m.miter_outer = 'MITER_ARC'
    if weighted:
        w = ob.modifiers.new('WeightedNormal', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
        w.mode = 'FACE_AREA'
    return m


def subsurf(ob, levels=2, crease_edges=None):
    smooth(ob)
    m = ob.modifiers.new('Subsurf', 'SUBSURF')
    m.levels = levels
    m.render_levels = levels
    m.quality = 3
    return m


def solidify(ob, thickness, offset=-1):
    m = ob.modifiers.new('Solidify', 'SOLIDIFY')
    m.thickness = thickness
    m.offset = offset
    m.use_even_offset = True
    return m


def boolean(ob, cutter, op='DIFFERENCE', apply=True):
    m = ob.modifiers.new('Bool', 'BOOLEAN')
    m.operation = op
    m.object = cutter
    m.solver = 'EXACT'
    if apply:
        apply_mods(ob)
        bpy.data.objects.remove(cutter, do_unlink=True)
    return m


def apply_mods(ob):
    update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    me.name = old.name
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return ob


def join(objs, name=None):
    """Join meshes into the first one (materials preserved)."""
    objs = [o for o in objs if o is not None]
    base = objs[0]
    for o in objs:
        if o.modifiers:
            apply_mods(o)
    bm = bmesh.new()
    mats = []
    for o in objs:
        me = o.data.copy()
        me.transform(base.matrix_world.inverted() @ o.matrix_world)
        # remap material indices
        local = []
        for m in o.data.materials:
            if m not in mats:
                mats.append(m)
            local.append(mats.index(m))
        for p in me.polygons:
            if local:
                p.material_index = local[p.material_index] if p.material_index < len(local) else 0
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    newme = bpy.data.meshes.new(name or base.name)
    bm.to_mesh(newme)
    bm.free()
    for m in mats:
        newme.materials.append(m)
    old = base.data
    base.data = newme
    if old.users == 0:
        bpy.data.meshes.remove(old)
    for o in objs[1:]:
        bpy.data.objects.remove(o, do_unlink=True)
    if name:
        base.name = name
        newme.name = name
    return base


def apply_scale(ob):
    ob.data.transform(Matrix.Diagonal((*ob.scale, 1.0)))
    ob.scale = (1, 1, 1)
    return ob


def apply_rot_loc(ob):
    ob.data.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)
    return ob


def set_origin(ob, point):
    """Move the object origin to world `point` without moving geometry."""
    point = Vector(point)
    update()
    kids = [(c, c.matrix_world.copy()) for c in ob.children]
    mw = ob.matrix_world.copy()
    local = mw.inverted() @ point
    if ob.type == 'MESH':
        ob.data.transform(Matrix.Translation(-local))
    ob.matrix_world = mw @ Matrix.Translation(local)
    update()
    for c, cw in kids:
        c.matrix_world = cw
    update()
    return ob


def displace_verts(ob, fn):
    """fn(np.ndarray Nx3) -> Nx3 new coordinates (object space)."""
    me = ob.data
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    co = fn(co.reshape(-1, 3))
    me.vertices.foreach_set('co', np.asarray(co, dtype=float).ravel())
    me.update()


def noise3(p, scale=1.0, seed=0, octaves=3):
    """Cheap smooth value noise via sum of sines (deterministic)."""
    rng = np.random.default_rng(seed)
    out = np.zeros(len(p))
    amp = 1.0
    for o in range(octaves):
        for _ in range(3):
            d = rng.normal(size=3)
            d /= np.linalg.norm(d)
            ph = rng.uniform(0, TAU)
            out += amp * np.sin((p @ d) * scale * (2 ** o) + ph)
        amp *= 0.5
    return out / 3.0


# --------------------------------------------------------------------------- normalise / export
def all_desc(roots):
    out = []
    for r in roots:
        out.append(r)
        out.extend(all_desc(list(r.children)))
    return out


def world_bounds(objs):
    update()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        if o.type != 'MESH':
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        mw = o.matrix_world
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        M = np.array(mw)
        co = co @ M[:3, :3].T + M[:3, 3]
        pts.append(co)
        ev.to_mesh_clear()
    P = np.vstack(pts)
    return P.min(0), P.max(0), P


def normalize(objs, radius=0.95, center=None):
    """Uniformly scale + recenter a whole model so it sits inside a sphere of
    `radius` around the origin (bbox center -> origin). Bakes the scale into
    mesh data and object locations; rotations and pivots are preserved."""
    objs = all_desc([o for o in objs if o.parent is None])
    lo, hi, P = world_bounds(objs)
    c = (lo + hi) / 2 if center is None else np.array(center)
    r = np.linalg.norm(P - c, axis=1).max()
    s = radius / r
    targets = {}
    for o in objs:
        M = o.matrix_world.copy()
        loc, rot, sca = M.decompose()
        newloc = (Vector(loc) - Vector(c)) * s
        targets[o] = Matrix.LocRotScale(newloc, rot, sca)
    done = set()
    for o in objs:
        if o.type == 'MESH' and o.data not in done:
            o.data.transform(Matrix.Scale(s, 4))
            done.add(o.data)
        elif o.type == 'EMPTY':
            o.empty_display_size *= s
        for md in o.modifiers:
            if md.type == 'BEVEL':
                md.width *= s
            elif md.type == 'SOLIDIFY':
                md.thickness *= s
    for o in objs:  # parents first (all_desc order)
        o.matrix_world = targets[o]
        update()
    return s


def tri_count(objs):
    update()
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in objs:
        if o.type != 'MESH':
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        ev.to_mesh_clear()
    return n


def export_glb(roots, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    objs = all_desc([o for o in roots if o.parent is None])
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True, export_apply=True,
        export_yup=True, export_cameras=False, export_lights=False, export_extras=False,
        export_texcoords=True, export_normals=True, export_tangents=False,
        export_materials='EXPORT', export_image_format='AUTO', export_animations=False,
        export_draco_mesh_compression_enable=False, export_vertex_color='NONE',
        export_attributes=False)
    size = os.path.getsize(path)
    tris = tri_count(objs)
    mats = sorted({m.name for o in objs if o.type == 'MESH' for m in o.data.materials if m})
    nodes = [o.name for o in objs]
    info = dict(path=path, size=size, tris=tris, materials=mats, nodes=nodes)
    print('[oz3d] EXPORT', os.path.basename(path), f'{size/1024:.0f} KB', f'{tris} tris', nodes, mats)
    return info


# --------------------------------------------------------------------------- preview stage
def _world(strength=1.0, top=(0.10, 0.10, 0.11), bottom=(0.01, 0.01, 0.012)):
    w = bpy.data.worlds.new('studio') if not bpy.data.worlds else bpy.data.worlds[0]
    bpy.context.scene.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.2
    mr.inputs['From Max'].default_value = 0.8
    ramp = nt.nodes.new('ShaderNodeMix')
    ramp.data_type = 'RGBA'
    ramp.inputs['A'].default_value = (*bottom, 1)
    ramp.inputs['B'].default_value = (*top, 1)
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Factor'])
    nt.links.new(ramp.outputs['Result'], bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
    return w


def area_light(name, loc, target, energy, size=1.0, size_y=None, color=(1, 1, 1), spread=180):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    if size_y:
        ld.shape = 'RECTANGLE'
        ld.size = size
        ld.size_y = size_y
    else:
        ld.shape = 'DISK'
        ld.size = size
    try:
        ld.spread = math.radians(spread)
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def look_at(ob, target):
    d = Vector(target) - Vector(ob.location)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def camera(loc, target, lens=70, dof=None, fstop=2.8, sensor=36):
    cd = bpy.data.cameras.new('cam')
    cd.lens = lens
    cd.sensor_width = sensor
    ob = bpy.data.objects.new('cam', cd)
    link(ob)
    ob.location = loc
    look_at(ob, target)
    bpy.context.scene.camera = ob
    if dof is not None:
        cd.dof.use_dof = True
        cd.dof.focus_distance = dof
        cd.dof.aperture_fstop = fstop
    return ob


def backdrop(color=(0.025, 0.025, 0.028), z=-1.0, size=30, rough=0.55, name='backdrop'):
    """Cyclorama: floor that curves up into a back wall."""
    prof = [(-size, z), (6, z), (9, z + 3), (9, z + size)]
    prof = fillet(prof, 4.0, seg=24)
    bm = bmesh.new()
    rows = []
    for x in (-size, size):
        rows.append([bm.verts.new((x, -py if False else py, pz)) for (py, pz) in prof])
    for i in range(len(prof) - 1):
        bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    ob = mesh_obj(name, bm)
    smooth(ob)
    m = mat('__backdrop', color, 0.0, rough)
    assign(ob, m)
    bmesh.ops.recalc_face_normals
    return ob


def render_setup(res=(900, 900), samples=64, look='AgX - Medium High Contrast', exposure=0.0):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 10
    s.cycles.glossy_bounces = 6
    s.cycles.transmission_bounces = 10
    s.cycles.transparent_max_bounces = 12
    s.cycles.caustics_reflective = True
    s.cycles.caustics_refractive = True
    s.cycles.blur_glossy = 0.5
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.render.film_transparent = False
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = look
    except Exception:
        pass
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'


def preview(roots, name, samples=64, res=900, elev=18, azim=-35, lens=85, margin=1.12, target_offset=(0, 0, 0),
            bg=(0.022, 0.022, 0.025), key=1.0):
    """Studio 3-point product shot of the (already normalised) model."""
    objs = all_desc([o for o in roots if o.parent is None])
    lo, hi, P = world_bounds(objs)
    c = Vector(((lo + hi) / 2).tolist()) + Vector(target_offset)
    r = float(np.linalg.norm(P - np.array(c[:]), axis=1).max())
    _world(1.0)
    backdrop(color=bg, z=float(lo[2]) - 0.001)
    fov = 2 * math.atan(18 / lens)
    dist = r / math.sin(fov / 2) * margin
    e, a = math.radians(elev), math.radians(azim)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam = camera(c + d * dist, c, lens=lens)
    # key (front-left, large softbox), fill (front-right), rim (back), top
    area_light('key', c + Vector((-2.6, -2.4, 2.2)) * 1.0, c, 420 * key, size=2.2, size_y=1.6, color=(1.0, 0.97, 0.93))
    area_light('fill', c + Vector((3.0, -1.6, 0.6)), c, 90 * key, size=2.5, size_y=2.5, color=(0.92, 0.95, 1.0))
    area_light('rim', c + Vector((1.2, 3.0, 2.4)), c, 520 * key, size=1.2, size_y=3.0, color=(1.0, 1.0, 1.0))
    area_light('top', c + Vector((0, 0.3, 3.6)), c, 120 * key, size=3.0, size_y=1.0)
    render_setup((res, res), samples)
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    path = os.path.join(PREVIEW_DIR, f'{name}.png')
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('[oz3d] PREVIEW', path)
    return path


def bbox_center(ob):
    update()
    lo, hi, _ = world_bounds([ob])
    return Vector(((lo + hi) / 2).tolist())


def origin_to_center(ob):
    return set_origin(ob, bbox_center(ob))


def bake_rotation(ob):
    """Bake the object's rotation into its mesh, keeping children in place."""
    update()
    kids = [(c, c.matrix_world.copy()) for c in ob.children]
    R = ob.matrix_basis.to_3x3().normalized().to_4x4()
    if ob.type == 'MESH':
        ob.data.transform(R)
    ob.rotation_euler = (0, 0, 0)
    update()
    for c, cw in kids:
        c.matrix_world = cw
    update()
    return ob


def offset_outline(pts, d):
    """Offset a closed CCW 2D outline outwards by d."""
    P = np.array(pts, dtype=float)
    n = len(P)
    out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        t = (c - a)
        t /= (np.linalg.norm(t) + 1e-12)
        nrm = np.array([t[1], -t[0]])
        out.append(tuple(b + nrm * d))
    return out
