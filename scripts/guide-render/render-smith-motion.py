"""Render a Smith-machine technical demonstration.

blender -b -t 2 -P scripts/guide-render/render-smith-motion.py -- /tmp/smith-frames press
ffmpeg -framerate 15 -i /tmp/smith-frames/f%03d.png -c:v libx264 -crf 22 -pix_fmt yuv420p -movflags +faststart /tmp/smith.mp4

Keys: press, gemelo, lunge, encogimiento, rumano, remo.
Set QUICK=1 to render only starting and end-of-effort poses.
"""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, radians
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT, KIND=ARGS[:2]
assert KIND in {'press','gemelo','lunge','encogimiento','rumano','remo'}, KIND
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
b('Floor',(0,0,-.076),(100,100,.14),ground,0)
W=.91
for i in (-1,1):
 x=i*W
 b('Rack rear upright',(x,-.37,1.03),(.10,.10,2.06),steel)
 b('Rail floor frame',(x,-.08,.044),(.13,1.07,.088),steel)
 b('Rail upper mount',(x,-.182,1.97),(.12,.42,.12),steel)
 b('Rail lower mount',(x,-.178,.18),(.11,.42,.10),steel)
 mrod('Polished linear rail',(x,0,.16),(x,0,1.97),.024,edge)
 for zz in range(8,33):
  b('Rear hook receptacle',(x,-.305,zz*.055),(.061,.034,.017),ring,.005)
b('Gantry crossbar',(0,-.37,1.97),(1.89,.13,.13),steel)
b('Wide rear stabilizer',(0,-.41,.046),(1.96,.15,.092),steel)
handle=rod('Smith load bar',edge)
plate_l=[]
for i in (-1,1):
 trolley=b('Guide bushing',(i*W,0,1),(.092,.112,.17),steel,.018)
 plates=[rod('Bumper plate',m) for m in (rubber,ring,rubber)]
 plate_l.append((i,trolley,plates))
if KIND=='press':
 b('Flat bench pad',(0,.051,.485),(.33,1.28,.095),rubber,.034)
 for yy in (-.42,.48):
  b('Bench stanchion',(0,yy,.23),(.10,.12,.43),edge)
  b('Bench stabilizer',(0,yy,.033),(.51,.095,.066),steel)
if KIND=='gemelo':
 b('Low stable calf platform',(0,.115,.083),(.65,.275,.166),rubber,.013)
 b('Textured platform top',(0,.115,.167),(.64,.272,.018),edge,.006)
parts={n:new(n,m) for n,m in [
 ('Torso',top),('Abdomen',top),('Pelvis',pants),('Neck',skin),('Head',skin),('Hair',pants),('Nose',skin),('Target',top_hi)]}
limbs={}
for i in (-1,1):
 limbs[i]={n:new(n,m) for n,m in [
  ('Delt',skin),('Upper arm',skin),('Elbow',skin),('Forearm',skin),('Hand',skin),
  ('Thigh',pants),('Knee',skin),('Lower leg',skin),('Calf',top_hi if KIND=='gemelo' else skin),('Shoe',shoe)]}
def phase(seconds):
 def e(x):return .5-.5*math.cos(math.pi*min(max(x,0),1))
 if seconds<1.05:return e(seconds/.99)
 if seconds<1.30:return 1
 if seconds<3.05:return 1-e((seconds-1.30)/1.73)
 return 0

