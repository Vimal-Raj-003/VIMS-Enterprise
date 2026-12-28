"""
Turns people and recorded movements of the Microsoft Rocketbox library (MIT licence,
see public/models/LICENSES.txt) into the small files the site loads.

  python rocketbox.py person <name> <folder with fbx and tga> <out folder>
  python rocketbox.py move <name> <fbx> <seconds, or walk> <out folder>
  python rocketbox.py bundle <folder with moves> <out file>

Needs Blender as a Python module (bpy 4.2), numpy and Pillow.
"""
import glob, gzip, json, os, sys
import bpy
import numpy as np
from mathutils import Quaternion

SIDE = ['Clavicle', 'UpperArm', 'Forearm', 'Hand'] + [f'Finger{f}{j}' for f in range(5) for j in ('', '1', '2')]
LEG = ['Thigh', 'Calf', 'Foot', 'Toe0']
BONES = ['Bip01 ' + b for b in ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'REye', 'LEye']
         + [f'{s} {b}' for s in 'LR' for b in SIDE] + [f'{s} {b}' for s in 'LR' for b in LEG]]
AT = {b: i for i, b in enumerate(BONES)}
# Blender looks along +y with z up; the site has y up and people facing +z
TURN = Quaternion((1, 0, 0), -np.pi / 2)
FACES = [
    ('smile', {'AU_12_L_LipCornerPuller': .95, 'AU_12_R_LipCornerPuller': .95, 'AK_44_MouthSmileLeft': .6, 'AK_45_MouthSmileRight': .6, 'AU_06_CheekRaiser': .4, 'AU_25_LipsPart': .25, 'AK_03_BrowInnerUp': .25}),
    ('sad', {'AK_30_MouthFrownLeft': .7, 'AK_31_MouthFrownRight': .7, 'AK_03_BrowInnerUp': .9, 'AU_04_BrowLowerer': .35}),
    ('open', {'AA_VI_10_aa': .9}),
    ('round', {'AA_VI_13_O': .9}),
    ('blink', {'AK_09_EyeBlinkLeft': 1, 'AK_10_EyeBlinkRight': 1}),
    ('brows', {'AK_03_BrowInnerUp': .6, 'AK_04_BrowOuterUpLeft': .8, 'AK_05_BrowOuterUpRight': .8}),
]


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE')


