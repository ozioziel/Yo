"""
Build the portfolio GLB models (and their preview renders).

    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
        -P tools/blender/build.py -- coffee_bean coffee_cup        # some models
    ... -P tools/blender/build.py -- all                             # everything
    ... -P tools/blender/build.py -- all --no-preview                # GLBs only
    ... -P tools/blender/build.py -- laptop --samples 96

Textures used by the models live in tools/blender/textures/ (generated once
with `python tools/blender/make_textures.py`, committed).
"""
import sys, os, json, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import importlib
import oz3d
importlib.reload(oz3d)
import models_services, models_industries
importlib.reload(models_services)
importlib.reload(models_industries)

REGISTRY = {}
REGISTRY.update(models_industries.MODELS)
REGISTRY.update(models_services.MODELS)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    want_preview = '--no-preview' not in argv
    samples = 64
    if '--samples' in argv:
        samples = int(argv[argv.index('--samples') + 1])
    names = [a for a in argv if not a.startswith('--') and not a.isdigit()]
    if not names or names == ['all']:
        names = list(REGISTRY.keys())
    report_path = os.path.join(HERE, 'build_report.json')
    report = {}
    if os.path.exists(report_path):
        try:
            report = json.load(open(report_path))
        except Exception:
            report = {}
    for name in names:
        if name not in REGISTRY:
            print('[build] unknown model', name, 'available:', sorted(REGISTRY))
            continue
        spec = REGISTRY[name]
        t0 = time.time()
        try:
            oz3d.reset()
            roots = spec['build']()
            oz3d.normalize(roots, radius=spec.get('radius', 0.95))
            if spec.get('post'):
                spec['post'](roots)
            outdir = oz3d.OUT_INDUSTRIES if spec['group'] == 'industries' else oz3d.OUT_SERVICES
            info = oz3d.export_glb(roots, os.path.join(outdir, f'{name}.glb'))
            info['group'] = spec['group']
            info['path'] = os.path.relpath(info['path'], oz3d.REPO).replace('\\', '/')
            report[name] = info
            json.dump(report, open(report_path, 'w'), indent=1)
            if spec.get('pose'):
                mod = models_services if name in models_services.MODELS else models_industries
                getattr(mod, spec['pose'])(roots)
            if want_preview:
                oz3d.preview(roots, name, samples=samples, **spec.get('preview', {}))
            print(f'[build] {name} done in {time.time()-t0:.0f}s')
        except Exception:
            traceback.print_exc()
            print('[build] FAILED', name)


main()
