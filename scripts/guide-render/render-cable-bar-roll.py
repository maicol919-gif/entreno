"""Original 3D schematic of the bilateral cable-bar finger/wrist roll.
Reference: https://www.instagram.com/reel/DfuZsZUIZzj/ (9–14s).
Historical exercise ID/name stays unchanged; palms stay upward.
Render: blender -b -t 4 -P render-cable-bar-roll.py -- OUT
QUICK=1 renders endpoints for visual QA. No original video/audio reused.
"""
import bpy, math, os, sys
from mathutils import Vector, Quaternion
from math import sin, cos, radians
OUT=sys.argv[sys.argv.index('--')+1]
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
s=scene.display.shading
s.light='STUDIO'
s.studio_light='paint.sl'
s.color_type='MATERIAL'
s.show_shadows=True
s.show_cavity=True
s.cavity_type='BOTH'
s.curvature_ridge_factor=.25
s.curvature_valley_factor=.44
s.cavity_ridge_factor=.9
s.cavity_valley_factor=1.15
s.show_specular_highlight=True
s.background_type='WORLD'
scene.world.color=(.054,.061,.080)
scene.display.render_aa='8'
scene.render.resolution_x=scene.render.resolution_y=576
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGB'
scene.render.fps=10
scene.view_settings.view_transform='Standard'
def mat(name, rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
skin=mat('Warm stone',(.45,.38,.34))
shoe=mat('Shoes',(.12,.17,.21))
sole=mat('Soles',(.47,.56,.61))
pants=mat('Charcoal fabric',(.045,.059,.078))
top=mat('Training shirt',(.067,.16,.17))
top_hi=mat('Chest emphasis',(.086,.27,.249))
steel=mat('Slate metal',(.093,.13,.17))
edge=mat('Brushed steel',(.30,.39,.43))
rubber=mat('Rubber',(.025,.038,.05))
cablemat=mat('Cable',(.49,.64,.64))
ring=mat('Pulley accent',(.11,.44,.39))
ground=mat('Stage',(.034,.047,.071))
def apply(o,m,name):
 o.name=name;o.data.materials.append(m);return o
def sphere(name, loc, scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14,location=loc)
 o=apply(bpy.context.object,m,name);o.scale=scale
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(name,loc,dimensions,m,bevel=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=apply(bpy.context.object,m,name);o.dimensions=dimensions
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new('Rounded corners','BEVEL');b.width=bevel;b.segments=3
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def rod(name,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=1,depth=2)
 o=apply(bpy.context.object,m,name)
 for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
 return o
def place(o,a,b,r):
 a,b=Vector(a),Vector(b);d=b-a
 o.location=(a+b)/2;o.scale=(r,r,d.length*.5)
 if d.length>1e-8:o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
 return o
def ell(o,a,b,r1,r2,ext=0):
 a,b=Vector(a),Vector(b);d=b-a
 o.location=(a+b)/2;o.scale=(r1,r2,d.length*.5+ext);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def nodel(p):
 return Vector(p)
box("Platform",(0,0,-.067),(200,200,.12),ground,0)

V=Vector
def limb(n,a,b,w,d,col):
 o=sphere(n,(0,0,0),(1,1,1),col);ell(o,a,b,w,d,.015);return o
hip=V((0,0,.92)); neck=V((0,0,1.52))
limb('Torso',hip,neck,.19,.132,top)
sphere('Pelvis',hip,(.185,.14,.13),pants)
sphere('Neck',neck,(.057,.059,.08),skin)
head=neck+V((0,.012,.135))
sphere('Head',head,(.091,.102,.127),skin)
sphere('Hair',head+V((0,-.025,.06)),(.093,.084,.085),pants)
sphere('Nose',head+V((0,.091,-.008)),(.023,.026,.031),skin)
for i in (-1,1):
 sphere('Ear',head+V((i*.084,-.006,-.005)),(.019,.022,.032),skin)
 knee=V((i*.13,.017,.49)); foot=V((i*.145,.01,.09))
 limb('Thigh',hip+V((i*.10,0,-.04)),knee,.091,.092,pants)
 limb('Shin',knee,foot,.06,.062,pants)
 sphere('Shoe',foot+V((0,.065,-.028)),(.067,.12,.049),shoe)
# Pulley visual: in front, cable taut and connected to the centre of one straight bar.
box('Low pulley support',(0,1.10,.12),(.42,.24,.18),steel)
box('Pulley post',(0,1.21,.32),(.10,.10,.64),steel)
pulley=V((0,1.06,.14))
wheel=rod('Pulley',ring);place(wheel,pulley+V((-.038,0,0)),pulley+V((.038,0,0)),.053)
line=rod('Cable',cablemat);shackle=rod('Connector',edge);bar=rod('Straight bar',edge)
grips=[rod('Grip sleeve',rubber) for _ in (-1,1)]
arms=[]
for sgn in (-1,1):
 sh=V((sgn*.205,0,1.44)); el=V((sgn*.218,.025,1.17))
 sphere('Sleeve',sh,(.083,.076,.081),top_hi)
 limb('Upper arm',sh,el,.061,.061,skin)
 fore=sphere('Forearm',(0,0,0),(1,1,1),skin)
 palm=sphere('Palm',(0,0,0),(1,1,1),skin)
 wrist=sphere('Wrist',(0,0,0),(1,1,1),skin)
 fingers=[[sphere('Finger segment',(0,0,0),(1,1,1),skin) for j in range(3)] for i in range(4)]
 thumb=[sphere('Thumb segment',(0,0,0),(1,1,1),skin) for j in range(2)]
 arms.append((sgn,el,fore,wrist,palm,fingers,thumb))
def pose(t):
 # A single slow close-and-release cycle; the bar rolls back toward the palm.
 u=(1-cos(math.tau*t))*.5
 theta=radians(-21+43*u)
 foredir=V((0,cos(theta),sin(theta)))
 bend=radians(-22+34*u)
 h=V((0,cos(theta+bend),sin(theta+bend)))
 n=V((0,-h.z,h.y)) # dorsopalmar direction is upward throughout
 for sgn,el,fore,wrist,palm,fingers,thumb in arms:
  wr=el+foredir*.255
  ell(fore,el,wr,.049,.043,.012)
  wrist.location=wr;wrist.scale=(.032,.027,.030)
  kn=wr+h*.079
  ell(palm,wr+h*.007,kn,.036,.023,.009)
  # Bar slides from finger pads toward the metacarpal heads; it stays horizontal, never rotates the palms down.
  grip=wr+h*(.131-.045*u)+n*(.022+.010*u)
  for idx,parts in enumerate(fingers):
   offset=V(((idx-1.5)*.017,0,0))
   p0=kn+offset
   # PIP passes underneath bar; DIP and fingertip wrap forward and then over as grip closes.
   p1=grip+offset+n*(-.022)+h*(-.013+.011*(1-u))
   p2=grip+offset+h*(.020+.015*(1-u))+n*(-.020+.027*u)
   p3=grip+offset+h*(.046-.032*u)+n*(.009+.015*u)
   for o,a,b in zip(parts,(p0,p1,p2),(p1,p2,p3)):ell(o,a,b,.008,.009,.003)
  tx=V((-sgn*.034,0,0))
  tp0=wr+h*.045+tx
  tp1=grip+tx+n*.018+h*(-.035)
  tp2=grip+tx*.72+n*(.011+.012*u)+h*(-.014)
  ell(thumb[0],tp0,tp1,.010,.011,.003);ell(thumb[1],tp1,tp2,.009,.009,.003)
 # Both hands share identical kinematics. Cable attached centre; bar remains rigid.
 center=V((0,grip.y,grip.z))
 place(bar,center+V((-.36,0,0)),center+V((.36,0,0)),.013)
 for sgn,o in zip((-1,1),grips):
  place(o,center+V((sgn*.218-.048,0,0)),center+V((sgn*.218+.048,0,0)),.015)
 delta=(pulley-center).normalized()
 end=center+delta*.033
 place(shackle,center,end,.012)
 place(line,end,pulley,.005)
# The oblique view emphasizes both hands and the low cable. Crop at knees, not hands.
target=V((0,.37,.91))
bpy.ops.object.camera_add(location=(2.25,4.35,1.80))
c=bpy.context.object;c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
c.data.type='ORTHO';c.data.ortho_scale=2.24;scene.camera=c
# Wider establishing view and a second camera tightly framing both hands.
bpy.ops.object.camera_add(location=(1.34,2.6,1.85))
detail=bpy.context.object
dt=V((0,.36,1.165))
detail.rotation_euler=(dt-detail.location).to_track_quat('-Z','Y').to_euler()
detail.data.type='ORTHO';detail.data.ortho_scale=1.04
for f in range(40):
 if os.environ.get('QUICK') and f not in (0,10,20,30):continue
 pose(f/40)
 scene.camera=c;scene.render.resolution_x=576;scene.render.resolution_y=480
 scene.render.filepath=f'{OUT}/f{f:03d}.png'
 bpy.ops.render.render(write_still=True)
 scene.camera=detail;scene.render.resolution_x=576;scene.render.resolution_y=300
 scene.render.filepath=f'{OUT}/d{f:03d}.png'
 bpy.ops.render.render(write_still=True)
