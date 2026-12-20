"""Blender construction of supplemental garment pieces in the bind pose."""
import bpy, json, math
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
result={}
def grid(name,rows,cyclic,thickness):
    n=len(rows[0])
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n if cyclic else n-1):
            a=j*n+i;b=j*n+(i+1)%n
            faces.append([a,b,b+n,a+n])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([v for row in rows for v in row],[],faces)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    sub=obj.modifiers.new('Folded edge','SUBSURF')
    sub.levels=1
    if thickness:
        solid=obj.modifiers.new('Lining','SOLIDIFY')
        solid.thickness=thickness;solid.offset=0
        bevel=obj.modifiers.new('Rolled hem','BEVEL')
        bevel.width=.0018;bevel.segments=1
    graph=bpy.context.evaluated_depsgraph_get()
    out=obj.evaluated_get(graph).to_mesh()
    out.calc_loop_triangles()
    result[name]=[[list(v.co) for v in out.vertices],[list(t.vertices) for t in out.loop_triangles]]

def ring(n):return [i*2*pi/n for i in range(n)]
# Curved peak and six-panel crown, centred at the head joint.
grid('cap',[[(.094*r*sin(t),1.655+h+.009*cos(t),-.009+.112*r*cos(t)) for t in ring(24)]
    for r,h in [(1,0),(1,.006),(1,.046),(.87,.079),(.52,.105),(.18,.115),(.001,.117)]], True,.003)
grid('peak',[[(.089*sin(t),1.665-.024*sin(t)**2-.008*u,-.052-(.063+.069*u)*cos(t)) for t in [j*pi/28 for j in range(-13,14)]]
    for u in [-.12,0,.92,1]],False,.004)
# A relaxed hood. The outer fold sits on the shoulder blades.
grid('hood', [[(r*sin(t),y-drop*cos(t)-.006*cos(4*t)-.037*(1-cos(t)),z+d*cos(t)+.031) for t in ring(16)]
    for r,y,z,d,drop in [(.082,1.399,.026,.097,.068),(.135,1.388,.033,.116,.104),
    (.158,1.41,.039,.127,.097),(.156,1.454,.026,.111,.056),
    (.137,1.479,.026,.11,.033),(.111,1.474,.018,.1,.029),(.101,1.432,.027,.093,.05)]],True,.007)
for sign,side in [(-1,'L'),(1,'R')]:
    grid('sole'+side,[[(sign*(.095+width*(1-.09*cos(t))*sin(t)),y+.009*max(0,-cos(t))**4,-.074+length*cos(t)) for t in ring(20)]
        for y,width,length in [(.001,.043,.125),(.002,.058,.143),(.011,.059,.145),(.022,.058,.143),(.024,.045,.128)]],True,0)
    for k,z,width,lift in [('slide',-.111,.085,.062),('fore',-.15,.032,.044),('arch',-.065,.031,.083),('back',.013,.028,.102)]:
        rows=[]
        for u in [-.5,-.47,.47,.5]:
            row=[]
            for j in range(13):
                t=pi*j/12
                row.append((sign*(.095+(.056 if k!='back' else .047)*cos(t)),
                  .015+(lift+.38*width*u)*sin(t)**.76,z+width*u+.008*cos(t)))
            rows.append(row)
        grid(k+side,rows,False,.005)
Path('.cache/people/details.json').write_text(json.dumps(result))
