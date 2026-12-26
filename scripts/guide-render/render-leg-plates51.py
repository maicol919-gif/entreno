"""Original 3D exercise schematics; no manufacturer media reused.
Reference machine types: Life Fitness SPLLLP and SPLCALF.
https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/life-fitness-linear-leg-press
https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/life-fitness-calf-raise
Render with: blender -b -t 4 -P render-leg-plates51.py -- OUT legpress|calf
Set QUICK=1 to render endpoints/quarter frames only. 4-second loop at 12fps.
"""
import bpy, math, sys, os
from mathutils import Vector
from math import sin, cos, radians, atan2, sqrt
OUT,KIND=sys.argv[sys.argv.index('--')+1:][:2]
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
s=scene.display.shading
s.light='STUDIO';s.studio_light='paint.sl';s.color_type='MATERIAL';s.show_shadows=True;s.show_cavity=True;s.cavity_type='BOTH'
s.curvature_ridge_factor=.25;s.curvature_valley_factor=.44;s.cavity_ridge_factor=.9;s.cavity_valley_factor=1.15
s.show_specular_highlight=True;s.background_type='WORLD';scene.world.color=(.054,.061,.080)
scene.display.render_aa='8';scene.render.resolution_x=scene.render.resolution_y=512;scene.render.resolution_percentage=100
scene.render.image_settings.color_mode='RGB';scene.render.fps=12;scene.view_settings.view_transform='Standard'
V=Vector
def mat(name,rgb):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
skin=mat('Warm stone',(.45,.38,.34));shoe=mat('Shoes',(.12,.17,.21));sole=mat('Soles',(.47,.56,.61));pants=mat('Charcoal fabric',(.045,.059,.078));top=mat('Training shirt',(.067,.16,.17));top_hi=mat('Chest emphasis',(.086,.27,.249));steel=mat('Slate metal',(.14,.20,.25));rail=mat('Brushed steel',(.37,.49,.52));rubber=mat('Rubber',(.025,.038,.05));accent=mat('Red pads',(.43,.11,.14));roundplate=mat('Weight discs',(.06,.080,.095));stripe=mat('Support marker',(.15,.55,.42));ground=mat('Stage',(.034,.047,.071))
def apply(o,m,name):
    o.name=name;o.data.materials.append(m);return o
def sphere(name,scale,m,loc=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=loc)
    o=apply(bpy.context.object,m,name);o.scale=scale
    for p in o.data.polygons:p.use_smooth=True
    return o
