"""Blender Workbench guidance loops. CLI: blender -b -t 7 -P this.py -- slug /tmp/rendered
Encode at 18fps: ffmpeg -framerate 18 -i /tmp/rendered/f%03d.png -c:v libx264
-pix_fmt yuv420p -crf 21 -movflags +faststart output.mp4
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
sc.render.resolution_x=sc.render.resolution_y=512;sc.render.resolution_percentage=100;sc.render.image_settings.color_mode='RGB';sc.render.fps=18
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
 base=V((0,0,.114 if SLUG=='cinta-ritmo-comodo' else 0))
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
  soleoff=V((0,0,-.057)) if SLUG in ('sentadilla-aire','sentadilla-goblet-sin-banco','cinta-ritmo-comodo','marcha-rapida-sitio','paseo-granjero') else (V((0,0,-.036)) if SLUG=='flexiones-inclinadas' else -.026*F)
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
def apply_legraise(q):
 # Torso and pelvis on mat; knees soft, lift both legs as one unit from hips.
 H=(0,.035,.185);S=(0,-.495,.195)
 legs=[];feet=[];arms=[]
 a=.112+q*1.455;b=a-.105
 for i in (-1,1):
  K=V((i*.087,.035+.397*cos(a),.185+.397*sin(a)))
  A=K+V((0,.383*cos(b),.383*sin(b)))
  legs.append((K,A));feet.append((0,cos(a+.65),sin(a+.65)))
  arms.append(((i*.208,-.23,.105),(i*.205,.052,.092)))
 draw(H,S,(0,0,1),legs,arms,feet)
def apply_bridge(q):
 S=(0,-.535,.190);H=(0,-.034+.055*q,.188+.31*q)
 legs=[];arms=[]
 for i in (-1,1):
  A=V((i*.135,.57,.114))
  K=calleg((i*.088,H[1],H[2]),A,.405,.394)
  # Pick higher knee solution while supine.
  Kz=calleg((i*.088,H[1],H[2]),A,.405,.394,-1)
  if Kz.z>K.z: K=Kz
  legs.append((K,A));arms.append(((i*.199,-.27,.112),(i*.206,.016,.084)))
 draw(H,S,(0,0,1),legs,arms)
def apply_squat(q):
 H=(0,-.04-.21*q,.89-.42*q);S=(0,.006+.025*q,1.44-.49*q)
 legs=[];arms=[]
 for i in (-1,1):
  A=(i*.177,.004,.117)
  K=calleg((i*.088,H[1],H[2]),A,.405,.390)
  legs.append((K,A))
  arms.append(((i*.219,.079+.21*q,1.142-.30*q),(i*.188,.226+.22*q,.943-.052*q)))
 draw(H,S,(0,1,0),legs,arms)
def apply_goblet(q):
 H=(0,-.04-.21*q,.89-.42*q);S=(0,.006+.025*q,1.44-.49*q)
 # Both palms cup the upper head. One vertical dumbbell remains centered,
 # close to the sternum and follows the torso at the same cadence.
 z=S[2]-.085
 y=S[1]+.224
 legs=[];arms=[]
 for i in (-1,1):
  A=(i*.177,.004,.117)
  K=calleg((i*.088,H[1],H[2]),A,.405,.390)
  legs.append((K,A))
  arms.append(((i*.173,y-.035,z-.233),(i*.076,y,z+.009)))
 goblet.location=(0,y,z)
 draw(H,S,(0,1,0),legs,arms)
def apply_incline(q):
 # Rigid plank line pivots about floor toes. Palms are fixed on raised bench.
 H=(0,-.44+.032*q,.61-.13*q);S=(0,-.010+.110*q,.858-.218*q)
 legs=[];arms=[]
 for i in (-1,1):
  A=(i*.108,-1.06,.125);K=(i*.102,-.75+.015*q,.379-.092*q)
  W=(i*.208,.185,.568)
  E=(i*(.220+.084*q),.040-.135*q,.746-.121*q)
  legs.append((K,A));arms.append((E,W))
 draw(H,S,(0,1,-.8),legs,arms,[(0,.83,-.55)]*2)
def apply_pullups(q):
 # Fixed hands on elevated bar; symmetric overhand grip, drive elbows down.
 H=(0,-.116,.948+.434*q);S=(0,-.106,1.490+.452*q)
 legs=[];arms=[]
 for i in (-1,1):
  legs.append(((i*.098,-.129-q*.021,.612+q*.434),(i*.098,-.181-q*.035,.278+q*.434)))
  W=(i*.303,.057,2.071)
  E=(i*(.247+.100*q),.052-.109*q,1.790+.005*q)
  arms.append((E,W))
 draw(H,S,(0,1,0),legs,arms)
def apply_gait(t,mode):
 # Fixed camera; treadmill pace demonstrated against the passing belt.
 w=2*pi*t
 H=(0,0,.867+.018*cos(2*w));S=(0,.036,1.421+.018*cos(2*w))
 legs=[];arms=[]
 for i in (-1,1):
  a=w if i==-1 else w+pi
  if mode=='marcha':
   raiseK=max(0,sin(a))
   A=(i*.133,.02+.130*raiseK,.112+.29*raiseK)
  else:
   A=(i*.133,.24*cos(a),.112+.145*max(0,sin(a)))
  K=calleg((i*.088,0,H[2]),A,.402,.391)
  legs.append((K,A))
  swing=sin(a)
  if mode=='granjero':
   E=(i*.238,.041+.013*swing,1.13+H[2]-.867)
   W=(i*.251,.044+.018*swing,.874+H[2]-.867)
   props[i].location=(W[0],W[1],W[2]-.066)
  elif mode=='cinta':
   E=(i*.243,.019+.105*swing,1.131+H[2]-.867);W=(i*.236,.163+.145*swing,.939+H[2]-.867)
  else:
   E=(i*.238,-.017-.101*swing,1.162+H[2]-.867);W=(i*.222,.169-.179*swing,1.083+H[2]-.867)
  arms.append((E,W))
 draw(H,S,(0,1,0),legs,arms)
def treadmill():
 box('Treadmill bed',(0,0,.047),(.762,1.562,.108),metal)
 box('Belt',(0,0,.100),(.568,1.430,.025),dark,.014)
 for i in (-1,1):
  box('Deck side',(i*.327,0,.118),(.062,1.498,.049),edge)
  rod('Console rail',metal,(i*.288,.609,.119),(i*.288,.655,1.102),.026)
  rod('Handle rail',metal,(i*.288,.655,1.102),(i*.288,.240,1.102),.025)
 box('Console',(0,.645,1.121),(.54,.175,.087),metal,.027)
 box('Console display',(0,.621,1.167),(.246,.093,.012),top,.006)
def bench():
 box('Bench pad',(0,.289,.525),(.575,.38,.080),dark,.031)
 for i in (-1,1):
  box('Bench stand',(i*.210,.289,.262),(.067,.12,.514),metal,.015)
  box('Bench base',(i*.210,.275,.045),(.128,.413,.084),metal,.024)
def pullbar():
 for i in (-1,1):
  rod('Upright',metal,(i*.61,.145,.03),(i*.61,.145,2.074),.037)
  box('Feet',(i*.61,.145,.04),(.19,.65,.072),metal,.021)
 rod('Overhand bar',edge,(-.615,.057,2.071),(.615,.057,2.071),.022)
 box('Brace',(0,.155,.182),(1.26,.055,.063),metal,.013)
def farmer():
 for i in (-1,1):
  x=bpy.data.objects.new('Hand follows one bell',None);bpy.context.collection.objects.link(x);props[i]=x
  for o in [rod('Dumbbell rod',edge,(0,-.108,0),(0,.108,0),.017),rod('Head',dark,(0,-.12,0),(0,-.068,0),.058),rod('Head',dark,(0,.068,0),(0,.12,0),.058),rod('Handle riser',edge,(0,0,0),(0,0,.065),.020)]:
   o.parent=x
goblet=None
if SLUG=='sentadilla-goblet-sin-banco':
 goblet=bpy.data.objects.new('Single vertical dumbbell',None)
 bpy.context.collection.objects.link(goblet)
 for ob in (rod('Goblet dumbbell steel grip',edge,(0,0,-.185),(0,0,.025),.021),
            rod('Goblet dumbbell upper head',dark,(0,0,-.025),(0,0,.044),.089),
            rod('Goblet dumbbell lower head',dark,(0,0,-.213),(0,0,-.150),.089)):
  ob.parent=goblet
props={}
flat=SLUG in ('elevacion-piernas-tumbado','puente-gluteos')
if flat:
 box('Exercise mat',(0,-.028,.02),(.75,1.96,.039),metal,.035)
 cam((3.3,1.53,2.04),(0,-.01,.48),2.67)
elif SLUG=='flexiones-inclinadas':
 bench();cam((3.28,1.17,2.23),(0,-.45,.48),2.55)
elif SLUG=='dominadas-controladas':
 pullbar();cam((2.99,5.41,2.68),(0,.07,1.067),2.67)
else:
 if SLUG=='cinta-ritmo-comodo':treadmill()
 if SLUG=='paseo-granjero':farmer()
 cam((3.3,4.65,2.63),(0,.02,.89),2.34)
poses={
'elevacion-piernas-tumbado':apply_legraise,'puente-gluteos':apply_bridge,'sentadilla-aire':apply_squat,
'sentadilla-goblet-sin-banco':apply_goblet,'flexiones-inclinadas':apply_incline,'dominadas-controladas':apply_pullups,
}
modes={'cinta-ritmo-comodo':'cinta','paseo-granjero':'granjero','marcha-rapida-sitio':'marcha'}
N=62 if SLUG in poses else 34
if SLUG=='cinta-ritmo-comodo':
 bpy.ops.object.select_all(action='DESELECT')
 markers=[box('Belt tick',(0,0,.113),(.460,.011,.002),edge,0) for i in range(8)]
elif SLUG=='paseo-granjero':
 markers=[box('Moving track dash',(k*.39,0,.006),(.034,.105,.004),edge,.002) for k in (-1,1) for j in range(10)]
else:markers=[]
for i in range(N):
 if os.environ.get('QUICK') and i not in [0,N//4,N//3,N//2,3*N//4,N-1]:continue
 if SLUG in poses:poses[SLUG](rep(i/18.))
 else:
  apply_gait(i/N,modes[SLUG])
  if SLUG=='cinta-ritmo-comodo':
   for j,marker in enumerate(markers):
    marker.location.y=((j*.175-1.4*i/N)%1.4)-.70
    # fade by narrowing at both ends, so wrapping is not a visual jump.
    marker.scale.x=max(0,min(1,(.70-abs(marker.location.y))/.09))
  elif SLUG=='paseo-granjero':
   for j,marker in enumerate(markers):
    marker.location.y=(((j%10)*.25-1.00*i/N)%2.5)-1.25
    marker.scale.x=max(0,min(1,(1.25-abs(marker.location.y))/.13))
 sc.render.filepath=f'{OUT}/f{i:03d}.png'
 bpy.ops.render.render(write_still=True)
