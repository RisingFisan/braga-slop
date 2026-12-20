"""Blender background authoring tool. Run from the project root (see GRAPHICS.md).
Metres, +Y up, -Z forward. All exported objects have identity transforms.
Material names are palette slots, so a single sculpt supports every outfit and paint.
"""
import bpy
import bmesh
import json
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector

cache = Path(".cache/realism")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def obj(name, verts, faces, slot, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x,y,z in verts], [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    mesh.materials.append(bpy.data.materials.get(slot) or bpy.data.materials.new(slot))
    item = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(item)
    return item

def lod(item, ratio):
    copy = item.copy()
    copy.data = item.data.copy()
    copy.name = item.name + "_small"
    scene.collection.objects.link(copy)
    dec = copy.modifiers.new("Distant silhouette", 'DECIMATE')
    dec.ratio = ratio
    dec.use_collapse_triangulate = True

def bevel(item, r, segments=2):
    mod = item.modifiers.new("Rounded arris", 'BEVEL')
    mod.width = r
    mod.segments = segments
    item.modifiers.new("Keep panels planar", 'WEIGHTED_NORMAL').keep_sharp = True

def ring_mesh(name, rows, slot, closed=True, caps=False):
    n = len(rows[0])
    faces = []
    for row in range(len(rows)-1):
        for i in range(n if closed else n-1):
            a = row*n+i
            b = row*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    if caps:
        faces.extend([list(range(n))[::-1],list(range((len(rows)-1)*n,len(rows)*n))])
    return obj(name, [v for row in rows for v in row], faces, slot)

def turn(name, profile, slot, n=24):
    return ring_mesh(name, [[(r*cos(2*pi*i/n), y, r*sin(2*pi*i/n)) for i in range(n)]
                            for r,y in profile], slot, caps=True)

def rail(name, section, span, slot, radius):
    item = ring_mesh(name, [[(x,y,z) for y,z in section] for x in span],slot,caps=True)
    bevel(item, radius)
    return item

def human():
    # Keep only exposed skin. All clothing and accessories remain customisable.
    points, faces = [], []
    for line in (cache/'base.obj').read_text(encoding="utf-8").splitlines():
        if line.startswith("v "):
            points.append(Vector(map(float,line.split()[1:4])))
        if line.startswith("g "):
            body = line.strip() == "g body"
        if line.startswith("f ") and body:
            faces.append([int(x.split('/')[0])-1 for x in line.split()[1:]])
    def cut(name, keep, change, quality):
        group = [face for face in faces if all(keep(points[i]) for i in face)]
        indices = sorted({i for face in group for i in face})
        lookup = {v:i for i,v in enumerate(indices)}
        item = obj(name,[change(points[i]) for i in indices],[[lookup[i] for i in f] for f in group],"skin")
        lod(item,quality)
        return item
    # Match the eye line to the glasses and helmets. Mirror both horizontal
    # axes for the game's forward direction. The neck ends under the collar.
    def face(v):
        x,y,z = v
        return (-x*.131, .155+(y-7.284)*.119, (.45-z)*.124)
    cut("portrait",lambda v:v.y>5.68 and abs(v.x)<.974,face,.18)
    wrist = Vector((4.312,2.452,1.757))
    along = Vector((.44,-1.15,1.26)).normalized()
    across = Vector((-.36,.3,.86))
    normal = along.cross(across).normalized()
    across = normal.cross(along)
    def hand(v):
        p = v-wrist
        t = p.dot(along)
        return (p.dot(normal)*.102-.011*max(0,t-.8)**2, -.268-.086*t, -.014-p.dot(across)*.097)
    cut("hand",lambda v:v.x>3.51 and (v-wrist).dot(along)>-.42,hand,.26)

def furniture():
    # Steam-bent, radiused timber. Contact heights match the seating controller.
    rail("seat",[(.463,-.049),(.467,.051),(.523,.051),(.536,.014),(.535,-.049)],[-.97,.97],"timber",.009)
    rail("back",[(0,-.038),(.114,-.058),(.115,.002),(.065,.022),(.0,.026)],[-.97,.97],"timber",.009)
    shape=[(.01,.24),(.01,.167),(.374,.105),(.39,-.124),(.01,-.193),(.01,-.256),
           (.413,-.211),(.979,-.34),(.991,-.285),(.468,-.161),(.453,.22),(.409,.216),(.391,.176)]
    rail("casting",shape,[-.031,.031],"iron",.009)
    rail("rest",[(.462,.197),(.576,.197),(.650,.156),(.673,.073),(.681,-.205),
                 (.634,-.203),(.619,.07),(.588,.125),(.461,.148)],[-.026,.026],"iron",.013)
    turn("basket",[(.109,.002),(.124,.016),(.124,.041),(.091,.059),(.073,.123),(.113,.149),
                   (.15,.16),(.161,.182),(.151,.209),(.169,.683),(.181,.707),(.18,.738),
                   (.145,.749),(.14,.701),(.137,.458)],"iron",28)
    turn("hood",[(.03,.86),(.196,.858),(.197,.882),(.173,.916),(.077,.946),(.026,.948)],"iron",28)
    # A scrolled stone console beneath the balcony, including projecting ledges.
    rail("corbel",[(-.51,.01),(-.49,.103),(-.438,.117),(-.407,.09),(-.394,.087),
                   (-.335,.133),(-.292,.216),(-.261,.335),(-.269,.367),(-.289,.386),
                   (-.287,.422),(-.252,.451),(-.196,.454),(-.166,.401),(-.131,.401),
                   (-.116,.485),(-.06,.486),(-.06,.01)],[-.082,.082],"stone",.006)
    lod(bpy.data.objects['corbel'],.19)
    turn("clay",[(.262,0),(.275,.023),(.278,.05),(.265,.064),(.374,.525),(.388,.537),
                 (.39,.557),(.375,.578),(.417,.587),(.421,.656),(.415,.676),
                 (.364,.676),(.353,.655),(.348,.544)],"clay",36)

    lod(bpy.data.objects['clay'],.24)
    lod(bpy.data.objects['basket'],.29)

def body(car, k):
    # Subdivision cage with shoulder swage, rising fenders and inset rocker.
    L,W,H = car['len']/2, car['w']/2,car['hood']
    belt=H+(.16 if k==3 else .048)
    front,rear=-car['front'],car['rear']
    heights=[(-L+.012,H-.135,.164),(-L+.039,H-.099,.094),(-L+.14,H-.038,.044),
             (front-.17,H-.015,.004),(front,H+.007,0),(front+.29,H+.016,.008),
             ((front+rear)/2-.18,belt-.016,.022),(rear-.39,belt+.006,.009),
             (rear,belt+.024,0),(rear+.24,belt+.026,.004),(L-.19,belt,.013),
             (L-.042,belt-.026,.043),(L,belt-.077,.114)]
    rows=[]
    for z,h,cut in heights:
        x=W-cut
        fender=max(0,1-min(abs(z-front),abs(z-rear))/.52)
        y=h+(.041 if k!=3 else .018)*fender
        side=[(x-.195,.166),(x-.069,.173),(x-.031,.207),(x-.021,.281),
              (x-.048,.313),(x-.015,y-.221),(x-.002,y-.155),(x+.003,y-.125),
              (x-.001,y-.114),(x-.003,y-.047),(x-.048,y+.004),
              (x-.118,y+.024),(x-.179,y+.012),(x-.205,h+.015),
              (x*.662,h+.035),(x*.615,h+.023),(x*.45,h+.041)]
        rows.append([(-a,b,z) for a,b in side]+[(0,h+.053,z)]+[(a,b,z) for a,b in reversed(side)])
    m=ring_mesh('shell'+str(k),[rows[0],*rows,rows[-1]],'paint',caps=True)
    sub=m.modifiers.new("Fair panels",'SUBSURF')
    sub.levels=2
    sub.render_levels=2
    lod(m,.086)

human()
furniture()
for i,c in enumerate(json.loads((cache/'cars.json').read_text(encoding='utf8'))):
    body(c,i)
bpy.ops.export_scene.gltf(filepath=str(Path('assets/street.glb').resolve()), export_format='GLB',
    export_apply=True, export_materials='EXPORT', export_yup=True, export_normals=True,
    export_texcoords=False, export_animations=False, export_cameras=False, export_lights=False)
