"""Render: blender -b -t 4 -P render-apex-forearm.py -- OUT KIND.
KIND: neutro, inverso, extension, flexion, rotacion. Encode at 10 fps.
"""
import bpy, math, os, sys
from mathutils import Vector, Quaternion
from math import sin, cos, radians
OUT,KIND=sys.argv[sys.argv.index('--')+1:][:2]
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
standing=KIND=='inverso'
uni=KIND=='rotacion'
db=KIND in ('neutro','rotacion')
assert KIND in ('neutro','inverso','extension','flexion','rotacion')
V=nodel
if standing:
 hip=V((0,-.09,.95)); neck=V((0,-.09,1.53))
else:
 hip=V((0,-.61,.66)); neck=V((0,-.22,1.30))
def limb(n,a,b,w,d,col):
 o=sphere(n,(0,0,0),(1,1,1),col)
 ell(o,a,b,w,d,.025)
 return o
limb('Torso',hip,neck,.206,.147,top)
sphere('Pelvis',hip,(.177,.128,.126),pants)
sphere('Neck',neck,(.064,.064,.090),skin)
head=neck+V((0,.034,.130))
sphere('Head',head,(.095,.102,.128),skin)
sphere('Hair',head+V((0,-.027,.055)),(.097,.086,.088),pants)
sphere('Nose',head+V((0,.094,-.005)),(.024,.024,.032),skin)
for i in (-1,1):
 sphere('Ear',head+V((i*.091,.003,-.006)),(.019,.025,.035),skin)
 knee=V((i*.13,-.015,.47)) if standing else V((i*.19,-.27,.101))
 foot=V((i*.14,.004,.082)) if standing else V((i*.20,-.79,.085))
 limb('Thigh',hip+V((i*.104,0,-.03)),knee,.092,.096,pants)
 limb('Lower leg',knee,foot,.061,.067,pants)
 sphere('Foot',foot+V((0,.05 if standing else -.035,-.025)),(.064,.126,.052),shoe)
if not standing:
 box('Padded bench',(0,.03,.615),(.68,.72,.100),rubber,.033)
 box('Bench frame',(0,.032,.534),(.54,.65,.065),steel,.018)
 for yy in (-.23,.30):
  box('Bench legs',(0,yy,.271),(.098,.12,.54),steel)
  box('Bench feet',(0,yy,.032),(.66,.11,.056),rubber)
arms=[]
for i in (-1,1):
 sh=neck+V((i*.200,-.04,-.111))
 sphere('Sleeve',sh,(.081,.083,.09),top_hi)
 parts=[sphere(n,(0,0,0),(1,1,1),skin) for n in ('Upper arm','Forearm','Wrist','Palm','Thumb','Fingers')]
 gear=[rod('Dumbbell grip',edge),rod('Dumbbell plate',rubber),rod('Dumbbell plate',rubber)] if db and (not uni or i==1) else []
 arms.append((i,sh,parts,gear))
if not db:
 bar=[rod('EZ bar segment',edge) for i in range(7)]
 plates=[rod('EZ plate',rubber) for i in range(4)]
def pose(t):
 a=(1-cos(t*math.tau))*.5
 if standing:
  theta=radians(7+115*a)
  d=V((0,sin(theta),-cos(theta)))
 else:
  theta=radians(-12+42*a)
  d=V((0,cos(theta),sin(theta)))
 for i,sh,parts,gear in arms:
  upper,fore,wrist,palm,thumb,fingers=parts
  x=i*.251
  el=V((x,-.064,1.142)) if standing else V((x,-.245,.718))
  wr=el+d*.373 if standing else V((x,.385,.714))
  if uni and i<0:
   el=V((-.251,-.404,.741));wr=V((-.251,-.256,.671))
  u=(wr-el).normalized() if standing or (uni and i<0) else V((0,1,0))
  ell(upper,sh,el,.064,.064,.027);ell(fore,el,wr,.047,.051,.014)
  wrist.location=wr;wrist.scale=(.041,.037,.040)
  h=d if not uni else u
  if uni and i<0:h=u
  grip=wr+h*.091
  transverse=V((1,0,0))
  z=h.cross(transverse)*-1
  if KIND=='neutro': thumbdir=V((0,-sin(theta),cos(theta))); axle=thumbdir
  elif uni:
   angle=radians(-65+130*a) if i>0 else 0
   thumbdir=Quaternion(h,angle) @ V((0,0,1)); axle=thumbdir
  else: thumbdir=transverse*-i; axle=transverse
  palmface = z if KIND=='flexion' else -z
  if db:palmface=h.cross(thumbdir).normalized()*i
  ell(palm,wr,grip+palmface*.019,.041,.037,.018)
  ell(thumb,grip+thumbdir*.036+palmface*.014,grip+thumbdir*.047-palmface*.029,.013,.015,.010)
  ell(fingers,grip-thumbdir*.022-palmface*.023,grip+thumbdir*.015-palmface*.026,.025,.018,.016)
  if gear:
   spread=.144 if uni else .109
   place(gear[0],grip-axle*spread,grip+axle*spread,.015)
   for p,s in zip(gear[1:],(-1,1)):
    loc=grip+axle*spread*s
    place(p,loc-axle*.031,loc+axle*.031,.060 if uni else .067)
  if not db:
   def pt(xx,yy):return V((xx,grip.y,grip.z))+h*yy
   coords=[(-.60,0),(-.36,0),(-.14,0),(-.062,.057),(.062,.057),(.14,0),(.36,0),(.60,0)]
   for rod_,l,r in zip(bar,coords,coords[1:]):place(rod_,pt(*l),pt(*r),.013)
   for p,s,f in zip(plates,(-1,-1,1,1),(.50,.55,.50,.55)):
    place(p,pt(s*f-.024,0),pt(s*f+.024,0),.095 if f==.50 else .075)
target=V((0,.12,1.00)) if standing else V((0,-.06,.79))
bpy.ops.object.camera_add(location=(2.17,4.9,2.65) if standing else (2.57,3.88,2.51))
c=bpy.context.object
c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler()
c.data.type='ORTHO';c.data.ortho_scale=2.21 if standing else 1.74
scene.camera=c
for f in range(30):
 if os.environ.get('QUICK') and f not in (0,8,15,22):continue
 pose(f/30)
 scene.render.filepath=f'{OUT}/f{f:03d}.png'
 bpy.ops.render.render(write_still=True)
