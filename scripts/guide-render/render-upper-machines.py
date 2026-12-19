"""Render a unique 512×512 upper-body guide: blender -b -t 2 -P scripts/guide-render/render-upper-machines.py -- /tmp/frames variant
Encode f%03d.png at 12 fps (36 frames per rep); use f013.png for the WebP poster.
"""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, radians
OUT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/aperturas'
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
scene.display.render_aa='5'
scene.render.resolution_x=scene.render.resolution_y=512
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGB'
scene.render.fps=18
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
box('Platform',(0,0,-.067),(200,200,.12),ground,0)
variant=sys.argv[sys.argv.index('--')+2]
seat=variant not in ('triceps-overhead-rope','face-pull-cable')
rear=variant in ('reverse-pec-deck','hammer-machine-row')
direction=-1 if rear else 1
hip=Vector((0,0,.61 if seat else .96))
neck=hip+Vector((0,0,.57))
ell(sphere('Torso',hip,(1,1,1),top),hip,neck,.203,.13,.04)
sphere('Hips',hip,(.172,.126,.125),pants)
sphere('Neck',neck+Vector((0,0,.035)),(.068,.069,.088),skin)
head=neck+Vector((0,.025*direction,.158))
sphere('Head',head,(.093,.089,.12),skin)
sphere('Hair',head+Vector((0,-.025*direction,.053)),(.099,.079,.083),pants)
sphere('Nose',head+Vector((0,.087*direction,0)),(.021,.026,.021),skin)
for i in (-1,1):
 sphere('Ear',head+Vector((i*.088,.015*direction,0)),(.016,.021,.031),skin)
 h=hip+Vector((i*.105,0,0))
 k=Vector((i*.16,.31*direction if seat else i*.20,.53))
 a=Vector((i*.17,k.y if seat else i*.30,.12))
 ell(sphere('Thigh',h,(1,1,1),pants),h,k,.084,.084,.045)
 ell(sphere('Shin',k,(1,1,1),skin),k,a,.057,.056,.043)
 sphere('Shoe',a+Vector((0,.041*direction,-.055)),(.069,.13,.056),shoe)
 box('Sole',(a.x,a.y+.041*direction,.026),(.134,.235,.039),sole)
def staticrod(n,a,b,r,m=steel):return place(rod(n,m),a,b,r)
if seat:
 box('Seat',(0,0,.50),(.42,.38,.10),rubber)
 box('Seat support',(0,0,.23),(.073,.080,.40),edge)
 box('Chest pad' if rear else 'Back pad',(0,-.153,.88),(.32,.105,.46),rubber)
else:
 pulleyY=-.88 if variant=='triceps-overhead-rope' else .97
 pulleyZ=1.77 if variant=='triceps-overhead-rope' else head.z  # Face pull: align the axle with nose/ears.
 box('Cable housing',(0,pulleyY,1.055),(.25,.20,2.09),steel)
 for z in (.24,.315,.390,.465,.54,.615):
  box('Weight plate',(0,pulleyY+.111,z),(.157,.029,.062),edge,.007)
 # Mount the face-pull sheave outside the tower, towards the exerciser.
 # Otherwise the tower hides the pulley and the visible cable starts lower.
 if variant=='face-pull-cable':
  box('Pulley carriage',(0,pulleyY-.15,pulleyZ),(.155,.15,.152),edge)
 anchor=Vector((0,pulleyY-.24 if variant=='face-pull-cable' else pulleyY,pulleyZ))
 staticrod('Pulley',anchor+Vector((-.048,0,0)),anchor+Vector((.048,0,0)),.066,ring)
 cable=rod('Cable',cablemat)
 for x in (-.39,.39):box('Cable base',(x,pulleyY,.062),(.76,.39,.12),steel)
limbs={}
for i in (-1,1):
 sh=neck+Vector((i*.185,0,-.084))
 sphere('Deltoid',sh,(.072,.071,.078),skin)
 limbs[i]=(sh,sphere('Upper arm',sh,(1,1,1),skin),sphere('Elbow',sh,(.049,.05,.049),skin),sphere('Forearm',sh,(1,1,1),skin),sphere('Hand',sh,(.047,.043,.049),skin),rod('Handle',rubber),rod('Lever or rope',edge if seat else rubber),rod('Lever support',steel))
 if seat:
  if variant in ('pec-deck','reverse-pec-deck'): pivot=Vector((i*.36,-.30,1.42))
  elif variant=='lateral-raise-machine':pivot=Vector((i*.33,0,1.03))
  elif variant=='hammer-machine-row':pivot=Vector((i*.61,-.69,1.35))
  else:pivot=Vector((i*.54,-.51,1.41))
  box('Side rail',(i*.58,-.34,.80),(.12,.14,1.54),steel)
  box('Foot rail',(i*.58,0,.057),(.22,1.41,.11),steel)
  staticrod('Pivot support',(i*.58,-.34,pivot.z),pivot,.049)
  staticrod('Axle',pivot+Vector((-.064,0,0)),pivot+Vector((.064,0,0)),.048,ring)
  if variant=='hammer-machine-row':
   d=limbs[i]
   limbs[i]=(*d,*(rod('Plate',rubber) for j in range(2)))