def animate(t):
 q=phase(t)
 foot_lead,foot_rear=None,None
 if KIND=='press':
  z=1.133-.326*q
  H=V((0,.39,.59));N=V((0,-.2,.615)); f=V((0,0,1))
  shoulders=V((0,-.112,.627)); grip=.145; arm_bias=lambda i:V((i*.29,.38,-.50))
 elif KIND=='lunge':
  z=1.405-.365*q;H=V((0,-.02,.89-.365*q));N=H+V((0,.120,.52))
  shoulders=N+V((0,0,-.056)); f=V((0,1,0));grip=.285
  arm_bias=lambda i:V((i*.55,.48,-.85))
 elif KIND=='gemelo':
  z=1.495+.075*q;H=V((0,.059,.972+.075*q));N=H+V((0,.039,.52))
  shoulders=N+V((0,0,-.051));f=V((0,1,0));grip=.275
  arm_bias=lambda i:V((i*.55,.48,-.85))
 elif KIND=='encogimiento':
  z=.879+.075*q;H=V((0,-.132,.92));N=H+V((0,-.02,.56))
  shoulders=N+V((0,.044,-.067+.075*q));f=V((0,1,0));grip=.244
  arm_bias=lambda i:V((i*.16,-.34,-.15))
 elif KIND=='rumano':
  z=.84-.305*q;H=V((0,-.095-.315*q,.953-.085*q))
  N=H+V((0,.045+.391*q,.54-.198*q));shoulders=N+V((0,.009,-.055))
  f=unit(V((0,N.z-H.z,-(N.y-H.y))));grip=.249
  arm_bias=lambda i:V((i*.11,-1,-.12))
 else:
  z=.577+.318*q;H=V((0,-.396,.883));N=V((0,.099,1.137))
  shoulders=V((0,.033,1.065));f=unit(V((0,N.z-H.z,-(N.y-H.y))));grip=.274
  arm_bias=lambda i:V((i*.495,-1,.055))
 spine=unit(N-H)
 ell(parts['Torso'],H+.10*spine,N-.035*spine,.18,.102,.037)
 ell(parts['Abdomen'],H,H+.27*spine,.145,.09,.014)
 ball(parts['Pelvis'],H,(.166,.112,.115))
 ell(parts['Neck'],N-.03*spine,N+.085*spine,.057,.054,.008)
 hc=N+.141*spine
 # Gaze stays aligned with the upper trunk; stationary at the bench.
 ell(parts['Head'],hc-.09*spine,hc+.085*spine,.077,.078,.018)
 ell(parts['Hair'],hc+.025*spine-.01*f,hc+.073*spine-.016*f,.080,.075,.034)
 ball(parts['Nose'],hc+.079*f,(.016,.022,.019))
 region=N-.14*spine
 if KIND=='press':ball(parts['Target'],region+.087*f,(.105,.099,.017))
 elif KIND in ('lunge','gemelo'): parts['Target'].hide_render=True
 else:ball(parts['Target'],region+.085*f,(.099,.015,.064))
 place(handle,(-1.045,0,z),(1.045,0,z),.018)
 for i,track,plates in plate_l:
  track.location.z=z
  for j,(aa,bb,rr) in enumerate(((.986,1.044,.146),(1.044,1.055,.103),(1.055,1.072,.05))):
   place(plates[j],(i*aa,0,z),(i*bb,0,z),rr)
 for i,d in limbs.items():
  sh=shoulders+V((i*.172,0,0));wr=V((i*grip,0,z))
  if KIND in ('gemelo','lunge'): elbow=ik(sh,wr,.265,.244,arm_bias(i))
  elif KIND=='press': elbow=ik(sh,wr,.261,.261,arm_bias(i))
  elif KIND=='encogimiento': elbow=sh*.50+wr*.50+V((i*.021,-.01,0))
  else: elbow=ik(sh,wr,.258,.265,arm_bias(i))
  ell(d['Upper arm'],sh,elbow,.054,.053,.024)
  ball(d['Delt'],sh,(.066,.067,.064))
  ball(d['Elbow'],elbow,(.043,.040,.044))
  ell(d['Forearm'],elbow,wr,.044,.040,.018)
  ball(d['Hand'],wr,(.046,.037,.043))
  h=H+V((i*.095,0,-.025))
  if KIND=='press':
   k=V((i*.158,.67,.507));a=V((i*.17,.598,.102)); toe=V((i*.17,.662,.064))
  elif KIND=='lunge':
   a=V((i*.113,.376 if i>0 else -.416,.100 if i>0 else .137))
   k=ik(h,a,.463,.438,V((0,1,0)))
   toe=V((i*.113,.435 if i>0 else -.344,.060 if i>0 else .068))
  elif KIND=='gemelo':
   a=V((i*.108,-.071+.006*q,.200+.075*q))
   k=ik(h,a,.364,.384,V((0,1,0)))
   toe=V((i*.108,.022,.111+.053*q))
  else:
   a=V((i*.124,-.101,.103))
   L=(.409,.389) if KIND=='encogimiento' else (.423,.409)
   k=ik(h,a,*L,V((0,1,0)))
   toe=toe_pos(a)
  ell(d['Thigh'],h,k,.076,.082,.029)
  ball(d['Knee'],k,(.058,.058,.055))
  ell(d['Lower leg'],k,a,.047,.05,.022)
  ell(d['Calf'],k+(a-k)*.16,k+(a-k)*.63,.049,.045,.018)
  if KIND=='gemelo':
   fixed=V((i*.108,.127,.198))
   ell(d['Shoe'],a+V((0,-.045,-.028)),fixed,.066,.039,.022)
  elif KIND=='lunge' and i<0:
   ell(d['Shoe'],a+V((0,-.043,-.02)),toe+V((0,.056,-.009)),.065,.044,.028)
  else:ball(d['Shoe'],toe,(.066,.131,.058))
cam_angle=(5.6,4.5,3.08) if KIND=='press' else (3.8,5.2,2.65)
bpy.ops.object.camera_add(location=cam_angle)
cam=bpy.context.object
cam.rotation_euler=(V((0,-.015,1.00))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=2.86
scene.camera=cam
for frame in range(53):
 if os.getenv('QUICK') and frame not in (0,16):continue
 animate(frame/15)
 scene.render.filepath=os.path.join(OUT,'f%03d.png'%frame)
 bpy.ops.render.render(write_still=True)
