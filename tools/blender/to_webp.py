"""Convert the key-art PNG renders to WebP (q 84) for the web.

    python tools/blender/to_webp.py
"""
import os, glob
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'public', 'media', 'industries'))
os.makedirs(OUT, exist_ok=True)
for p in sorted(glob.glob(os.path.join(HERE, 'previews', 'keyart_*.png'))):
    name = os.path.basename(p)[len('keyart_'):-4]
    dst = os.path.join(OUT, f'{name}-keyart.webp')
    Image.open(p).convert('RGB').save(dst, 'WEBP', quality=84, method=6)
    print(dst, os.path.getsize(dst) // 1024, 'KB')
