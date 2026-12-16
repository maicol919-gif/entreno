"""Render with Blender Workbench, 15 fps; optional first argument is output directory."""
import bpy, math, os, sys
from mathutils import Vector
from math import cos
OUT=sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "/tmp/remo-libre"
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
scene.display.render_aa='OFF'
scene.render.resolution_x=scene.render.resolution_y=512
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
def limb(name,a,b,w,d,c):
 o=sphere(name,(0,0,0),(1,1,1),c);ell(o,a,b,w,d,.02);return o
hip=V((0,-.25,.91))
neck=V((0,.206,1.22))
head=neck+V((0,.13,.095))
limb('Torso fixed in hinge',hip,neck,.206,.139,top)
sphere('Pelvis',hip,(.174,.13,.116),pants)
sphere('Head',head,(.093,.108,.114),skin)
sphere('Hair',head+V((0,-.038,.046)),(.092,.089,.082),pants)
sphere('Nose',head+V((0,.104,-.014)),(.023,.024,.032),skin)
knees=[V((-.235,.355,.50)),V((.210,-.435,.46))]
feet=[V((-.238,.327,.105)),V((.216,-.698,.105))]
for n,i in enumerate((-1,1)):
 knee,ankle=knees[n],feet[n]
 limb('Thigh',hip+V((i*.108,0,-.023)),knee,.089,.099,pants)
 limb('Calf',knee,ankle,.059,.069,pants)
 sphere('Shoe',ankle+V((0,.061,-.055)),(.066,.121,.044),shoe)
sh=neck+V((-.213,-.037,-.071))
el=V((-.255,.348,.844))
hand=V((-.237,.241,.622))
sphere('Support sleeve',sh,(.081,.081,.081),top_hi)
limb('Support upper arm',sh,el,.058,.062,skin)
limb('Support forearm',el,hand,.049,.043,skin)
sphere('Palm braced on front thigh',hand,(.053,.058,.043),skin)
sh=neck+V((.226,-.037,-.071))
sphere('Row sleeve',sh,(.082,.081,.082),top_hi)
up=sphere('Row upper arm',(0,0,0),(1,1,1),skin)
down=sphere('Row forearm',(0,0,0),(1,1,1),skin)
hand_mesh=sphere('Neutral-grip hand',(0,0,0),(.050,.049,.060),skin)
grip=rod('Neutral grip',edge)
plates=[rod('Weight',rubber) for _ in range(2)]
def pose(t):
 phase=(1-cos(math.tau*t))/2
 angle=math.radians(6+91*phase)
 elbow=sh+V((.027,-.326*math.sin(angle),-.326*cos(angle)))
 ang=math.radians(-11+36*phase)
 axis=V((0,math.sin(ang),-cos(ang)))
 wrist=elbow+axis*.262
 center=wrist+axis*.064
 ell(up,sh,elbow,.061,.065,.023)
 ell(down,elbow,wrist,.047,.048,.02)
 hand_mesh.location=center
 axle=V((0,cos(ang),math.sin(ang)))
 place(grip,center-axle*.125,center+axle*.125,.016)
 for p,s in zip(plates,(-1,1)):
  pos=center+axle*.118*s
  place(p,pos-axle*.032,pos+axle*.032,.075)
bpy.ops.object.camera_add(location=(3.5,2.3,1.94))
c=bpy.context.object
c.rotation_euler=(V((0,-.14,.74))-c.location).to_track_quat('-Z','Y').to_euler()
c.data.type='ORTHO';c.data.ortho_scale=1.94
scene.camera=c;scene.render.fps=15
for f in range(45):
 pose(f/45)
 scene.render.filepath=f'{OUT}/f{f:03d}.png'
 bpy.ops.render.render(write_still=True)
