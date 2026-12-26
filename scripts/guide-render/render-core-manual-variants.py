"""Three original 3D core guide loops; movements from Entreno 4.0.50 written guides.
Use: blender -b -t 3 -P render-core-manual-variants.py -- SLUG OUT
Render at 12 fps, 48 frames; encode silent H264 loop (ffmpeg).
No external media used. Exact names mapped by core-manual-assets.json.
"""
import bpy,sys,os,math
from mathutils import Vector as V
from math import sin,cos,pi,sqrt
SLUG,OUT=sys.argv[sys.argv.index('--')+1:]
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH'
s=sc.display.shading;s.light='STUDIO';s.studio_light='paint.sl';s.color_type='MATERIAL'
s.show_shadows=True;s.show_cavity=True;s.cavity_type='BOTH';s.curvature_ridge_factor=.20;s.curvature_valley_factor=.36
s.cavity_valley_factor=.8;s.background_type='WORLD';sc.world.color=(.054,.061,.080);sc.display.render_aa='5'
sc.render.resolution_x=sc.render.resolution_y=512;sc.render.resolution_percentage=100;sc.render.image_settings.color_mode='RGB';sc.render.fps=12
sc.view_settings.view_transform='Standard'
def mat(name, rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
skin=mat('Warm stone',(.45,.38,.34));shoe=mat('Shoes',(.12,.17,.21));sole=mat('Soles',(.45,.53,.57))
pants=mat('Charcoal fabric',(.055,.069,.086));top=mat('Training shirt',(.072,.265,.235))
dark=mat('Rubber',(.032,.045,.06));edge=mat('Steel',(.21,.30,.36));metal=mat('Posts',(.086,.125,.17));floor=mat('Floor',(.034,.047,.071))
def attr(o,n,m):
 o.name=n;o.data.materials.append(m);return o
def sphere(n,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12)
 o=attr(bpy.context.object,n,m)
 for f in o.data.polygons:f.use_smooth=True
 return o
def box(n,p,size,m,r=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=attr(bpy.context.object,n,m);o.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  z=o.modifiers.new('Corners','BEVEL');z.width=r;z.segments=3;o.modifiers.new('Smooth normals','WEIGHTED_NORMAL')
 return o
def rod(n,m,a,b,r):
 bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=(V(b)-V(a)).length,location=(V(a)+V(b))/2)
 o=attr(bpy.context.object,n,m);o.rotation_euler=(V(b)-V(a)).to_track_quat('Z','Y').to_euler();return o
def ball(o,p,shape):
 o.location=p;o.scale=shape
def seg(o,a,b,r1,r2,extra=0):
 a,b=V(a),V(b);d=b-a;o.location=(a+b)/2;o.scale=(r1,r2,d.length/2+extra);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def orient(o,F,U):
 o.rotation_euler=V(F).to_track_quat('Y','Z').to_euler()
def ease(t):
 return t*t*(3-2*t)
def rep(t,up=1.05,hold=.21,down=1.7,total=3.5):
 q=t-.11
 if q<0:return 0
 if q<up:return ease(q/up)
 q-=up
 if q<hold:return 1
 q-=hold
 return 1-ease(min(1,q/down))
box('Stage',(0,0,-.065),(80,80,.12),floor,0)
torso=sphere('Torso',top); hip=sphere('Hips',pants);neck=sphere('Neck',skin);head=sphere('Head',skin)
nose=sphere('Nose',skin);hair=sphere('Hair',pants)
limbs={i:[sphere(n,m) for n,m in [('Upper arm',skin),('Elbow',skin),('Lower arm',skin),('Hand',skin),('Thigh',pants),('Knee',skin),('Lower leg',skin),('Foot',shoe),('Sole',sole)]] for i in (-1,1)}
def draw(H,S,F,JK,arms,feet=None):
 H,S,F=V(H),V(S),V(F)
 base=V((0,0,0))
 H+=base;S+=base
 U=(S-H).normalized();F=(F-U*F.dot(U)).normalized()
 seg(torso,H,S,.185,.132,.078)
 seg(hip,H-U*.062,H+U*.095,.170,.112,.075)
 hp=S+U*.198
 seg(neck,S,S+U*.109,.053,.058,.024)
 seg(head,hp-U*.080,hp+U*.075,.089,.100,.024)
 seg(hair,hp+U*.031-F*.018,hp+U*.075-F*.028,.091,.078,.024)
 ball(nose,hp+F*.089,(.019,.026,.020))
 for i,j in enumerate((-1,1)):
  ue,e,fe,h,th,k,sh,foot,fs=limbs[j]
  o=V((j*.184,0,0));a=S+o
  el,wr=(V(p)+base for p in arms[i]);K,A=(V(p)+base for p in JK[i])
  seg(ue,a,el,.054,.055,.022);ball(e,el,(.049,.049,.05));seg(fe,el,wr,.042,.046,.025);ball(h,wr,(.037,.037,.043))
  seg(th,H+V((j*.088,0,0)),K,.080,.087,.032);ball(k,K,(.060,.058,.059));seg(sh,K,A,.058,.063,.023)
  if feet is None:
   tip=A+V((0,.135,-.027));heel=A+V((0,-.055,-.031))
  else:
   d=V(feet[i]).normalized();tip=A+d*.135;heel=A-d*.056
  seg(foot,heel,tip,.062,.048,.025)
  soleoff=V((0,0,-.026))
  seg(fs,heel+soleoff,tip+soleoff,.059,.025,.011)
def calleg(h,a,L1=.401,L2=.391,forward=1):
 h,a=V(h),V(a);d=a-h;D=d.length;u=d.normalized()
 x=(L1*L1-L2*L2+D*D)/(2*max(D,.001))
 d1=V((0,forward,0));p=(d1-u*d1.dot(u)).normalized()
 return h+u*x+p*sqrt(max(0,L1*L1-x*x))
def cam(position,focus,scale):
 bpy.ops.object.camera_add(location=position);o=bpy.context.object
 o.rotation_euler=(V(focus)-o.location).to_track_quat('-Z','Y').to_euler()
 o.data.type='ORTHO';o.data.ortho_scale=scale;sc.camera=o
def side(x,y,z):return (x,y,z)

# Bench/mat equipment matches each written instruction, without extra gear.
matcolor=mat('Exercise mat',(.04,.115,.132))
if SLUG in ('crunch-inverso','tijeras-verticales-tumbado'):
 box('Exercise mat',(0,.015,.025),(.66,1.96,.045),matcolor,.018)
else:
 box('Seat',(0,-.05,.47),(.75,.56,.095),dark,.045)
 box('Support beam',(0,-.05,.26),(.44,.07,.07),metal,.018)
 for x in (-.26,.26):
  rod('Bench leg',metal,(x,-.23,.047),(x,-.23,.425),.035)
  rod('Bench leg',metal,(x,.16,.047),(x,.16,.425),.035)
  box('Bench feet',(x,-.23,.04),(.13,.14,.045),dark,.01)
  box('Bench feet',(x,.16,.04),(.13,.14,.045),dark,.01)

def leg_from_angles(H, i, thigh_angle, calf_angle):
 # Angles in sagittal plane, measured from forward horizontal.
 start=V(H)+V((i*.088,0,0))
 K=start+V((0,.397*cos(thigh_angle),.397*sin(thigh_angle)))
 A=K+V((0,.383*cos(calf_angle),.383*sin(calf_angle)))
 return (K,A)

def floor_arms():
 # Both arms have continuous floor contact along the sides; no shoulder lift.
 return [((i*.213,-.30,.117),(i*.218,.006,.112)) for i in (-1,1)]

def reverse_crunch(t):
 # A slow pelvic curl, NOT a conventional crunch: shoulders and head remain supported.
 # One smooth cycle starts at bent-knee tabletop and ends at the same position.
 q=(1-cos(2*pi*t))/2
 H=V((0,.12-.11*q,.187+.082*q))
 S=V((0,-.418,.192))
 thigh=math.radians(92+43*q)
 calf=thigh-math.radians(90)
 legs=[leg_from_angles(H,i,thigh,calf) for i in (-1,1)]
 # Ankles stay relaxed, shoe long axis approximately aligned above the shin.
 feet=[(0,cos(calf+.70),sin(calf+.70))]*2
 draw(H,S,(0,0,1),legs,floor_arms(),feet)
 # Explicitly anchor neck/head at shoulder end; keep it on mat while pelvis curls.
 n=V((0,S.y-.105,.190));hp=V((0,S.y-.203,.194))
 seg(neck,S,n,.053,.058,.024);seg(head,hp+V((0,.077,0)),hp+V((0,-.075,0)),.089,.100,.024)
 seg(hair,hp+V((0,.031,-.018)),hp+V((0,-.071,-.028)),.091,.078,.024)
 ball(nose,hp+V((0,0,.089)),(.019,.026,.020))

def vertical_scissors(t):
 # One leg rises as the other falls; the pelvis is held fixed and both remain above floor.
 H=V((0,.025,.187));S=V((0,-.512,.192))
 wave=sin(2*pi*t)
 legs=[];feet=[]
 for i in (-1,1):
  a=math.radians(51+i*19*wave)
  b=a-math.radians(5)
  legs.append(leg_from_angles(H,i,a,b))
  feet.append((0,cos(b+.65),sin(b+.65)))
 draw(H,S,(0,0,1),legs,floor_arms(),feet)

def seated_pedal(t):
 # Hands remain on seat edges, torso quiet, ankles describe small alternating ellipses.
 H=V((0,-.035,.609));S=V((0,-.18,1.139))
 legs=[];feet=[];arms=[]
 for i in (-1,1):
  phase=2*pi*t + (pi if i==1 else 0)
  base=H+V((i*.088,0,0))
  A=V((i*.115,.54+.155*cos(phase),.51+.105*sin(phase)))
  d=A-base;D=d.length;u=d.normalized()
  L1,L2=.397,.383
  proj=(L1*L1-L2*L2+D*D)/(2*D)
  p=(V((0,0,1))-u*u.z).normalized()
  K=base+u*proj+p*sqrt(max(0,L1*L1-proj*proj))
  legs.append((K,A))
  feet.append((0,1,-.12))
  arms.append(((i*.232,-.14,.842),(i*.294,-.055,.565)))
 draw(H,S,(0,1,0),legs,arms,feet)

if SLUG=='crunch-inverso':
 cam((3.45,1.45,2.24),(0,-.005,.42),2.02);pose=reverse_crunch
elif SLUG=='tijeras-verticales-tumbado':
 cam((3.1,1.90,2.23),(0,.00,.42),2.08);pose=vertical_scissors
elif SLUG=='pedaleo-sentado-con-apoyo':
 cam((3.25,1.93,2.01),(0,.155,.75),1.99);pose=seated_pedal
else:
 raise ValueError(SLUG)
for f in range(48):
 if os.environ.get('QUICK') and f not in (0,12,24,36):continue
 pose(f/48)
 sc.render.filepath=f'{OUT}/f{f:03d}.png'
 bpy.ops.render.render(write_still=True)