def steps(a, bits):
    """Every column on its own, as the step from the value before: that zips small"""
    a = np.asarray(a).reshape(len(a), -1).astype(np.int64)
    d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)).T.reshape(-1)
    if bits == 8:
        return (d & 255).astype(np.uint8).tobytes()
    d = (d & 0xffff).astype(np.uint16)
    return (d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes()


def save(path, head, *planes):
    h = json.dumps(head, separators=(',', ':')).encode()
    with open(path, 'wb') as f:
        f.write(gzip.compress(len(h).to_bytes(4, 'little') + h + b''.join(planes), 9, mtime=0))
    print(path, os.path.getsize(path) // 1024, 'KB')


def openness(pos, nor, tri, reach=.13, rays=40):
    """How much of its surroundings every point can see: 0 closed in, 1 open"""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    tree = BVHTree.FromPolygons([tuple(p) for p in pos], [tuple(int(i) for i in t) for t in tri])
    k = np.arange(rays) + .5
    z = np.sqrt(1 - k / rays)  # more rays straight ahead, as light counts
    r, a = np.sqrt(k / rays), k * 2.399963
    way = np.stack([r * np.cos(a), r * np.sin(a), z], 1)
    out, known = np.ones(len(pos)), {}
    for i, (p, n) in enumerate(zip(pos, nor)):
        key = (*np.round(p, 5), *np.round(n, 1))
        if key not in known:
            h = np.array((0, 1, 0) if abs(n[1]) < .8 else (1, 0, 0))
            u = np.cross(h, n); u /= np.linalg.norm(u) or 1
            v = np.cross(n, u)
            start = Vector(p + n * .0015)
            near = 0
            for d in way:
                hit = tree.ray_cast(start, Vector(u * d[0] + v * d[1] + n * d[2]), reach)[3]
                if hit is not None:
                    near += 1 - (hit / reach) ** 1.5
            known[key] = 1 - near / rays
        out[i] = known[key]
    return out


def person(name, folder, out):
    from PIL import Image
    arm = load(glob.glob(folder + '/*_facial.fbx')[0])
    for b in arm.pose.bones:
        b.matrix_basis.identity()
    pos, nor, uv, mat, joi, wei, tri = [], [], [], [], [], [], []
    morph = [[] for _ in FACES]
    extra = None
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
        me = ob.data
        M = ob.matrix_world
        R = np.array(M.to_3x3())
        n = len(me.vertices)
        flat = np.empty(n * 3)
        keys = me.shape_keys.key_blocks if me.shape_keys else None
        base = keys['Basis'] if keys else None
        (base.data if base else me.vertices).foreach_get('co', flat)
        rest = flat.reshape(-1, 3).copy()
        world = rest @ R.T + np.array(M.translation)
        moved = []
        for _, mix in FACES:
            d = np.zeros((n, 3))
            for k, w in mix.items():
                if keys and k in keys:
                    keys[k].data.foreach_get('co', flat)
                    d += (flat.reshape(-1, 3) - rest) * w
            moved.append(d @ R.T)
        # The four strongest bones of every point; bones that were left out pass theirs to the next one up
        def owner(b):
            while b and b.name not in AT:
                b = b.parent
            return AT[b.name] if b else 0
        group = {g.index: owner(arm.data.bones.get(g.name)) for g in ob.vertex_groups}
        J, W = np.zeros((n, 4), int), np.zeros((n, 4))
        for v in me.vertices:
            s = {}
            for g in v.groups:
                s[group[g.group]] = s.get(group[g.group], 0) + g.weight
            top = sorted(s.items(), key=lambda x: -x[1])[:4]
            t = sum(w for _, w in top) or 1
            for q, (b, w) in enumerate(top):
                J[v.index, q], W[v.index, q] = b, w / t
        me.calc_loop_triangles()
        layer = me.uv_layers[0].data
        kind = []
        for m in me.materials:
            m = m.name.lower()
            kind.append(0 if 'head' in m else 1 if 'body' in m else 2 if 'opacity' in m else 3)
            if kind[-1] == 3:
                extra = m
        N3 = np.linalg.inv(R).T
        seen = {}
        for t in me.loop_triangles:
            for li in t.loops:
                v = me.loops[li].vertex_index
                a, b = layer[li].uv
                nn = N3 @ np.array(me.corner_normals[li].vector)
                nn /= np.linalg.norm(nn) or 1
                k = (v, round(a, 5), round(b, 5), *np.round(nn, 2), t.material_index)
                if k not in seen:
                    seen[k] = len(pos)
                    pos.append(world[v]); nor.append(nn); uv.append((a, b)); mat.append(kind[t.material_index]); joi.append(J[v]); wei.append(W[v])
                    for q in range(len(FACES)):
                        morph[q].append(moved[q][v])
                tri.append(seen[k])
    pos, nor, uv, mat = np.array(pos), np.array(nor), np.array(uv), np.array(mat)
    flip = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    tall = pos[:, 2].max() - pos[:, 2].min()
    pos, nor = flip(pos) / tall, flip(nor)
    for k in range(4):
        if (mat == k).any():
            print(name, 'material', k, (mat == k).sum(), 'points, uv', uv[mat == k].min(0).round(2), uv[mat == k].max(0).round(2))
    # Pictures: body and head side by side, hair and loose things in a second one that can be see-through
    u = uv - np.floor(uv.min(0) + 1e-3) * 0
    u = np.where((u < -.001) | (u > 1.001), u % 1, u).clip(0, 1)
    u[:, 1] = 1 - u[:, 1]
    u[:, 0] = u[:, 0] * .5 + np.where((mat == 0) | (mat == 3), .5, 0)
    pic = lambda part, what: next(iter(glob.glob(f'{folder}/*_{part}_{what}.tga')), None)
    grey = lambda p, s: np.array(Image.open(p).convert('L').resize((s, s), Image.LANCZOS))
    colour = Image.new('RGB', (2048, 1024))
    shape = np.zeros((512, 1024, 3), np.uint8)
    for x, part in enumerate(('body', 'head')):
        colour.paste(Image.open(pic(part, 'color')).convert('RGB').resize((1024, 1024), Image.LANCZOS), (x * 1024, 0))
        shape[:, x * 512:(x + 1) * 512, :2] = np.array(Image.open(pic(part, 'normal')).convert('RGB').resize((512, 512), Image.LANCZOS))[:, :, :2]
        shape[:, x * 512:(x + 1) * 512, 2] = grey(pic(part, 'specular'), 512)
    # -s: half the size, for phones
    def store(im, what, **q):
        im.save(f'{out}/{name}-{what}.webp', method=6, **q)
        im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{out}/{name}-{what}-s.webp', method=6, **q)
    store(colour, 'c', quality=80)
    store(Image.fromarray(shape), 'n', quality=82, use_sharp_yuv=True)
    has = (mat >= 2).any()
    if has:
        loose = Image.new('RGBA', (1024, 512))
        if pic('opacity', 'color'):
            loose.paste(Image.open(pic('opacity', 'color')).convert('RGBA').resize((512, 512), Image.LANCZOS), (0, 0))
        if extra:
            p = pic(extra.split('_', 1)[1].split('.')[0], 'color')
            loose.paste(Image.open(p).convert('RGB').convert('RGBA').resize((512, 512), Image.LANCZOS), (512, 0))
        store(loose, 'h', quality=82)
    rest = []
    parent = []
    for b in BONES:
        bone = arm.data.bones[b]
        m = arm.matrix_world @ bone.matrix_local
        p, q = m.translation, TURN @ m.to_quaternion().normalized()
        rest.append([round(float(x), 5) for x in (p.x / tall, p.z / tall, -p.y / tall, q.x, q.y, q.z, q.w)])
        parent.append(AT.get(bone.parent.name, -1) if bone.parent else -1)
    solid_ = np.array(tri).reshape(-1, 3)
    light = openness(pos, nor, solid_[mat[solid_[:, 0]] != 2])
    # Solid parts first, hair last, so hair is drawn over what is behind it
    T = np.array(tri).reshape(-1, 3)
    T = T[np.argsort(mat[T[:, 0]] == 2, kind='stable')]
    order = np.full(len(pos), -1)
    new = []
    for i in T.reshape(-1):
        if order[i] < 0:
            order[i] = len(new); new.append(i)
    T = order[T]
    new = np.array(new)
    size = [float(np.abs(m).max() / tall) or 1e-6 for m in morph]
    w8 = np.round(np.array(wei)[new] * 255).astype(int)
    w8[:, 0] += 255 - w8.sum(1)
    solid = int((mat[new][T[:, 0]] != 2).sum() * 3)
    save(f'{out}/{name}.bin', {
        'points': len(new), 'indices': T.size, 'solid': solid, 'loose': bool(has), 'rest': rest, 'parent': parent, 'faces': size, 'tall': round(float(tall), 3),
    },
        steps(np.round(pos[new] * 16000), 16), steps(np.round(u[new] * 65535), 16), steps(np.round(nor[new] * 127), 8), steps(mat[new], 8), steps(np.round(light[new] * 255), 8),
        steps(np.array(joi)[new], 8), steps(w8, 8), *[steps(np.round(flip(np.array(m)[new]) / tall / s * 127), 8) for m, s in zip(morph, size)], steps(T.reshape(-1), 16))


def move(name, path, length, out):
    arm = load(path)
    scene = bpy.context.scene
    a, b = (int(x) for x in arm.animation_data.action.frame_range)
    rate = 15
    frames = np.arange(a, b + 1e-6, 30 / rate)
    high = (arm.matrix_world @ arm.data.bones[BONES[0]].matrix_local).translation.z
    Q, P = np.zeros((len(frames), len(BONES), 4)), np.zeros((len(frames), 3))
    for i, f in enumerate(frames):
        scene.frame_set(int(f), subframe=float(f % 1))
        W = {n: (arm.matrix_world @ arm.pose.bones[n].matrix) for n in BONES}
        rot = {n: TURN @ m.to_quaternion().normalized() for n, m in W.items()}
        p = W[BONES[0]].translation
        P[i] = p.x / high, p.z / high, -p.y / high
        for k, n in enumerate(BONES):
            up = arm.data.bones[n].parent
            q = rot[up.name].inverted() @ rot[n] if up and up.name in rot else rot[n]
            Q[i, k] = q.x, q.y, q.z, q.w
    for i in range(1, len(Q)):
        s = np.sign((Q[i] * Q[i - 1]).sum(1)); s[s == 0] = 1
        Q[i] *= s[:, None]
    walk = length == 'walk'
    drift = P[:, [0, 2]].copy() if walk else np.zeros((len(P), 2))
    lo, hi = (int(.75 * rate), int(1.5 * rate)) if walk else (int(float(length) * .7 * rate), int(float(length) * rate))
    soft = 2 if walk else 7
    hi = min(hi, len(Q) - soft - 2)
    big = [AT['Bip01 ' + n] for n in ('Pelvis', 'Spine2', 'Head', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm', 'L Hand', 'R Hand', 'L Thigh', 'R Thigh', 'L Calf', 'R Calf')]
    best = (9e9, 0, hi)
    for L in range(min(lo, hi), hi + 1):
        for s in range(0, len(Q) - L - soft, 1 if walk else 3):
            d = (1 - np.abs((Q[s, big] * Q[s + L, big]).sum(1))).sum() + (1 - np.abs((Q[s + 1, big] * Q[s + L + 1, big]).sum(1))).sum()
            if d < best[0]:
                best = (d, s, L)
    d, s, L = best
    stride = float(np.linalg.norm(drift[s + L] - drift[s]) * high) if walk else 0
    if walk:
        P[:, [0, 2]] -= drift
    q, p = Q[s:s + L].copy(), P[s:s + L].copy()
    for i in range(soft):  # the end runs over into the beginning
        m = (i + 1) / (soft + 1)
        m = m * m * (3 - 2 * m)
        z = Q[s + L + i] * np.sign((Q[s + L + i] * q[i]).sum(1, keepdims=True))
        q[i] = z * (1 - m) + q[i] * m
        p[i] = P[s + L + i] * (1 - m) + p[i] * m
    q /= np.linalg.norm(q, axis=2, keepdims=True)
    if not walk:
        p[:, [0, 2]] -= p[:, [0, 2]].mean(0)
    print(name, 'start', s / rate, 'seconds', L / rate, 'seam', round(d, 4), 'stride', round(stride, 3))
    save(f'{out}/{name}.bin', {'frames': L, 'rate': rate, 'bones': len(BONES), 'stride': round(stride / (high / .53), 4)},
         steps(np.round(q.reshape(L, -1) * 32000), 16), steps(np.round(p * 16000), 16))


def bundle(folder, out):
    head, planes, at = {}, [], 0
    for f in sorted(glob.glob(folder + '/*.bin')):
        raw = gzip.open(f).read()
        n = int.from_bytes(raw[:4], 'little')
        h = json.loads(raw[4:4 + n])
        head[os.path.basename(f)[:-4]] = {'frames': h['frames'], 'rate': h['rate'], 'stride': h['stride'], 'at': at}
        planes.append(raw[4 + n:]); at += len(planes[-1])
    save(out, head, *planes)


if __name__ == '__main__':
    what, *rest_ = sys.argv[1:]
    {'person': person, 'move': move, 'bundle': bundle}[what](*rest_)
