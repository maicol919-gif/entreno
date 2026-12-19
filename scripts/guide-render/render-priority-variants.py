"""Mannequin demonstrations for the exact written cues; no source video reproduction.
Run with: blender -b -t 2 -P scripts/guide-render/render-priority-variants.py -- /tmp/frames external
QUICK=1 produces sparse key poses for visual inspection before encoding.
"""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, radians
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT, KIND=ARGS[:2]
assert KIND in {'external','internal','bench-core','preacher','decline','hammer'}, KIND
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

def smooth(t):return .5-.5*cos(math.pi*max(0,min(t,1)))
def coords(x,y,z):return V((x,y,z))
def pulse(t):return smooth((t-.16)/.95)*(1-smooth((t-1.42)/1.16))
def camera(position,target,zoom):
 bpy.ops.object.camera_add(location=position)
 cam=bpy.context.object
 cam.rotation_euler=(V(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.type='ORTHO';cam.data.ortho_scale=zoom;scene.camera=cam
def bar(name,a,b_,r,material=steel):return mrod(name,V(a),V(b_),r,material)
def incline_pad(name,a,z,w=0.32,d=.069):
 a,z=V(a),V(z);v=z-a
 o=b(name,(a+z)/2,(w,v.length,d),rubber)
 o.rotation_euler=(math.atan2(v.z,v.y),0,0)
 b(name+' base',(0,(a.y+z.y)/2,.031),(w+.08,v.length*.73,.062),steel)
 for p in (a,z):
  bar(name+' support',(p.x,p.y,.045),(p.x,p.y,p.z-.026),.025)
 return o
def flat_bench(y0=-.22,y1=.49,h=.49):
 b('Padded bench',(0,(y0+y1)/2,h-.045),(.38,y1-y0,.09),rubber)
 for y in (y0+.07,y1-.07):
  b('Bench foot',(0,y,.034),(.57,.105,.068),steel)
  b('Bench upright',(0,y,h*.47),(.053,.070,h*.88),steel)
def dumbbell(name):
 return (rod(name+' handle',edge),rod(name+' plate A',steel),rod(name+' plate B',steel))
def db_pose(objects,hand,axis):
 a=axis.normalized()
 place(objects[0],hand-a*.084,hand+a*.084,.019)
 for sign in (-1,1):
  p=hand+sign*.076*a
  place(objects[1 if sign<0 else 2],p-a*.020,p+a*.020,.050)
def visible(obj,show):obj.hide_render=not show
parts['Target'].hide_render=True
for limb in limbs.values():limb['Calf'].hide_render=True
torso_facing=coords(0,1,0);up=coords(0,0,1)
if KIND in ('external','internal'):
 pulley_x=-.875 if KIND=='external' else .875
 pulley=coords(pulley_x,.018,1.08)
 b('Pulley tower',(pulley_x,.025,.87),(.105,.18,1.74),steel)
 b('Tower foot',(pulley_x,.025,.03),(.35,.52,.06),steel)
 sphere('Elbow-height pulley',pulley,(.071,.068,.071),ring)
 cable=rod('Light resistance cable',cablemat)
 grip=rod('Single hand handle',edge)
 camera((2.3 if KIND=='external' else -2.52,4.7,1.85),(pulley_x*.28,.015,.88),2.20)
if KIND=='bench-core':
 flat_bench()
 camera((3.75,2.7,2.64),(0,-.39,.42),2.26)
if KIND=='preacher':
 incline_pad('Incline backrest',(0,.017,.902),(0,.48,.526),.40)
 weights=dumbbell('One dumbbell')
 camera((3.65,2.77,1.92),(0,.0,.83),1.96)
if KIND=='decline':
 incline_pad('Decline pad',(0,-.62,.354),(0,.42,.555),.37)
 bar('Leg anchor post',(0,.41,.075),(0,.53,.74),.044)
 for y,z in ((.42,.655),(.64,.551)):
  bar('Padded ankle roller',(-.22,y,z),(.22,y,z),.055,rubber)
 camera((3.65,-2.16,1.94),(0,.02,.57),1.88)
if KIND=='hammer':
 flat_bench(y0=-.48,y1=.092)
 incline_pad('Near vertical backrest',(0,-.309,.53),(0,-.345,1.108),.35)
 weights={i:dumbbell('Neutral grip dumbbell '+str(i)) for i in (-1,1)}
 camera((3.28,3.8,1.91),(0,.0,.74),1.70)
def pose(t):
 mode=KIND
 q=pulse(t%3.1)
 s=1 if t<3.1 else -1
 F=torso_facing;Z=up
 H=coords(0,0,.93);N=coords(0,0,1.42)
 J={i:coords(i*.105,0,.90) for i in (-1,1)}
 K={i:coords(i*.142,.043,.522) for i in (-1,1)}
 A={i:coords(i*.154,.017,.106) for i in (-1,1)}
 E={i:coords(i*.239,.014,1.103) for i in (-1,1)}
 W={i:coords(i*.263,.062,.859) for i in (-1,1)}
 shoe_dir={i:F for i in (-1,1)}
 if mode in ('external','internal'):
  a=math.radians(4+60*q) if mode=='external' else math.radians(27-64*q)
  E[1]=coords(.186,.020,1.08)
  W[1]=E[1]+coords(.268*sin(a),.268*cos(a),0)
  handle=W[1]+coords(0,.026,0)
  place(cable,pulley,handle,.009)
  place(grip,handle-coords(0,0,.053),handle+coords(0,0,.053),.019)
 if mode=='bench-core':
  H=coords(0,-.57,.485);N=coords(0,-.066,.686)
  for i in (-1,1):
   J[i]=H+coords(i*.092,0,-.031)
   E[i]=coords(i*.135,-.105,.535)
   W[i]=coords(i*.132,.165,.532)
   K[i]=coords(i*.104,-.932,.332)
   A[i]=coords(i*.113,-1.246,.112)
   shoe_dir[i]=coords(0,1,0)
  # Externally sweep just enough to stay on the same side of the bench,
  # and return to the start pose before the opposing foot moves.
  target=coords(s*.248,-.205,.398)
  A[s]=A[s].lerp(coords(s*.263,-.548,.220),q)
  a=A[s]; h=J[s]
  if q>0: K[s]=ik(h,a,.404,.389,K[s].lerp(target,q)-h)
 if mode=='preacher':
  H=coords(0,-.37,.91);N=coords(0,-.131,1.108)
  J={i:H+coords(i*.091,0,-.032) for i in (-1,1)}
  K={i:coords(i*.143,-.235,.515) for i in (-1,1)}
  A={i:coords(i*.155,-.362,.1) for i in (-1,1)}
  E={i:coords(i*.155,.116,.858) for i in (-1,1)}
  a=math.radians(-38+109*q)
  W={i:(E[i]+coords(0,.248*cos(a),.248*sin(a)) if i==s else coords(-s*.208,-.201,.89)) for i in (-1,1)}
  if s==1:E[-1]=coords(-.214,-.18,.964)
  else:E[1]=coords(.214,-.18,.964)
  db_pose(weights,W[s],coords(1,0,0))
 if mode=='decline':
  H=coords(0,.05,.569)
  a=math.radians(-11+26*q)
  N=H+coords(0,-.493*cos(a),.493*sin(a))
  F=coords(0,sin(a),cos(a));Z=coords(0,-cos(a),sin(a))
  for i in (-1,1):
   J[i]=H+coords(i*.089,.014,-.018)
   K[i]=coords(i*.106,.414,.740)
   A[i]=coords(i*.104,.618,.495)
   E[i]=H+(N-H)*.57+F*.148+coords(i*.236,0,0)
   W[i]=H+(N-H)*.79+F*.147+coords(-i*.076,0,0)
   shoe_dir[i]=coords(0,.61,.787)
 if mode=='hammer':
  H=coords(0,-.211,.593);N=coords(0,-.20,1.081)
  for i in (-1,1):
   J[i]=H+coords(i*.094,0,-.031)
   K[i]=coords(i*.135,.163,.499)
   A[i]=coords(i*.151,.188,.104)
   E[i]=coords(i*.217,-.195,.799)
   a=math.radians(-80+134*q)
   direction=coords(0,cos(a),sin(a))
   W[i]=E[i]+direction*.253
   db_pose(weights[i],W[i],coords(0,-sin(a),cos(a)))
 ball(parts['Pelvis'],H,(.152,.107,.116))
 line=N-H
 ell(parts['Abdomen'],H+line*.11,N-line*.27,.133,.097,.043)
 ell(parts['Torso'],H+line*.32,N-line*.08,.176,.108,.052)
 ell(parts['Neck'],N-line*.035,N+Z*.107,.047,.048,.005)
 hd=N+Z*.145+F*.037
 ball(parts['Head'],hd,(.076,.082,.099))
 ball(parts['Hair'],hd+Z*.054,(.077,.080,.053))
 ball(parts['Nose'],hd+F*.074,(.015,.026,.023))
 for i,d in limbs.items():
  sh=N+coords(i*.164,0,0)-Z*.045
  el,wr=E[i],W[i]
  ball(d['Delt'],sh,(.068,.068,.067))
  ell(d['Upper arm'],sh,el,.051,.052,.019)
  ball(d['Elbow'],el,(.041,.041,.042))
  ell(d['Forearm'],el,wr,.039,.040,.016)
  ball(d['Hand'],wr,(.042,.046,.039))
  ell(d['Thigh'],J[i],K[i],.074,.078,.031)
  ball(d['Knee'],K[i],(.055,.058,.051))
  ell(d['Lower leg'],K[i],A[i],.044,.049,.020)
  toe=A[i]+shoe_dir[i]*.12-coords(0,0,.053)
  heel=A[i]-shoe_dir[i]*.063-coords(0,0,.054)
  if mode=='bench-core':toe=A[i]+coords(0,-.09,-.079);heel=A[i]+coords(0,.04,-.002)
  ell(d['Shoe'],heel,toe,.055,.047,.032)
  ell(d['Outsole'],heel-coords(0,0,.036),toe-coords(0,0,.012),.052,.012,.029)
count=47 if KIND!='bench-core' else 93
for frame in range(count):
 if os.getenv('QUICK') and frame not in (0,10,19,35,46,57,65,84):continue
 pose(frame/15)
 scene.render.filepath=os.path.join(OUT,'f%03d.png'%frame)
 bpy.ops.render.render(write_still=True)