def cube(name,dimensions,m,bevel=.012,loc=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=apply(bpy.context.object,m,name);o.dimensions=dimensions
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        b=o.modifiers.new('Rounded corners','BEVEL');b.width=bevel;b.segments=3
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def rod(name,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=1,depth=2)
    o=apply(bpy.context.object,m,name)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def place(o,a,b,r):
    a,b=V(a),V(b);d=b-a
    o.location=(a+b)/2;o.scale=(r,r,d.length*.5)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return o
def ell(o,a,b,r1,r2,extra=0):
    a,b=V(a),V(b);d=b-a
    o.location=(a+b)/2;o.scale=(r1,r2,d.length*.5+extra)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def member(name,a,b,r,m=steel):
    return place(rod(name,m),a,b,r)
def slab(name,center,w,thick,length,axis,m=accent):
    obj=cube(name,(w,thick,length),m,min(thick*.18,.018),center)
    obj.rotation_euler=V(axis).to_track_quat('Z','Y').to_euler()
    return obj
def limb(n,a,b,w,d,col):
    obj=sphere(n,(1,1,1),col);ell(obj,a,b,w,d,.012);return obj
def distance(a,b):
    return (V(a)-V(b)).length
def joint_angle(a,k,b):
    return math.degrees((V(a)-V(k)).angle(V(b)-V(k)))
def ik(H,A,L1,L2):
    # Solve exact sagittal two-segment intersection; knee rises above the hip-ankle line.
    H,A=V(H),V(A);D=A-H;d=D.length
    if not abs(L1-L2)<d<L1+L2:raise ValueError(f'Impossible leg geometry: {d}')
    unit=D/d;perp=V((0,-unit.z,unit.y))
    along=(L1*L1-L2*L2+d*d)/(2*d);h=sqrt(max(0,L1*L1-along*along))
    return H+unit*along+perp*h
def head_at(neck,body_dir):
    head=neck+V(body_dir)*.13
    sphere('Head',(.095,.102,.127),skin,head);sphere('Hair',(.095,.085,.086),pants,head+V((0,-.035,.059)))
    sphere('Nose',(.023,.026,.031),skin,head+V((0,.091,-.008)))
    for i in (-1,1):sphere('Ear',(.019,.022,.032),skin,head+V((i*.084,-.006,-.005)))
def plates_at(signed_x,center,objects):
    # Two disc pegs/arms share a center line across x.
    sign=1 if signed_x>0 else -1
    horn,*discs=objects
    p=V((signed_x,center.y,center.z))
    place(horn,p,p+V((sign*.18,0,0)),.025)
    for i,o in enumerate(discs):
        c=p+V((sign*(.045+i*.052),0,0))
        place(o,c-V((.024,0,0)),c+V((.024,0,0)),.139)
def new_plate_set():
    return [rod('Side weight horn',rail),rod('Disc',roundplate),rod('Disc',roundplate)]
def shoe_pose(obj,sole_obj,ball,axis,normal,heel_length=.16):
    # Contact point stays at the ball of the foot. The shoe is offset by its sole thickness only.
    center=ball+axis*(-.055)+normal*.038
    ell(obj,center-axis*.105,center+axis*.105,.058,.039,.013)
    # Sole runs parallel to the shoe and stays under the foot.
    c=ball-axis*.055+normal*.010
    ell(sole_obj,c-axis*.112,c+axis*.112,.060,.012,.008)
def arm(sgn,sh,hand,elbow):
    upper=sphere('Upper arm',(1,1,1),skin);fore=sphere('Forearm',(1,1,1),skin)
    palm=sphere('Palm',(.034,.043,.039),skin)
    sphere('Sleeve',(.080,.077,.080),top_hi,sh)
    ell(upper,sh,elbow,.056,.055,.010);ell(fore,elbow,hand,.044,.043,.010);palm.location=hand
    return upper,fore,palm
def arm_pose(parts,sh,hand,elbow):
    upper,fore,palm=parts
    ell(upper,sh,elbow,.056,.055,.010);ell(fore,elbow,hand,.044,.043,.010);palm.location=hand
cube('Stage',(100,100,.10),ground,0,(0,0,-.08))
metrics=[]
if KIND=='legpress':
    # Rail direction and perpendicular footplate tangent.
    D=V((0,2**-.5,2**-.5));N=V((0,-2**-.5,2**-.5))
    H=V((0,-.72,.45));neck=H+V((0,-.33,.46))
    back=V((0,-.33,.46)).normalized()
    # Fixed seat and adjustable backrest. No seat movement; platform is the only loaded slider.
    cube('Base',(1.18,2.25,.08),steel,.025,(0,-.23,.035))
    for x in (-.50,.50):
        a=V((x,-.60,.55));b=a+D*1.52
        member('Inclined rail',a,b,.037,rail);member('Rail support',V((x,-.60,.08)),a,.05);member('Rail support',V((x,.48,.08)),b,.05)
        # small lower stops
        member('Safety stop',a+D*.14-N*.055,a+D*.14+N*.055,.034,accent)
    cube('Seat mount',(.44,.42,.26),steel,.02,(0,-.78,.22))
    cube('Seat cushion',(.43,.40,.093),accent,.026,(0,-.73,.40))
    backcenter=(H+neck)/2+V((0,-.065,-.063))
    slab('Fixed reclining back pad',backcenter,.44,.10,.65,back)
    member('Backrest support',(0,-1.03,.12),backcenter,.055)
    limb('Torso',H,neck,.175,.125,top)
    sphere('Pelvis',(.151,.111,.107),pants,H);sphere('Neck',(.055,.058,.07),skin,neck);head_at(neck,V((0,-.28,.96)))
    platform=slab('Moving footplate',(0,0,0),.78,.055,.56,N,rubber)
    # Side borders and visible non-slip rungs travel rigidly with the carriage.
    cross=rod('Carriage beam',steel);side_cars=[cube('Slide carriage',(.13,.15,.22),rail,.016) for _ in (-1,1)]
    foot_rungs=[rod('Footplate textured stripe',rail) for _ in range(6)]
    pegs=[new_plate_set(),new_plate_set()]
    upper_handle=rod('Carriage handrail',rail);upper_stanchions=[rod('Handrail side',steel) for _ in (-1,1)]
    legs=[]
    for sign in (-1,1):
        x=sign*.137
        h=H+V((x,0,0))
        thigh=sphere('Thigh',(1,1,1),pants);shin=sphere('Calf',(1,1,1),skin);ankle=sphere('Ankle',(.040,.043,.047),skin)
        foot=sphere('Shoe',(1,1,1),shoe);sole_o=sphere('Shoe sole',(1,1,1),sole)
        knee=sphere('Knee',(.062,.065,.060),skin)
        legs.append((h,thigh,shin,ankle,foot,sole_o,knee))
        # Fixed side handgrips (not the carriage rail).
        g=V((sign*.29,-.72,.48))
        member('Seat hand grip',g+V((0,-.08,0)),g+V((0,.08,0)),.025,rubber)
        sh=neck+V((sign*.175,.025,-.04));el=V((sign*.24,-.88,.62))
        arm(sign,sh,g,el)
    def pose(u):
        # Nominal linearly travelling trineo. Both heels and toes remain in plane; knees remain softly bent.
        travel=.245*u
        A0=V((0,-.29,.89));a=A0+D*travel
        # The shoe's ball point lies above the ankle along the plate tangent; its sole stays on the plate.
        ball0=a+N*.125+D*.048
        center=ball0-N*.04+D*.020
        platform.location=center
        place(cross,center-N*.24+V((-.54,0,0)),center-N*.24+V((.54,0,0)),.049)
        for sign,car,ps,up in zip((-1,1),side_cars,pegs,upper_stanchions):
            slide=center+V((sign*.50,0,0))-N*.19
            car.location=slide;car.rotation_euler=D.to_track_quat('Z','Y').to_euler()
            plates_at(sign*.57,center-N*.06,ps)
            place(up,center+N*.255+V((sign*.35,0,0)),center+N*.34+V((sign*.35,0,0)),.024)
        c=center+N*.34
        place(upper_handle,c+V((-.35,0,0)),c+V((.35,0,0)),.022)
        for i,o in enumerate(foot_rungs):
            c=center-D*.031+N*((i-2.5)*.084)
            place(o,c+V((-.35,0,0)),c+V((.35,0,0)),.006)
        angles=[]
        for h,th,sh,an,ft,so,kn in legs:
            A=V((h.x,a.y,a.z))
            K=ik(h,A,.43,.45)
            ell(th,h,K,.090,.082,.013);ell(sh,K,A,.064,.061,.008);an.location=A;kn.location=K
            b=V((h.x,ball0.y,ball0.z))
            # Foot sole runs tangent to plate. Offset opposite sled direction (= toward body).
            shoe_pose(ft,so,b,N,-D)
            angles.append(joint_angle(h,K,A))
        metrics.append(('legpress',u,angles[0],angles[1],travel))
    target=V((0,-.27,.99));camera_loc=V((3.45,-1.55,2.05));scale=2.72
elif KIND=='calf':
    H=V((0,-.055,.69));neck=H+V((0,-.005,.53))
    cube('Base beam',(.64,1.42,.09),steel,.022,(0,.32,.045))
    cube('Seat support',(.12,.18,.51),steel,.02,(0,-.085,.335))
    cube('Seat cushion',(.46,.40,.085),accent,.023,(0,-.07,.62))
    cube('Fixed foot support',(.63,.15,.085),rubber,.013,(0,.51,.19))
    # Heel floats behind front support, rather than contacting the floor or moving with machine.
    for i in range(3):
        cube('Foot support stripe',(.58,.011,.007),stripe,.002,(0,.46+.045*i,.235))
    # Lever pivots in front, with both padded knee arm and weight horns moving upward together.
    P=H+V((0,0,.087))
    # Paired pivot links are outside the body. The geometry is schematic, not a component drawing.
    for sign in (-1,1):
        pp=P+V((sign*.29,0,0))
        member('Side pivot support',V((sign*.29,.05,.08)),pp,.033)
        member('Pivot hub',pp-V((.029,0,0)),pp+V((.029,0,0)),.042,rail)
    legpads=[cube('Thigh pad',(.20,.14,.095),accent,.020) for _ in (-1,1)]
    padframe=rod('Thigh pad crossbar',rail);levers=[rod('Loaded side lever',steel) for _ in (-1,1)]
    pegsets=[new_plate_set(),new_plate_set()]
    pegsbeam=rod('Weight carriage axle',steel);plate_links=[rod('Load link',steel) for _ in (-1,1)]
    handles=[rod('Angled handles',rubber) for _ in (-1,1)]
    limb('Torso',H,neck,.178,.13,top);sphere('Pelvis',(.149,.113,.108),pants,H)
    sphere('Neck',(.055,.058,.07),skin,neck);head_at(neck,V((0,0,1)))
    legs=[]
    for sign in (-1,1):
        x=sign*.137;h=H+V((x,0,0))
        thigh=sphere('Thigh',(1,1,1),pants);shin=sphere('Calf',(1,1,1),skin);ankle=sphere('Ankle',(.040,.040,.042),skin);knee=sphere('Knee',(.060,.061,.057),skin)
        foot=sphere('Shoe',(1,1,1),shoe);sole_o=sphere('Shoe sole',(1,1,1),sole)
        sh=neck+V((sign*.175,.026,-.05));parts=arm(sign,sh,V((sign*.24,.34,.97)),V((sign*.22,-.04,.92)))
        legs.append((h,thigh,shin,ankle,knee,foot,sole_o,sh,parts,sign))
    B0=V((0,.525,.239))
    # At -27deg heel rises, while forefoot B remains fixed. Knee moves only enough to lift loaded pad.
    def foot_joint(theta):
        d=V((0,cos(theta),sin(theta)));n=V((0,-sin(theta),cos(theta)))
        a=B0-d*.153+n*.064
        return d,n,a
    def pad_target(theta):
        d,n,a=foot_joint(theta)
        K=ik(H,a,.43,.43)
        return H+(K-H)*.81+V((0,0,.087))
    q0=pad_target(radians(16))
    R=(q0-P).length
    phi0=atan2((q0-P).z,(q0-P).y)
    def pose(u):
        theta=radians(16-42*u)
        d,n,a=foot_joint(theta)
        intended=pad_target(theta)
        phi=atan2((intended-P).z,(intended-P).y)
        q=P+V((0,R*cos(phi),R*sin(phi)))
        # Rigid lever. Pads follow the thighs with a deliberately compact adjustment/tiny allowance.
        pivotToPad=q-P;delta=phi-phi0
        for sign,obj in zip((-1,1),levers):
            place(obj,P+V((sign*.29,0,0)),q+V((sign*.29,0,0)),.036)
        place(padframe,q+V((-.26,0,0)),q+V((.26,0,0)),.043)
        p0=V((0,.59,-.34))
        pc=P+V((0,p0.y*cos(delta)-p0.z*sin(delta),p0.y*sin(delta)+p0.z*cos(delta)))
        place(pegsbeam,pc+V((-.29,0,0)),pc+V((.29,0,0)),.035)
        for sign,obj in zip((-1,1),plate_links):
            place(obj,q+V((sign*.29,0,0)),pc+V((sign*.29,0,0)),.036)
        for sign,ps,pad,handle in zip((-1,1),pegsets,legpads,handles):
            plates_at(sign*.32,pc,ps)
            pad.location=q+V((sign*.137,0,-.016));pad.rotation_euler=(delta,0,0)
            h0=q+V((sign*.238,.015,.025));h1=h0+V((0,-.023,.116))
            place(handle,h0,h1,.021)
        angles=[]
        for h,th,sh,an,kn,ft,so,shldr,parts,sign in legs:
            A=V((h.x,a.y,a.z)); K=ik(h,A,.43,.43)
            ell(th,h,K,.089,.080,.013);ell(sh,K,A,.064,.058,.010);an.location=A;kn.location=K
            B=V((h.x,B0.y,B0.z));shoe_pose(ft,so,B,d,n)
            hand=q+V((sign*.238,-.010,.117));el=H+V((sign*.214,.02,.29))
            arm_pose(parts,shldr,hand,el)
            angles.append(joint_angle(h,K,A))
        # Record actual lever center/contact radius difference for QA. Forefoot remains fixed at B0.
        metrics.append(('calf',u,angles[0],angles[1],theta,pc.z,q.z,(q-intended).length))
    target=V((0,.26,.74));camera_loc=V((3.15,-.80,1.70));scale=1.98
else:
    raise ValueError('unknown exercise')
bpy.ops.object.camera_add(location=camera_loc)
c=bpy.context.object;c.rotation_euler=(target-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=scale;scene.camera=c
for f in range(48):
    if os.environ.get('QUICK') and f not in (0,12,24,36):continue
    u=(1-cos(math.tau*f/48))*.5
    pose(u)
    scene.render.filepath=f'{OUT}/f{f:03d}.png'
    bpy.ops.render.render(write_still=True)
print('KINEMATICS',metrics)
