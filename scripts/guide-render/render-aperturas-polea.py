"""Run: blender -b -t 6 -P scripts/guide-render/render-aperturas-polea.py -- /tmp/aperturas
Encode:
  ffmpeg -framerate 18 -i /tmp/aperturas/f%03d.png -c:v libx264 -preset fast -crf 20 -pix_fmt yuv420p -movflags +faststart public/exercise-guides/aperturas-polea-hombros-v1.mp4
  ffmpeg -i /tmp/aperturas/f014.png -quality 85 -c:v libwebp -frames:v 1 public/exercise-guides/aperturas-polea-hombros-v1.webp
Procedural illustration, single camera, two independent shoulder-height cables.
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
Z=1.45
for x in (-1.32,1.32):
 box('Tower steel housing',(x,-.48,1.07),(.17,.28,2.14),steel,.045)
 box('Tower rail',(x,-.319,1.16),(.052,.032,1.64),edge,.007)
 box('Stabilizer',(x,-.45,.047),(.34,.82,.094),rubber)
 box('Trolley',(x,-.29,Z),(.148,.115,.21),edge)
 box('Trolley cover',(x,-.215,Z),(.118,.05,.14),ring)
 for h in (.30,.38,.46,.54,.62,.70):
  box('Stack plates',(x,-.296,h),(.122,.03,.058),rubber,.003)
 axle=rod('Pulley axis',rubber)
 place(axle,(x,-.231,Z),(x,-.182,Z),.041)
for a,b in [((-1.31,-.52,2.032),(1.31,-.52,2.032)),((-1.28,-.59,.19),(1.28,-.59,.19))]:
 place(rod('Rack brace',steel),a,b,.057)
# body roots; gaze toward movement, front is +Y. Feet remain fixed in a split stance.
hip=nodel((0,.23,.97))
neck=nodel((0,.28,1.54))
spine=sphere('Torso',(0,0,0),(1,1,1),top)
ell(spine,hip,neck,.215,.142,.025)
sphere('Hips',hip,(.182,.114,.13),pants)
sphere('Waist',(0,.242,1.097),(.166,.123,.188),top)
for i in (-1,1):
 p=sphere('Pectoral region',(i*.077,.376,1.403),(.090,.026,.071),top_hi)
 p.rotation_euler[1]=i*.08
sh=sphere('Neck',(0,.28,1.57),(.07,.065,.092),skin)
head=sphere('Head',(0,.299,1.703),(.098,.092,.123),skin)
sphere('Nose',(0,.391,1.695),(.026,.023,.023),skin)
sphere('Hair',(0,.276,1.747),(.101,.082,.083),pants)
for i in (-1,1):sphere('Ear',(i*.090,.329,1.69),(.016,.027,.036),skin)
for i in (-1,1):
 lead=i==1
 h=nodel((i*.102,.231,.96))
 k=nodel((i*(.14 if lead else .20),.49 if lead else .015,.53))
 a=nodel((i*(.15 if lead else .23),.455 if lead else -.200,.132))
 thigh=sphere('Leg upper',(0,0,0),(1,1,1),pants)
 ell(thigh,h,k,.092,.101,.023)
 shin=sphere('Leg lower',(0,0,0),(1,1,1),skin)
 ell(shin,k,a,.058,.064,.026)
 sphere('Knee',k,(.064,.066,.064),skin)
 sphere('Shoe',(a.x,a.y+.046,.077),(.068,.13,.057),shoe)
 box('Outsole',(a.x,a.y+.048,.032),(.132,.243,.044),sole)
limbs={}
for i in (-1,1):
 shoulder=nodel((i*.199,.245,1.45))
 sphere('Deltoid',shoulder,(.074,.074,.078),skin)
 limbs[i]=[
  shoulder,
  sphere('Upper arm',(0,0,0),(1,1,1),skin),
  sphere('Elbow',(0,0,0),(.050,.050,.050),skin),
  sphere('Forearm',(0,0,0),(1,1,1),skin),
  sphere('Hand',(0,0,0),(.050,.039,.055),skin),
  rod('Handle grip',rubber),
  rod('Handle crown',edge),
  rod('Handle outside',edge),
  rod('Handle inside',edge),
  rod('Cable from trolley',cablemat),
 ]
def curve(t):
 return t*t*(3-2*t)
def phase(t):
 if t<.12:return 0
 if t<1.12:return curve((t-.12)/1.)
 if t<1.45:return 1
 if t<3.25:return 1-curve((t-1.45)/1.80)
 return 0
def pose(p):
 for i,(sh,upper,elbow,fore,hand,grip,crown,side1,side2,cable) in limbs.items():
  # Horizontal adduction rather than a press: shoulder/elbow/wrist all
  # rotate through an arc and the elbow's bend is retained for the whole rep.
  q=radians(2.0+91.*p)
  bend=radians(21.)
  el=sh+nodel((i*.285*cos(q),.285*sin(q),-.034))
  wr=el+nodel((i*.265*cos(q+bend),.265*sin(q+bend),.015))
  hand.location=wr
  ell(upper,sh,el,.067,.064,.030)
  elbow.location=el
  ell(fore,el,wr,.048,.052,.025)
  A=nodel((i*1.32,-.177,Z))
  D=(A-wr).normalized()
  apex=wr+D*.088
  axis=nodel((0,0,.067))
  h1=wr+axis;h2=wr-axis
  place(grip,h1,h2,.019)
  place(crown,apex+axis*.29,apex-axis*.29,.012)
  place(side1,h1,apex+axis*.29,.009)
  place(side2,h2,apex-axis*.29,.009)
  place(cable,A,apex,.007)
def camera():
 bpy.ops.object.camera_add(location=(2.3,6.7,2.55))
 c=bpy.context.object
 c.rotation_euler=(nodel((0,.03,1.06))-c.location).to_track_quat('-Z','Y').to_euler()
 c.data.type='ORTHO';c.data.ortho_scale=3.44
 scene.camera=c
camera()
for f in range(63):
 if os.environ.get('QUICK') and f not in (0,14,23,40,62):continue
 pose(phase(f/18.))
 scene.render.filepath=f'{OUT}/f{f:03d}.png'
 bpy.ops.render.render(write_still=True)