def pose(p):
 wrists=[]
 for i,data in limbs.items():
  sh,up,elbow,low,hand,grip,arm,link,*plates=data
  V=lambda x,y,z:Vector((i*x,y,z))
  if variant=='pec-deck':
   t=radians(11+80*p)
   el=sh+V(.29*cos(t),.29*sin(t),-.024)
   wr=el+V(.265*cos(t+.34),.265*sin(t+.34),-.015)
   pt=V(.36,-.30,1.42); contact=wr
  elif variant=='reverse-pec-deck':
   t=radians(81-84*p)
   el=sh+V(.29*cos(t),-.29*sin(t),-.019)
   wr=el+V(.261*cos(t+.16),-.261*sin(t+.16),-.016)
   pt=V(.36,-.30,1.42); contact=wr
  elif variant=='lateral-raise-machine':
   t=radians(10+72*p)
   el=sh+V(.29*sin(t),.035,-.29*cos(t))
   wr=el+V(.02,.234,.100)
   pt=V(.33,0,1.03);contact=el+V(.015,0,-.055)
  elif variant=='shoulder-press-machine':
   t=radians(-49+113*p)
   el=sh+V(.286*cos(t),.051,.286*sin(t))
   wr=el+V(-.10*p,.048,.254)
   pt=V(.54,-.51,1.41);contact=wr
  elif variant=='hammer-machine-row':
   t=radians(73-135*p)
   el=sh+V(.107,-.264*sin(t),-.264*cos(t))
   u=radians(85-27*p)
   wr=el+V(.015,-.256*sin(u),.256*cos(u))
   pt=V(.61,-.69,1.35);contact=wr
  elif variant=='triceps-overhead-rope':
   el=sh+V(.079,.154,.231)
   t=radians(-128+169*p)
   wr=el+V(.011,.264*sin(t),.264*cos(t))
  else:
   # Face pull: keep limb lengths fixed. The hands approach either side
   # of the face at ear height; they do not finish wide above the head.
   el=sh+V(.038+.245*p,.273-.255*p,.038+.102*p).normalized()*.29
   fore=V(.018-.239*p,.26236-.211*p,.01835+.122*p).normalized()*.263
   wr=el+fore
  wrists.append(wr)
  if not seat: link.hide_render=True
  hand.location=wr
  elbow.location=el
  ell(up,sh,el,.060,.057,.025)
  ell(low,el,wr,.045,.045,.024)
  if seat:
   mid=Vector((contact.x,contact.y-.10*direction,pt.z))
   place(arm,pt,mid,.034);place(link,mid,contact,.030)
   axis=V(.071,0,0) if variant=='shoulder-press-machine' else V(0,0,.068)
   if variant=='lateral-raise-machine':
    place(grip,contact+V(0,-.105,0),contact+V(0,.105,0),.054)
   else:place(grip,wr-axis,wr+axis,.023)
   if plates:
    for j,plate in enumerate(plates):
     c=mid+(contact-mid)*.38+V(.078+j*.053,0,0)
     place(plate,c+V(.025,0,0),c-V(.025,0,0),.155-j*.012)
  else:
   hub=(wrists[0]+wr)/2 if i==1 else None
 if not seat:
  junction=(wrists[0]+wrists[1])/2
  junction+=(anchor-junction).normalized()*.19
  place(cable,anchor,junction,.009)
  for index,i in enumerate((-1,1)):
   wr=wrists[index]; _,_,_,_,_,grip,arm,*_=limbs[i]
   place(arm,junction,wr,.016)
   place(grip,wr+Vector((-.023,0,.023)),wr+Vector((.023,0,-.023)),.033)
theta=(.95,-1.0 if rear else .85)
if variant=='triceps-overhead-rope':theta=(1.25,.82)
if variant=='face-pull-cable':theta=(1.4,.55)
bpy.ops.object.camera_add(location=(theta[0]*3,theta[1]*4,2.13))
c=bpy.context.object;c.data.type='ORTHO';c.data.ortho_scale=2.58
c.rotation_euler=(Vector((0,0,.95 if seat else 1.05))-c.location).to_track_quat('-Z','Y').to_euler()
scene.camera=c
for f in range(36):
 p=.5-.5*cos(f*math.tau/36)
 pose(p);scene.render.filepath=f'{OUT}/f{f:03d}.png';bpy.ops.render.render(write_still=True)
