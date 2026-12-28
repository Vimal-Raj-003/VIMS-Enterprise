"""
Turns the model "Car Concept" (CC BY 4.0, see public/models/LICENSES.txt) into public/models/car.bin.

  python car.py <CarConcept.glb> <out file>

Only the shapes are used: colours are the site's own, and the logos of the original are left out.
The car is 1 unit long, stands on y = 0, drives towards +x. One wheel is kept on its own so it can turn.
Needs Blender as a Python module (bpy 4.2) and numpy.
"""
import gzip, json, os, sys
import bpy
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rocketbox import openness, steps

KIND = {
    'Paint 1 Carmine': 10, 'Paint 2 Carmine': 11, 'Glass': 12, 'Rim2': 13, 'Mirror': 13, 'Hardware': 13, 'Disc': 13,
    'Tireside': 14, 'Tiretread': 14, 'Headlight': 15, 'Brakelight': 16, 'Signallight': 16, 'Rim1': 9, 'Brake': 16,
    'Interior 2': 17, 'Interior 3 Carmine': 17,
}
SKIP = ('License', 'Emblem', 'Pedal', 'Engine', 'Axles', 'InteriorDoorL06', 'InteriorDoorR06', 'SteeringDash', 'SteeringHandle', 'SteeringCylinder', 'HoodInterior', 'HoodUnder', 'Floormats')
KEEP = {'BodyWindshieldWipers': .04, 'BodyHood': .3, 'BodyRearPanelsColor1': .4, 'BodyPanelsColor2': .4, 'Rim': .42, 'BrakePad': .12, 'Interior': .35, 'BodyHoodTopgrill': .5}


def main(src, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    parts = {'car': [], 'wheel': []}
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
        wheel = ob.name.startswith('Wheel') or ob.data.materials[0].name.startswith('Tire')
        if any(s in ob.name for s in SKIP):
            continue
        turns = wheel and 'Brake' not in ob.name
        if turns:
            t = ob.matrix_world.translation
            if not (t.x > 0 and t.y < 0):  # one of the four is enough
                continue
        share = next((v for k, v in KEEP.items() if k in ob.name), .75)
        if share < 1:
            m = ob.modifiers.new('less', 'DECIMATE')
            m.ratio = share
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        me.calc_loop_triangles()
        M = np.array(ob.matrix_world)
        R = np.linalg.inv(M[:3, :3]).T
        co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        seen, P, N, K, T = {}, [], [], [], []
        for t in me.loop_triangles:
            kind = KIND.get(me.materials[t.material_index].name.split('.')[0], 9)
            for li in t.loops:
                v = me.loops[li].vertex_index
                n = R @ np.array(me.corner_normals[li].vector); n /= np.linalg.norm(n) or 1
                k = (v, *np.round(n, 2), kind)
                if k not in seen:
                    seen[k] = len(P); P.append(co[v]); N.append(n); K.append(kind)
                T.append(seen[k])
        parts['wheel' if turns else 'car'].append((np.array(P), np.array(N), np.array(K), np.array(T)))
    glue = {}
    for name, list_ in parts.items():
        base, P, N, K, T = 0, [], [], [], []
        for p, n, k, t in list_:
            P.append(p); N.append(n); K.append(k); T.append(t + base); base += len(p)
        turn = lambda a: np.stack([-a[:, 1], a[:, 2], -a[:, 0]], 1)
        glue[name] = [turn(np.concatenate(P)), turn(np.concatenate(N)), np.concatenate(K), np.concatenate(T)]
    p = glue['car'][0]
    w = glue['wheel'][0]
    lo, hi = p.min(0), p.max(0)
    size = hi[0] - lo[0]
    hub = (w.min(0) + w.max(0)) / 2
    ground = w[:, 1].min()
    mid = np.array([(lo[0] + hi[0]) / 2, ground, (lo[2] + hi[2]) / 2])
    glue['car'][0] = (p - mid) / size
    glue['wheel'][0] = (w - hub) / size
    print('length', size, 'top', glue['car'][0].max(0), 'hub', (hub - mid) / size, 'wheel radius', (hub[1] - ground) / size)
    listing, pts, idx = [], 0, 0
    P, N, K, T, A = [], [], [], [], []
    for name, (p, n, k, t) in glue.items():
        tri = t.reshape(-1, 3)
        # Glass last, so it is laid over the seats
        tri = tri[np.argsort(k[tri[:, 0]] == 12, kind='stable')]
        solid = tri[k[tri[:, 0]] != 12]
        A.append(openness(p, n, solid, .1, 24))
        listing.append([name, pts, len(p), idx, tri.size, int(solid.size)])
        P.append(p); N.append(n); K.append(k); T.append(tri.reshape(-1) + pts)
        pts += len(p); idx += tri.size
        print(name, len(p), 'points', len(tri), 'triangles')
    P, N, K, T, A = (np.concatenate(x) for x in (P, N, K, T, A))
    d = np.diff(T, prepend=0)
    z = np.where(d < 0, -d * 2 - 1, d * 2)
    head = json.dumps({'q': 5000, 'points': pts, 'indices': idx, 'parts': listing}, separators=(',', ':')).encode()
    raw = len(head).to_bytes(4, 'little') + head + b''.join(steps(np.round(P[:, c] * 5000), 16) for c in range(3)) + steps(np.round(N * 127), 8) + steps(np.round(A * 255), 8) + steps(K, 8) + steps(K * 0, 8)
    raw += b''.join(((z >> s) & 255).astype(np.uint8).tobytes() for s in (0, 8, 16))
    with open(out, 'wb') as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    print(out, os.path.getsize(out) // 1024, 'KB')


main(*sys.argv[1:])
