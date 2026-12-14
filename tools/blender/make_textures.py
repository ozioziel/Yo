"""
Generate the small baked textures used by the Blender models.
Run with the system Python (needs numpy + Pillow):

    python tools/blender/make_textures.py

Outputs go to tools/blender/textures/ (committed so the Blender build only needs
Blender itself).
"""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'textures')
os.makedirs(OUT, exist_ok=True)
FONTS = 'C:/Windows/Fonts'
rng = np.random.default_rng(7)


def font(name, size):
    for cand in (name, 'georgia.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(os.path.join(FONTS, cand), size)
        except Exception:
            continue
    return ImageFont.load_default()


def smooth_noise(h, w, scale, seed=0, octaves=4, tile=True):
    r = np.random.default_rng(seed)
    out = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gh, gw = max(2, int(h / scale * 2 ** o)), max(2, int(w / scale * 2 ** o))
        g = r.random((gh, gw))
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += amp * (np.asarray(img) / 255.0)
        tot += amp
        amp *= 0.5
    return out / tot


def save(arr, name, quality=90):
    arr = np.clip(arr, 0, 1)
    img = Image.fromarray((arr * 255).astype(np.uint8))
    p = os.path.join(OUT, name)
    if name.endswith('.jpg'):
        img.save(p, quality=quality)
    else:
        img.save(p)
    print('wrote', p)


def srgb(c):
    return np.array(c, dtype=float)


# ---------------------------------------------------------------- coffee bean
def bean():
    S = 512
    n = smooth_noise(S, S, 64, seed=1)
    n2 = smooth_noise(S, S, 12, seed=2, octaves=3)
    base = srgb((0.30, 0.17, 0.10))
    dark = srgb((0.16, 0.085, 0.05))
    t = np.clip((n - 0.35) * 1.8, 0, 1)[..., None]
    col = dark * (1 - t) + base * t
    col *= (0.9 + 0.2 * n2[..., None])
    # silverskin remnant inside the crease (u ~ 0)
    u = np.linspace(0, 1, S)[None, :, None]
    jitter = smooth_noise(S, S, 20, seed=3)[..., None] * 0.035
    skin = np.clip(1 - (u - jitter * 0.4) / 0.03, 0, 1) ** 1.5
    skin_col = srgb((0.72, 0.55, 0.36)) * (0.8 + 0.3 * n2[..., None])
    col = col * (1 - skin * 0.85) + skin_col * skin * 0.85
    save(col, 'bean_albedo.jpg')


def crema():
    S = 1024
    y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1
    r = np.sqrt(x * x + y * y)
    n = smooth_noise(S, S, 140, seed=11)
    fine = smooth_noise(S, S, 10, seed=12, octaves=2)
    # golden crema with tiger striping, darker towards the rim
    gold = srgb((0.50, 0.28, 0.10))
    hazel = srgb((0.30, 0.14, 0.045))
    light = srgb((0.66, 0.45, 0.24))
    ang = np.arctan2(y, x)
    swirl = 0.5 + 0.5 * np.sin(ang * 3 + r * 9 + n * 6)
    t = np.clip(swirl * 0.7 + n * 0.5 - 0.2, 0, 1)[..., None]
    col = hazel * (1 - t) + gold * t
    hl = np.clip((fine - 0.6) * 3, 0, 1)[..., None] * 0.35
    col = col * (1 - hl) + light * hl
    rim = np.clip((r - 0.78) / 0.22, 0, 1)[..., None]
    col = col * (1 - rim * 0.55) + srgb((0.17, 0.08, 0.03)) * rim * 0.55
    save(col, 'crema.jpg')



# ---------------------------------------------------------------- screens
CODE = """import { Canvas } from '@react-three/fiber'
import { useScroll } from './motion'

export function Studio({ projects }) {
  const scroll = useScroll()
  const scene = useMemo(() => buildScene(projects), [projects])

  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 35 }}>
      <Environment preset="studio" />
      {scene.items.map((item, i) => (
        <Product key={item.id}
          model={item.glb}
          offset={i * 0.18}
          progress={scroll.progress}
        />
      ))}
      <PostFX bloom={0.6} grain={0.04} />
    </Canvas>
  )
}

async function deploy(env) {
  const build = await vite.build({ mode: env })
  return edge.publish(build, { region: 'auto' })
}"""


def screen_code(w=1280, h=800, name='screen_code.jpg'):
    img = Image.new('RGB', (w, h), (13, 15, 22))
    d = ImageDraw.Draw(img)
    # window chrome
    d.rectangle([0, 0, w, 44], fill=(22, 25, 34))
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse([18 + i * 26, 15, 32 + i * 26, 29], fill=c)
    d.rectangle([0, 44, 220, h], fill=(17, 19, 27))
    f = font('consola.ttf', 21)
    fs = font('segoeui.ttf', 19)
    for i, t in enumerate(['src', '  components', '  scenes', '    Studio.tsx', '    Product.tsx', '  lib', '    motion.ts', 'public', '  models', 'package.json']):
        col = (220, 225, 235) if 'Studio' in t else (120, 128, 145)
        if 'Studio' in t:
            d.rectangle([0, 66 + i * 30 - 4, 220, 66 + i * 30 + 24], fill=(30, 36, 52))
        d.text((20, 66 + i * 30), t, font=fs, fill=col)
    d.rectangle([220, 44, 520, 84], fill=(13, 15, 22))
    d.text((240, 53), 'Studio.tsx', font=fs, fill=(230, 232, 240))
    kw = {'import', 'from', 'export', 'function', 'const', 'return', 'async', 'await'}
    y = 100
    for ln, line in enumerate(CODE.split('\n')):
        d.text((236, y), f'{ln+1:>2}', font=f, fill=(70, 76, 92))
        x = 290
        for tok in __import__('re').split(r'(\s+|[{}()\[\],.=<>/]+)', line):
            if not tok:
                continue
            if tok in kw:
                c = (199, 146, 234)
            elif tok.startswith("'") or tok.startswith('"') or tok.endswith("'"):
                c = (195, 232, 141)
            elif tok[:1].isupper():
                c = (130, 170, 255)
            elif tok.strip() and tok.strip()[0] in '{}()[],.=<>/':
                c = (137, 221, 255)
            elif tok.replace('.', '').isdigit():
                c = (247, 140, 108)
            else:
                c = (210, 214, 224)
            d.text((x, y), tok, font=f, fill=c)
            x += d.textlength(tok, font=f)
        y += 29
    # cursor + subtle vignette
    d.rectangle([290, y - 29 + 3, 292, y - 4], fill=(255, 204, 0))
    arr = np.asarray(img).astype(float) / 255
    yy, xx = np.mgrid[0:h, 0:w]
    v = 1 - 0.25 * (((xx / w - 0.5) ** 2 + (yy / h - 0.5) ** 2) * 2)
    save(arr * v[..., None], name, quality=88)


def screen_ui(w=1024, h=640, name='screen_ui.jpg', accent=(255, 196, 0), dark=True, seed=0):
    """Generic dashboard UI (cards + chart) used as default SCREEN fallback."""
    r = np.random.default_rng(seed)
    bg = (12, 14, 20) if dark else (244, 245, 248)
    card = (22, 26, 36) if dark else (255, 255, 255)
    txt = (225, 228, 236) if dark else (30, 34, 44)
    mut = (110, 118, 135) if dark else (140, 146, 160)
    img = Image.new('RGB', (w, h), bg)
    d = ImageDraw.Draw(img)
    fb = font('segoeuib.ttf', 30)
    fs = font('segoeui.ttf', 18)
    d.rectangle([0, 0, 180, h], fill=card)
    d.ellipse([28, 30, 60, 62], fill=accent)
    for i in range(6):
        d.rounded_rectangle([24, 110 + i * 52, 156, 140 + i * 52], 8, fill=(34, 40, 54) if (dark and i == 0) else card)
        d.rectangle([40, 121 + i * 52, 120, 129 + i * 52], fill=mut)
    d.text((210, 34), 'Overview', font=fb, fill=txt)
    for i in range(3):
        x0 = 210 + i * 268
        d.rounded_rectangle([x0, 96, x0 + 248, 200], 14, fill=card)
        d.text((x0 + 20, 112), ['Revenue', 'Orders', 'Clients'][i], font=fs, fill=mut)
        d.text((x0 + 20, 140), ['$48.2k', '1,284', '312'][i], font=fb, fill=txt)
        d.rounded_rectangle([x0 + 170, 150, x0 + 228, 176], 13, fill=(accent if i == 0 else (40, 160, 110)))
    d.rounded_rectangle([210, 222, 994, 470], 14, fill=card)
    pts = []
    vals = np.cumsum(r.normal(0.6, 2.2, 30)) + 20
    vals = (vals - vals.min()) / (vals.max() - vals.min())
    for i, v in enumerate(vals):
        pts.append((240 + i * 25.5, 440 - v * 170))
    d.line(pts, fill=accent, width=4)
    for i in range(30):
        x = 240 + i * 25.5
        d.rectangle([x - 6, 440 - vals[i] * 60 - 10, x + 6, 440], fill=(40, 46, 62) if dark else (226, 230, 238))
    d.line(pts, fill=accent, width=4)
    for j in range(4):
        y0 = 492 + j * 36
        d.rounded_rectangle([210, y0, 994, y0 + 28], 8, fill=card)
        d.rectangle([230, y0 + 10, 330 + r.integers(0, 120), y0 + 18], fill=mut)
        d.rectangle([700, y0 + 10, 760, y0 + 18], fill=accent if j % 2 == 0 else mut)
    arr = np.asarray(img).astype(float) / 255
    save(arr, name, quality=88)


# ---------------------------------------------------------------- clapperboard
def clapper_label(w=1024, h=872, name='clapper_label.jpg'):
    img = Image.new('RGB', (w, h), (10, 10, 12))
    d = ImageDraw.Draw(img)
    white = (236, 236, 232)
    fb = font('bahnschrift.ttf', 54)
    fl = font('bahnschrift.ttf', 30)
    fv = font('segoeprb.ttf', 64)
    lw = 5
    d.rectangle([14, 14, w - 14, h - 14], outline=white, width=lw)
    rows = [0.0, 0.16, 0.42, 0.62, 0.81, 1.0]
    ys = [14 + (h - 28) * r for r in rows]
    for y in ys[1:-1]:
        d.line([14, y, w - 14, y], fill=white, width=lw)
    d.text((w / 2, (ys[0] + ys[1]) / 2), 'OZIEL  STUDIO', font=fb, fill=white, anchor='mm')
    # roll / scene / take
    cols = [14, 14 + (w - 28) * 0.3, 14 + (w - 28) * 0.7, w - 14]
    for x in cols[1:-1]:
        d.line([x, ys[1], x, ys[2]], fill=white, width=lw)
    for (lbl, val), (x0, x1) in zip((('ROLL', 'A07'), ('SCENE', '12'), ('TAKE', '3')), zip(cols[:-1], cols[1:])):
        d.text((x0 + 20, ys[1] + 14), lbl, font=fl, fill=white)
        d.text(((x0 + x1) / 2, (ys[1] + ys[2]) / 2 + 18), val, font=fv, fill=white, anchor='mm')
    for (lbl, val), (y0, y1) in zip((('PROD.', 'PORTFOLIO'), ('DIRECTOR', 'O. RAMOS'), ('CAMERA', 'A  ·  35mm')), zip(ys[2:-1], ys[3:])):
        d.text((34, y0 + 14), lbl, font=fl, fill=white)
        d.text((w / 2 + 60, (y0 + y1) / 2 + 6), val, font=fv, fill=white, anchor='mm')
    # chalk-ish grain
    arr = np.asarray(img).astype(float) / 255
    g = smooth_noise(h, w, 3, seed=21, octaves=2)
    arr = arr * (0.9 + 0.12 * g[..., None])
    save(arr, name)


def clapper_stripes(w=1024, h=160, name='clapper_stripes.png', flip=False):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    k = (x + (y if not flip else -y)) / (w / 7.5)
    band = (np.floor(k) % 2 == 0)
    col = np.where(band[..., None], np.array([0.93, 0.93, 0.9]), np.array([0.03, 0.03, 0.035]))
    save(col, name)


# ---------------------------------------------------------------- skincare
def serum_label(w=2048, h=360, name='serum_label.jpg'):
    """Wraps 360 deg around the bottle; the front of the bottle is u=0.75."""
    bg = np.array([0.93, 0.91, 0.88])
    arr = np.ones((h, w, 3)) * bg
    g = smooth_noise(h, w, 2, seed=31, octaves=2)
    arr *= (0.97 + 0.04 * g[..., None])
    img = Image.fromarray((arr * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    ink = (40, 34, 30)
    gold = (168, 128, 78)
    cx = int(w * 0.75)
    fb = font('georgia.ttf', 96)
    fi = font('georgiai.ttf', 34)
    fs = font('bahnschrift.ttf', 24)
    d.text((cx, 120), 'AURÉA', font=fb, fill=ink, anchor='mm')
    d.line([cx - 120, 190, cx + 120, 190], fill=gold, width=3)
    d.text((cx, 228), 'Sérum facial iluminador', font=fi, fill=ink, anchor='mm')
    d.text((cx, 286), 'VITAMINA C 15%  ·  ÁCIDO HIALURÓNICO', font=fs, fill=(95, 86, 78), anchor='mm')
    d.text((cx, 322), '30 ml  ·  1.0 fl oz', font=fs, fill=(95, 86, 78), anchor='mm')
    # back side small print
    bx = int(w * 0.25)
    small = font('segoeui.ttf', 22)
    for i, t in enumerate(['Aplicar 3–4 gotas sobre el rostro limpio,', 'mañana y noche. Evitar el contorno de ojos.',
                           'Ingredientes: Aqua, Ascorbyl Glucoside, Sodium', 'Hyaluronate, Glycerin, Niacinamide, Tocopherol.']):
        d.text((bx, 110 + i * 36), t, font=small, fill=(110, 100, 92), anchor='mm')
    d.rectangle([0, 0, w, 6], fill=gold)
    d.rectangle([0, h - 6, w, h], fill=gold)
    save(np.asarray(img) / 255.0, name)


# ---------------------------------------------------------------- restaurant
def sear(S=1024, name='sear.jpg'):
    n = smooth_noise(S, S, 90, seed=41)
    m = smooth_noise(S, S, 18, seed=42, octaves=3)
    f = smooth_noise(S, S, 4, seed=43, octaves=2)
    dark = srgb((0.07, 0.03, 0.015))
    brown = srgb((0.30, 0.13, 0.05))
    caramel = srgb((0.48, 0.24, 0.09))
    t = np.clip((n * 0.6 + m * 0.6 - 0.35), 0, 1)[..., None]
    col = dark * (1 - t) + brown * t
    hl = np.clip((m - 0.55) * 3, 0, 1)[..., None]
    col = col * (1 - hl * 0.6) + caramel * hl * 0.6
    char = np.clip((0.32 - f) * 6, 0, 1)[..., None]
    col = col * (1 - char * 0.7) + np.array([0.02, 0.012, 0.008]) * char * 0.7
    # pan sear lines (subtle)
    y, x = np.mgrid[0:S, 0:S] / S
    lines = (np.abs(((x + y * 0.35) * 7) % 1 - 0.5) < 0.06).astype(float)[..., None] * 0.5
    col = col * (1 - lines * 0.55)
    save(col, name)


def screen_ui_phone(w=590, h=1280, name='screen_ui_phone.jpg'):
    img = Image.new('RGB', (w, h), (10, 12, 18))
    d = ImageDraw.Draw(img)
    acc = (159, 182, 255)
    fb = font('segoeuib.ttf', 44)
    fm = font('segoeui.ttf', 26)
    fs = font('segoeui.ttf', 22)
    d.text((40, 40), '9:41', font=fs, fill=(230, 232, 240))
    d.rounded_rectangle([w / 2 - 70, 28, w / 2 + 70, 70], 21, fill=(0, 0, 0))
    d.text((40, 120), 'Hola, Oziel', font=fb, fill=(235, 238, 245))
    d.text((40, 178), 'Tus proyectos de hoy', font=fm, fill=(120, 128, 145))
    d.rounded_rectangle([32, 240, w - 32, 560], 34, fill=acc)
    d.text((64, 276), 'Entrega', font=fm, fill=(20, 24, 40))
    d.text((64, 314), 'App TilcaGo', font=fb, fill=(10, 12, 24))
    for i in range(12):
        hh = 40 + (i * 37) % 120
        d.rounded_rectangle([64 + i * 38, 520 - hh, 88 + i * 38, 520], 8, fill=(30, 40, 80))
    for j in range(4):
        y0 = 600 + j * 140
        d.rounded_rectangle([32, y0, w - 32, y0 + 120], 28, fill=(22, 26, 36))
        d.ellipse([56, y0 + 26, 124, y0 + 94], fill=[(255, 196, 0), (64, 200, 140), acc, (255, 120, 120)][j])
        d.text((148, y0 + 28), ['Diseño UI', 'Backend API', 'Escena 3D', 'Video reel'][j], font=fm, fill=(230, 232, 240))
        d.text((148, y0 + 66), ['3 tareas', '5 tareas', '2 tareas', '1 tarea'][j], font=fs, fill=(120, 128, 145))
    d.rounded_rectangle([w / 2 - 90, h - 30, w / 2 + 90, h - 22], 4, fill=(230, 232, 240))
    save(np.asarray(img) / 255.0, name, quality=88)


# ---------------------------------------------------------------- AI orb / penguin / ERP
def screen_face(w=1024, h=512, name='screen_face.jpg'):
    img = Image.new('RGB', (w, h), (2, 3, 6))
    glow = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(glow)
    for cx in (w * 0.36, w * 0.64):
        d.rounded_rectangle([cx - 46, h * 0.34, cx + 46, h * 0.64], 40, fill=255)
    d.arc([w * 0.44, h * 0.56, w * 0.56, h * 0.76], 20, 160, fill=200, width=12)
    blur = glow.filter(ImageFilter.GaussianBlur(18))
    acc = np.array([159, 182, 255]) / 255.0
    g = np.asarray(glow) / 255.0
    b = np.asarray(blur) / 255.0
    arr = np.asarray(img) / 255.0 + acc * (b[..., None] * 0.55) + (acc * 0.4 + 0.6) * g[..., None]
    save(arr, name, quality=90)


def penguin_body(w=2048, h=1024, name='penguin_body.png'):
    u = (np.arange(w) + 0.5) / w
    v = 1 - (np.arange(h) + 0.5) / h          # image row 0 = top = v 1
    U, V = np.meshgrid(u, v)
    def ell(cu, cv, du, dv, p=2.0):
        return (np.abs((U - cu) / du) ** p + np.abs((V - cv) / dv) ** p)
    belly = ell(0.75, 0.36, 0.165, 0.36, 2.2)
    eyes = np.minimum(ell(0.815, 0.855, 0.042, 0.05), ell(0.685, 0.855, 0.042, 0.05))
    m = np.minimum(belly, eyes)
    # soft anti-aliased edge
    edge = 0.025
    white = np.clip((1 + edge - m) / (2 * edge), 0, 1)
    black = np.array([0.018, 0.02, 0.026])
    wh = np.array([0.93, 0.93, 0.92])
    col = black * (1 - white[..., None]) + wh * white[..., None]
    save(col, name)


def erp_tables(w=1024, h=640, name='erp_1.jpg'):
    img = Image.new('RGB', (w, h), (12, 14, 20))
    d = ImageDraw.Draw(img)
    acc = (159, 182, 255)
    fb = font('segoeuib.ttf', 30)
    fs = font('segoeui.ttf', 20)
    d.text((36, 28), 'Pipeline CRM', font=fb, fill=(230, 232, 240))
    cols = ['Prospecto', 'Propuesta', 'Negociación', 'Cerrado']
    for i, c in enumerate(cols):
        x0 = 36 + i * 244
        d.text((x0, 92), c, font=fs, fill=(120, 128, 145))
        for j in range(4 - (i % 2)):
            y0 = 130 + j * 118
            d.rounded_rectangle([x0, y0, x0 + 228, y0 + 104], 14, fill=(24, 28, 40))
            d.rectangle([x0 + 18, y0 + 22, x0 + 160, y0 + 32], fill=(210, 214, 224))
            d.rectangle([x0 + 18, y0 + 46, x0 + 120, y0 + 54], fill=(100, 108, 125))
            d.rounded_rectangle([x0 + 18, y0 + 70, x0 + 90, y0 + 88], 9, fill=acc if (i + j) % 3 == 0 else (52, 170, 120))
    save(np.asarray(img) / 255.0, name, quality=88)


def erp_kpi(w=768, h=512, name='erp_2.jpg'):
    img = Image.new('RGB', (w, h), (12, 14, 20))
    d = ImageDraw.Draw(img)
    acc = (159, 182, 255)
    fb = font('segoeuib.ttf', 64)
    fs = font('segoeui.ttf', 24)
    d.text((40, 36), 'Inventario', font=fs, fill=(120, 128, 145))
    d.text((40, 76), '92%', font=fb, fill=(235, 238, 245))
    d.text((40, 160), '+4.1% vs. mes anterior', font=fs, fill=(80, 200, 140))
    cx, cy, r = 560, 256, 150
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(34, 40, 56), width=34)
    d.arc([cx - r, cy - r, cx + r, cy + r], -90, -90 + 331, fill=acc, width=34)
    for i in range(6):
        hh = 40 + (i * 53) % 140
        d.rounded_rectangle([40 + i * 52, 460 - hh, 74 + i * 52, 460], 8, fill=acc if i == 5 else (40, 46, 64))
    save(np.asarray(img) / 255.0, name, quality=88)


def erp_main():
    screen_ui(1024, 640, 'erp_0.jpg', accent=(159, 182, 255), seed=3)


def lin2srgb(c):
    c = np.clip(np.array(c, dtype=float), 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def normal_from_height(hgt, strength=2.0):
    gy, gx = np.gradient(hgt)
    n = np.stack([-gx * strength, gy * strength, np.ones_like(hgt)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


# ---------------------------------------------------------------- music
def spruce(w=808, h=1024, name='spruce.jpg'):
    x = np.arange(w)[None, :] / w
    y = np.arange(h)[:, None] / h
    n = smooth_noise(h, w, 60, seed=51)
    warp = smooth_noise(h, w, 200, seed=52) * 0.02
    grain = 0.5 + 0.5 * np.sin((x + warp) * 2 * np.pi * 95 + n * 3)
    grain = grain ** 6
    base = np.array([0.86, 0.69, 0.46])
    col = base * (1 - 0.16 * grain[..., None]) * (0.95 + 0.08 * n[..., None])
    img = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    cx, cy = 0.5 * w, (1 - 0.673) * h
    pxmm = w / 410.0
    for r0, r1, c in ((52, 54, (20, 16, 14)), (55, 62, (60, 44, 32)), (56.5, 60.5, (140, 170, 160)), (63, 64.5, (20, 16, 14)), (66, 67, (235, 225, 205))):
        d.ellipse([cx - r1 * pxmm, cy - r1 * pxmm, cx + r1 * pxmm, cy + r1 * pxmm], outline=c, width=max(1, int((r1 - r0) * pxmm)))
    # tortoise pickguard below-right of the soundhole
    # teardrop pickguard hugging the rosette (lower-right)
    pts = []
    for t in np.linspace(0, 1, 60):
        a = np.radians(-10 + 120 * t)
        rr = 72 + 50 * np.sin(np.pi * t) ** 1.5
        pts.append((cx + np.cos(a) * rr * pxmm, cy + np.sin(a) * rr * pxmm))
    for t in np.linspace(1, 0, 30):
        a = np.radians(-10 + 120 * t)
        pts.append((cx + np.cos(a) * 69 * pxmm, cy + np.sin(a) * 69 * pxmm))
    d.polygon(pts, fill=(52, 26, 14))
    arr = np.asarray(img) / 255.0
    save(arr, name)


def rosewood(w=1024, h=1024, name='rosewood.jpg'):
    n = smooth_noise(h, w, 80, seed=61)
    x = np.arange(w)[None, :] / w
    grain = 0.5 + 0.5 * np.sin((x + n * 0.04) * 2 * np.pi * 70)
    base = np.array([0.30, 0.15, 0.08])
    dark = np.array([0.12, 0.055, 0.03])
    t = (grain ** 3 * 0.7 + n * 0.3)[..., None]
    save(base * (1 - t) + dark * t, name)


def vinyl_grooves_n(S=1024, name='vinyl_grooves_n.jpg'):
    y, x = (np.mgrid[0:S, 0:S] + 0.5) / S * 2 - 1
    r = np.sqrt(x * x + y * y) * 150  # mm
    hgt = np.sin(r * 2 * np.pi / 1.6) * 0.5
    playing = (r > 58) & (r < 146.5)
    for g in (60, 74, 88, 104, 120, 138):
        playing &= np.abs(r - g) > 0.9
    hgt = hgt * playing
    n = normal_from_height(hgt, 0.9)
    save(n, name)


def vinyl_label(S=1024, name='vinyl_label.png'):
    img = Image.new('RGB', (S, S), (4, 4, 5))
    d = ImageDraw.Draw(img)
    c = S / 2
    rl = 51 / 150 * c
    d.ellipse([c - rl, c - rl, c + rl, c + rl], fill=(236, 104, 34))
    d.ellipse([c - rl * 0.93, c - rl * 0.93, c + rl * 0.93, c + rl * 0.93], outline=(30, 20, 18), width=2)
    f1 = font('georgiab.ttf', 30)
    f2 = font('bahnschrift.ttf', 15)
    d.text((c, c - rl * 0.5), 'OZIEL RECORDS', font=f1, fill=(24, 16, 14), anchor='mm')
    d.text((c, c - rl * 0.28), 'TIENDA DE MÚSICA', font=f2, fill=(24, 16, 14), anchor='mm')
    d.text((c, c + rl * 0.32), 'LADO A  ·  33⅓ RPM', font=f2, fill=(24, 16, 14), anchor='mm')
    d.text((c, c + rl * 0.52), 'STEREO', font=f2, fill=(24, 16, 14), anchor='mm')
    hr = 3.6 / 150 * c
    d.ellipse([c - hr, c - hr, c + hr, c + hr], fill=(0, 0, 0))
    save(np.asarray(img) / 255.0, name)


# ---------------------------------------------------------------- gym
def knurl_n(S=512, name='knurl_n.jpg'):
    y, x = np.mgrid[0:S, 0:S] / S
    k = 16
    a = np.abs(((x + y) * k) % 1 - 0.5)
    b = np.abs(((x - y) * k) % 1 - 0.5)
    hgt = np.minimum(a, b)
    save(normal_from_height(hgt, 30.0), name)


def powder_n(S=256, name='powder_n.jpg'):
    n = smooth_noise(S, S, 2.5, seed=71, octaves=2)
    save(normal_from_height(n, 6.0), name)


# ---------------------------------------------------------------- restaurant
def pan_seasoning(S=1024, name='pan_seasoning.jpg'):
    y, x = (np.mgrid[0:S, 0:S] + 0.5) / S * 2 - 1
    r = np.sqrt(x * x + y * y)
    n = smooth_noise(S, S, 120, seed=81)
    m = smooth_noise(S, S, 20, seed=82, octaves=3)
    base = np.array([0.035, 0.033, 0.032])
    bronze = np.array([0.09, 0.06, 0.035])
    blue = np.array([0.03, 0.035, 0.05])
    t = np.clip((n - 0.45) * 2.5, 0, 1)[..., None]
    col = base * (1 - t) + bronze * t
    ring = np.exp(-((r - 0.62) / 0.12) ** 2)[..., None] * 0.6
    col = col * (1 - ring) + blue * ring
    col *= (0.85 + 0.3 * m[..., None])
    save(col, name)


# ---------------------------------------------------------------- academia
SPINES = [('ALGORITMOS', 'M. TORRES', (0.06, 0.12, 0.24)), ('HISTORIA DEL ARTE', 'L. VEGA', (0.42, 0.06, 0.06)),
          ('ARQUITECTURA', 'R. SALAS', (0.09, 0.20, 0.14)), ('FILOSOFÍA', 'A. RUIZ', (0.70, 0.55, 0.32)),
          ('CÁLCULO II', 'J. PAZ', (0.05, 0.05, 0.06))]


def spines(w=1536, strip_h=224, name='spines.jpg'):
    n = len(SPINES)
    out = Image.new('RGB', (w, strip_h * n))
    for i, (title, author, col) in enumerate(SPINES):
        c = tuple(int(v * 255) for v in lin2srgb(col))
        light = sum(col) > 1.0
        ink = (28, 22, 18) if light else (226, 196, 128)
        cw = 1024
        im = Image.new('RGB', (cw, strip_h), c)
        d = ImageDraw.Draw(im)
        for bx in (40, 56, cw - 60, cw - 44):
            d.rectangle([bx, 18, bx + 6, strip_h - 18], fill=ink)
        ft = font('georgiab.ttf', 64)
        fa = font('georgia.ttf', 36)
        d.text((cw * 0.45, strip_h / 2), title, font=ft, fill=ink, anchor='mm')
        d.text((cw * 0.86, strip_h / 2), author, font=fa, fill=ink, anchor='mm')
        im = im.resize((w, strip_h), Image.BICUBIC)
        arr = np.asarray(im).astype(float) / 255
        g = smooth_noise(strip_h, w, 3, seed=90 + i, octaves=2)
        arr = arr * (0.92 + 0.1 * g[..., None])
        out.paste(Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)), (0, (n - 1 - i) * strip_h))
    save(np.asarray(out) / 255.0, name)


def pages(w=512, h=256, name='pages.jpg'):
    y = np.arange(h)[:, None] / h
    n = smooth_noise(h, w, 30, seed=95)
    lines = 0.5 + 0.5 * np.sin(y * 2 * np.pi * 70 + n * 2)
    base = np.array([0.93, 0.89, 0.80])
    col = base * (0.9 + 0.1 * lines[..., None])
    save(np.broadcast_to(col, (h, w, 3)), name)


def brushed_radial_n(S=768, name='brushed_radial_n.jpg'):
    y, x = (np.mgrid[0:S, 0:S] + 0.5) / S * 2 - 1
    r = np.sqrt(x * x + y * y)
    rr = np.random.default_rng(5).random(4096)
    idx = np.clip((r * 4095 / 1.42).astype(int), 0, 4095)
    hgt = rr[idx] * 0.6 + np.sin(r * 900) * 0.2
    save(normal_from_height(hgt, 1.2), name, quality=80)

if __name__ == '__main__':
    import sys
    which = sys.argv[1:] or [k for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == '__main__' and k not in ('font', 'smooth_noise', 'save', 'srgb', 'Image', 'ImageDraw', 'ImageFont', 'ImageFilter', 'lin2srgb', 'normal_from_height')]
    for k in which:
        globals()[k]()
