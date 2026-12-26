"""Original instructional 3D schematics, grounded in the photographed equipment.
Render: blender -b -t 2 -P render-hip-romanchair.py -- /tmp/frames hip|roman
QUICK=1 renders six key poses for visual inspection. Encode at 12 fps.
Technogym Pure Strength Hip Thrust: https://www.technogym.com/en-GB/product/pure-strength-hip-thrust_MG80.html
Life Fitness Leg Raise/Dip/Chin: https://www.lifefitness.com/en-us/catalog/strength-training/benches/life-fitness-leg-raise-dip-chin
Dimensions and equipment geometry are illustrative; no manufacturer drawings or media reproduced.
"""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, radians
ARGS=sys.argv[sys.argv.index('--')+1:]; OUT, KIND=ARGS[:2]
assert KIND in {'hip','roman'}, KIND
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
scene.render.fps=12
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

def coords(x,y,z):return V((x,y,z))
def smooth(t):return .5-.5*cos(math.pi*max(0,min(t,1)))
def motion(t):return smooth((t-.35)/1.15)*(1-smooth((t-1.85)/1.35))
def camera(position,target,zoom):
 bpy.ops.object.camera_add(location=position)
 cam=bpy.context.object
 cam.rotation_euler=(V(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.type='ORTHO';cam.data.ortho_scale=zoom;scene.camera=cam
def bar(name,a,z,r,material=steel):return mrod(name,V(a),V(z),r,material)
def pad(name,a,z,w=.32,depth=.085):
 a,z=V(a),V(z);v=z-a
 o=b(name,(a+z)/2,(w,v.length,depth),rubber)
 o.rotation_euler=(math.atan2(v.z,v.y),0,0)
 return o
shoe_mat=shoe
def shoe_pose(d,ankle,dir_,down):
 toe=ankle+dir_*.12+down*.05
 heel=ankle-dir_*.057+down*.05
 ell(d['Shoe'],heel,toe,.055,.047,.03)
 ell(d['Outsole'],heel+down*.042,toe+down*.042,.054,.013,.025)
def body_pose(H,N,F,Z,J,K,A,E,W,dirs,downs):
 line=N-H
 ball(parts['Pelvis'],H,(.152,.107,.116))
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
  shoe_pose(d,A[i],dirs[i],downs[i])
b('Floor',(0,0,-.07),(100,100,.14),ground,0)
parts={n:new(n,m) for n,m in [
 ('Torso',top),('Abdomen',top),('Pelvis',pants),('Neck',skin),('Head',skin),('Hair',pants),('Nose',skin)]}
limbs={}
for i in (-1,1):
 limbs[i]={n:new(n,m) for n,m in [
 ('Delt',skin),('Upper arm',skin),('Elbow',skin),('Forearm',skin),('Hand',skin),
 ('Thigh',pants),('Knee',skin),('Lower leg',skin),('Shoe',shoe_mat),('Outsole',sole)]}
if KIND=='roman':
 red=mat('Red powder-coated station',(.48,.036,.044))
 upright=[
  coords(-.34,.08,.04),coords(.34,.08,.04)
 ]
 for i in (-1,1):
  bar('Floor rail',(i*.34,-.32,.046),(i*.34,.57,.046),.045,red)
  bar('Rear column',(i*.31,.06,.05),(i*.36,-.18,2.13),.046,red)
  bar('Rear cross-brace support',(i*.34,-.14,.12),(i*.34,.33,.32),.036,red)
  b('Entry step',(i*.34,.43,.20),(.195,.22,.06),rubber)
  bar('Forearm pad rail',(i*.25,-.11,1.33),(i*.25,.39,1.33),.038,red)
  # Upper arm ends on the rear of the cushion; forearm lies along it.
  b('Elbow and forearm cushion',(i*.25,.115,1.375),(.145,.36,.065),rubber)
  bar('Vertical handgrip core',(i*.25,.305,1.375),(i*.25,.345,1.55),.024,edge)
  bar('Nonslip grip',(i*.25,.315,1.42),(i*.25,.345,1.55),.028,rubber)
  # Lower unused dip handles visible on photographed combination station.
  bar('Dip handle',(i*.34,.08,1.12),(i*.34,.39,1.10),.027,red)
  bar('Dip grip',(i*.34,.24,1.11),(i*.34,.39,1.10),.031,rubber)
 bar('Lower crossmember',(-.34,-.05,.10),(.34,-.05,.10),.044,red)
 bar('Back pad brace',(-.34,-.14,1.40),(.34,-.14,1.40),.037,red)
 pad('Lumbar and back cushion',(0,-.035,1.12),(0,-.115,1.68),.31,.10)
 bar('Unused top crossbar',(-.36,-.18,2.13),(.36,-.18,2.13),.039,red)
 for i in (-1,1):
  bar('Unused overhead pull-up grip',(i*.36,-.18,2.13),(i*.62,-.09,2.10),.026,edge)
  bar('Overhead grip cover',(i*.46,-.145,2.12),(i*.62,-.09,2.10),.030,rubber)
 camera((3.7,4.2,2.18),(0,.22,1.10),2.42)
else:
 cream=mat('Light powder coated frame',(.59,.62,.61))
 levermat=mat('Amber guided lever',(.68,.42,.065))
 plate_mat=mat('Weight plate',(.075,.105,.119))
 # The photographed label shows shoulder support, low foot platform,
 # pelvic pad carried by a pivoting arm, and one loading point.
 for i in (-1,1):
  bar('Floor rail',(i*.34,-.34,.057),(i*.34,1.43,.057),.062,cream)
  bar('Back support mount',(i*.24,-.12,.10),(i*.24,-.08,.76),.048,cream)
  bar('Lever pivot stand',(i*.36,-.06,.12),(i*.36,-.04,1.005),.052,cream)
  bar('Foot platform brace',(i*.26,1.06,.09),(i*.26,1.04,.285),.05,cream)
  bar('Lever rest stand',(i*.36,.51,.10),(i*.36,.51,.48),.04,cream)
  b('Lever rest',(i*.36,.51,.48),(.137,.16,.07),rubber)
  sphere('Pivot',(i*.35,-.04,1.005),(.083,.067,.067),edge)
 bar('Back traverse',(-.24,-.09,.73),(.24,-.09,.73),.047,cream)
 b('Rear shoulder support',(0,-.10,.785),(.45,.35,.13),rubber)
 # Inclined platform face provides a fixed foot reference throughout the cycle.
 platform=b('Fixed foot platform',(0,1.10,.298),(.65,.46,.085),rubber)
 platform.rotation_euler=(radians(8),0,0)
 for y in (.93,1.02,1.11,1.20,1.29):
  stripe=b('Footplate grip ridge',(0,y,.341+(y-1.10)*sin(radians(8))),(.57,.012,.011),edge,.003)
 bar('Front traverse',(-.34,1.41,.08),(.34,1.41,.08),.047,cream)
 arms={i:rod('Moving lever arm '+str(i),levermat) for i in (-1,1)}
 links={i:rod('Load pad linkage '+str(i),levermat) for i in (-1,1)}
 pad_body=rod('Padded pelvic restraint',rubber)
 handgrips={i:rod('Pelvic lever handle '+str(i),rubber) for i in (-1,1)}
 horn=rod('Single loading sleeve',edge)
 weight=rod('Disc on single loading sleeve',plate_mat)
 hub=rod('Plate hub',edge)
 camera((3.62,2.50,1.91),(0,.52,.62),2.28)
def pose(t):
 q=motion(t%4)
 if KIND=='roman':
  H=coords(0,.042+.024*q,1.155+.032*q)
  N=coords(0,-.015,1.67)
  F=unit(coords(0,1,.10));Z=unit(N-H)
  J={};K={};A={};E={};W={};dirs={};downs={}
  # Both legs remain near straight, with a slight comfortable knee bend.
  a=radians(-2+77*q)
  shin=a-radians(4)
  for i in (-1,1):
   J[i]=H+coords(i*.10,0,-.023)
   K[i]=J[i]+coords(0,.405*sin(a),-.405*cos(a))
   A[i]=K[i]+coords(0,.389*sin(shin),-.389*cos(shin))
   E[i]=coords(i*.25,-.016,1.448)
   W[i]=coords(i*.25,.290,1.478)
   dirs[i]=coords(0,cos(shin*.60),sin(shin*.60))
   downs[i]=coords(0,dirs[i].z,-dirs[i].y)
 else:
  # Upper back remains on a fixed support; the pelvis moves about it in
  # a moderate arc. Fixed ankles and IK keep thigh/shin lengths constant.
  N=coords(0,-.095,.914)
  a=radians(-28+28*q)
  H=N+coords(0,.561*cos(a),.561*sin(a))
  # Neutral, aligned torso and pelvis at full extension. No lumbar arch.
  Z=unit(N-H);F=coords(0,Z.z,-Z.y)
  J={};K={};A={};E={};W={};dirs={};downs={}
  for i in (-1,1):
   J[i]=H+coords(i*.104,0,-.020)
   A[i]=coords(i*.14,1.035,.425)
   K[i]=ik(J[i],A[i],.429,.416,coords(0,.38,.76))
   dirs[i]=coords(0,cos(radians(8)),sin(radians(8)));downs[i]=coords(0,sin(radians(8)),-cos(radians(8)))
  # Side arms rotate symmetrically around the fixed pivot. Their pad
  # linkage bears on the top of the pelvis, not the waist or knees.
  alpha=radians(-22+19*q)
  p0=coords(0,-.04,1.005)
  u=coords(0,cos(alpha),sin(alpha))
  end=p0+u*1.10
  mid=p0+u*.57
  pelvic=H+coords(0,.005,.135)
  for i in (-1,1):
   off=coords(i*.36,0,0)
   place(arms[i],p0+off,end+off,.043)
   place(links[i],mid+off,pelvic+off,.032)
   # fixed-length flexion at the elbow with hand on the lever by the pelvis
   W[i]=pelvic+coords(i*.204,-.045,.031)
   E[i]=ik(N+coords(i*.164,0,0)-Z*.045,W[i],.273,.259,coords(i*.71,0,.25))
   place(handgrips[i],W[i]-coords(.033,0,0),W[i]+coords(.033,0,0),.027)
  place(pad_body,pelvic-coords(.267,0,0),pelvic+coords(.267,0,0),.069)
  # Only the single confirmed loading horn is shown; the opposite side
  # has no plates. No plate labels or initial-resistance assumptions.
  place(horn,end+coords(.36,0,0),end+coords(.65,0,0),.025)
  place(weight,end+coords(.402,0,0),end+coords(.458,0,0),.188)
  place(hub,end+coords(.46,0,0),end+coords(.49,0,0),.058)
 body_pose(H,N,F,Z,J,K,A,E,W,dirs,downs)
for frame in range(48):
 if os.getenv('QUICK') and frame not in (0,10,19,25,36,47):continue
 pose(frame/12)
 scene.render.filepath=os.path.join(OUT,'f%03d.png'%frame)
 bpy.ops.render.render(write_still=True)
