"""Blender 4.3: blender -b -t 2 -P scripts/guide-render/render-supported-mobility.py -- /tmp/frames ankle
Repeat for hip. QUICK=1 renders a contact sheet sampling both sides.
Encode 15 fps, H.264 yuv420p faststart; use the supported start pose as the WebP poster.
This is a schematic, not a reconstruction of a social media video.
"""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, radians
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT, KIND=ARGS[:2]
assert KIND in {'ankle','hip'}, KIND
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
scene.display.render_aa='FXAA'
scene.render.resolution_x=scene.render.resolution_y=512
scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGB'
scene.render.fps=15
scene.view_settings.view_transform='Standard'
def mat(name, rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
skin=mat('Warm stone',(.50,.405,.35))
shoe=mat('Shoes',(.12,.17,.21))
sole=mat('Soles',(.47,.56,.61))
pants=mat('Charcoal fabric',(.045,.059,.078))
top=mat('Training shirt',(.105,.20,.21))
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
V=Vector
def b(name,p,s,m,bevel=.018): return box(name,p,s,m,bevel)
def mrod(n,a,z,r,m): return place(rod(n,m),a,z,r)
def unit(v): return v.normalized() if v.length>.000001 else V((1,0,0))
def ik(a,w,l1,l2,bias):
 d=w-a; D=d.length; dr=unit(d)
 d0=max(.025,min(D,l1+l2-.002))
 off=(l1*l1-l2*l2+d0*d0)/(2*d0)
 return a+off*dr+unit(bias-dr*bias.dot(dr))*math.sqrt(max(.00001,l1*l1-off*off))
def new(n,m): return sphere(n,(0,0,0),(1,1,1),m)
def ball(o,p,s): o.location=p;o.scale=s
def toe_pos(a):return V((a.x,a.y+.052,.067))
b('Floor',(0,0,-.07),(100,100,.14),ground,0)
b('Nonslip standing mat',(0,.04,-.008),(1.00,1.30,.025),rubber,.008)
parts={n:new(n,m) for n,m in [
 ('Torso',top),('Abdomen',top),('Pelvis',pants),('Neck',skin),('Head',skin),('Hair',pants),('Nose',skin),('Target',top_hi)]}
limbs={}
for i in (-1,1):
 limbs[i]={n:new(n,m) for n,m in [
  ('Delt',skin),('Upper arm',skin),('Elbow',skin),('Forearm',skin),('Hand',skin),
  ('Thigh',pants),('Knee',skin),('Lower leg',skin),('Calf',skin),('Shoe',shoe),('Outsole',sole)]}

support = V((-.48,.16,1.05))
b('Stable support post',(-.48,.16,.50),(.092,.10,1.00),steel)
b('Broad support base',(-.57,.16,.038),(.25,.36,.076),steel)
b('Support grip',(-.48,.135,1.01),(.17,.31,.070),edge)
def smooth(t):
 return .5-.5*math.cos(math.pi*max(0,min(t,1)))

def pose(t):
 # Alternate after returning, not while loading a knee. In the ankle clip
 # each shoe only rises during its own step to swap the leading foot.
 s=1 if t<3.6 else -1
 cycle=t%3.6
 q=smooth((cycle-.13)/.85)*(1-smooth((cycle-1.17)/1.03))
 switch=smooth((cycle-2.28)/1.19)
 if KIND=='ankle':
  lead={i:(.29 if i==s else -.18) for i in (-1,1)}
  # Sequential stepping via an intermediate square stance, guaranteeing one planted foot.
  progress={s:smooth(switch*2),-s:smooth(switch*2-1)}
  ankle={i:V((i*.145,lead[i]+(.47 if i!=s else -.47)*progress[i],.105 + .11*math.sin(math.pi*progress[i]))) for i in (-1,1)}
  H=V((0,.042+.18*q,.905-.04*q))
  N=H+V((.006,.032+.077*q,.49))
 else:
  ankle={i:V((i*.34,.02,.105)) for i in (-1,1)}
  H=V((s*.19*q,.005+.075*q,.905-.045*q))
  N=H+V((-s*.045*q,.022+.017*q,.49))
 return H,N,ankle,s,q

def animate(t):
 H,N,ankle,s,q=pose(t)
 Z=V((0,0,1))
 ball(parts['Pelvis'],H,(.157,.101,.112))
 ell(parts['Abdomen'],H+.058*Z,N-.125*Z,.135,.101,.039)
 ell(parts['Torso'],H+.145*Z,N-.026*Z,.176,.108,.061)
 ell(parts['Neck'],N-.023*Z,N+.105*Z,.047,.046,.006)
 hd=N+V((0,.011,.158))
 ball(parts['Head'],hd,(.076,.082,.109))
 ball(parts['Hair'],hd+.061*Z,(.078,.081,.057))
 ball(parts['Nose'],hd+V((0,.079,-.008)),(.014,.028,.021))
 # Emphasize the working lower leg, without concealing the joint or shoe.
 parts['Target'].hide_render=True
 for i,d in limbs.items():
  sh=N+V((i*.169,0,-.059))
  wr=support if i==-1 else H+V((.219,.036,-.018))
  elbow=ik(sh,wr,.273,.255,V((i*.29,-.37,-.31)))
  ball(d['Delt'],sh,(.068,.068,.066))
  ell(d['Upper arm'],sh,elbow,.050,.051,.023)
  ball(d['Elbow'],elbow,(.042,.042,.043))
  ell(d['Forearm'],elbow,wr,.041,.039,.020)
  ball(d['Hand'],wr,(.044,.048,.036))
  h=H+V((i*.097,0,-.020)); a=ankle[i]
  knee=ik(h,a,.435,.409,V((.10*i,1,0)))
  ell(d['Thigh'],h,knee,.075,.078,.035)
  ball(d['Knee'],knee,(.056,.054,.053))
  ell(d['Lower leg'],knee,a,.047,.045,.022)
  ell(d['Calf'],knee+(a-knee)*.14,knee+(a-knee)*.63,.045,.048,.022)
  ball(d['Shoe'],a+V((0,.032,-.045)),(.066,.132,.049))
  ball(d['Outsole'],a+V((0,.032,-.089)),(.065,.127,.013))
bpy.ops.object.camera_add(location=(-3.9,1.83,1.91) if KIND=='ankle' else (1.21,5.75,2.10))
cam=bpy.context.object
cam.rotation_euler=(V((-.08,.09,.86))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'; cam.data.ortho_scale=2.06; scene.camera=cam
for frame in range(108):
 if os.getenv('QUICK') and frame not in (0,15,28,44,54,69,82,99): continue
 animate(frame/15)
 scene.render.filepath=os.path.join(OUT,'f%03d.png'%frame)
 bpy.ops.render.render(write_still=True)
