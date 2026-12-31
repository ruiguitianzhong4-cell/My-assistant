# ドパガキプレイヤー(d)と、じっくりプレイヤー(j)の部品。Blender(bpy)で動く
import bpy,math,random,os
from math import radians as R,sin,cos,pi
from mathutils import Vector
S=None;MAT={}
def hexc(h):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)
def mat(c,rough=.55,em=0,img=None,metal=0):
    k=(c,rough,em,img,metal)
    if k in MAT:return MAT[k]
    m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];col=(*hexc(c),1);b.inputs['Base Color'].default_value=col;b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if em:b.inputs['Emission Color'].default_value=col;b.inputs['Emission Strength'].default_value=em
    if img:
        t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);n.links.new(t.outputs[0],b.inputs['Base Color']);n.links.new(t.outputs[0],b.inputs['Emission Color'])
    MAT[k]=m;return m
def fin(o,c,par,loc,rot,sc,smooth=True,**k):
    o.parent=par;o.location=loc;o.rotation_euler=[R(a) for a in rot];o.scale=sc;o.data.materials.append(c if not isinstance(c,str) else mat(c,**k))
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def ball(c,loc,sc,par=None,rot=(0,0,0),seg=32,**k):
    if not hasattr(sc,'__len__'):sc=(sc,)*3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=1);return fin(bpy.context.object,c,par,loc,rot,sc,**k)
def box(c,loc,sz,par=None,rot=(0,0,0),bev=.03,**k):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(__import__('mathutils').Matrix.Diagonal((*sz,1)))
    if bev:m=o.modifiers.new('b','BEVEL');m.width=min(bev,min(sz)*.49);m.segments=4;m.limit_method='NONE'
    return fin(o,c,par,loc,rot,(1,1,1),smooth=bool(bev),**k)
def cone(c,loc,r1,r2,d,par=None,rot=(0,0,0),bev=.02,v=32,**k):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r1,radius2=r2,depth=d);o=bpy.context.object
    if bev:m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=3;m.angle_limit=R(40)
    return fin(o,c,par,loc,rot,(1,1,1),smooth=v>12,**k)
def ring(c,loc,r,w,par=None,rot=(0,0,0),sc=(1,1,1),**k):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=40,minor_segments=12);return fin(bpy.context.object,c,par,loc,rot,sc,**k)
def empty(loc=(0,0,0),par=None,rot=(0,0,0)):
    o=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(o);o.parent=par;o.location=loc;o.rotation_euler=[R(a) for a in rot];return o
def tube(c,pts,w,par=None,**k):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=w;cu.bevel_resolution=5;cu.use_fill_caps=True;s=cu.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);o.parent=par;cu.materials.append(mat(c,**k));settube(o,pts);return o
def settube(o,pts):
    for b,p in zip(o.data.splines[0].bezier_points,pts):b.co=p;b.handle_left_type=b.handle_right_type='AUTO'
def plane(img,loc,w,h,par=None,rot=(90,0,0),em=1.0):
    bpy.ops.mesh.primitive_plane_add(size=1);o=bpy.context.object;return fin(o,mat('#000000',rough=.4,em=em,img=img),par,loc,rot,(w,h,1),smooth=False)
SK='#f2b48c'
class Char:
    def __init__(s,kind,loc=(0,0,0),rot=0,legs=False):
        s.k=kind;d=kind=='d';s.root=empty(loc,None,(0,0,rot));s.body=empty((0,0,0),s.root);B=s.body
        s.top='#6a3bd1' if d else '#2f8f5b';s.skin='#f4bd98' if d else '#e9ab80'
        ball(s.top,(0,0,.98),(.46,.38,.6),B);ball(s.top,(0,-.02,.62),(.5,.42,.36),B)
        if d:
            ring('#4c249f',(0,.08,1.42),.3,.12,B,(12,0,0),(1.15,1,1));box('#4c249f',(0,-.39,.72),(.5,.1,.26),B,(4,0,0),bev=.05)
            for x in(-.1,.1):tube('#ffd34a',[(x,-.32,1.38),(x*1.2,-.43,1.2),(x*1.1,-.43,1.05)],.018,B)
        else:
            ring('#f3ead6',(0,0,1.42),.25,.085,B);
            for z in(.72,.86,1.0):ring('#26784b',(0,0,z),.47 if z<.9 else .45,.028,B,(0,0,0),(1,.85,1))
            for i in range(5):a=-.32+i*.16;ball('#f3ead6',(a,-.39+abs(a)*.18,1.16),(.045,.03,.045),B,seg=12)
        s.legs=legs
        if legs:
            for x in(-.2,.2):tube('#23284a' if d else '#8a5a34',[(x,0,.5),(x*1.1,-.02,.28),(x*1.1,0,.1)],.15,s.root);ball('#ff5a2e' if d else '#4a2f1c',(x*1.15,-.08,.09),(.17,.26,.11),s.root)
        s.head=empty((0,0,1.48),B);H=empty((0,0,.5),s.head);s.H=H;sk=s.skin
        ball(sk,(0,0,0),(.62,.56,.57),H,seg=48)
        for x in(-1,1):ball(sk,(x*.61,.02,-.05),(.1,.08,.14),H)
        ball(sk,(0,-.58,-.1),(.075,.07,.065),H)
        s.ew=[];s.pu=[];s.lid=[];s.br=[]
        for x in(-1,1):
            if d:
                e=ball('#ffffff',(x*.235,-.45,.07),(.21,.17,.21),H,rough=.2);s.ew.append(e);s.pu.append(ball('#0c0a10',(x*.235,-.615,.07),(.05,.03,.05),H,rough=.1))
                for a in(20,75,140,200,262,320):
                    a=a+x*9;pp=[(cos(R(a))*r,-math.sqrt(max(0,1-r*r))*1.012+(.0),sin(R(a+(.0 if i%2 else 9)))*r) for i,r in enumerate((.93,.74,.52))];tube('#e02020',pp,.021,e,rough=.3)
                ring('#8b5a8a',(x*.235,-.43,.04),.2,.03,H,(80,0,0),(1.03,1.05,1))
            else:
                e=ball('#ffffff',(x*.22,-.47,.04),(.125,.085,.14),H,rough=.2);s.ew.append(e);s.pu.append(ball('#2a1a12',(x*.22,-.545,.03),(.065,.03,.08),H,rough=.1))
                s.lid.append(ball(sk,(x*.22,-.475,.115),(.145,.1,.1),H,(18,0,0)))
                ring('#2b2b33',(x*.225,-.57,.03),.19,.02,H,(90,0,0),rough=.25)
                tube('#2b2b33',[(x*.4,-.56,.04),(x*.56,-.3,.05),(x*.6,-.02,.03)],.018,H)
            s.br.append(box('#c8361a' if d else '#3a2418',(x*.24,-.55 if d else -.53,.33 if d else .29),(.2,.05,.05),H,(0,x*(18 if d else -4),0),bev=.024))
        if not d:tube('#2b2b33',[(-.04,-.57,.05),(0,-.59,.075),(.04,-.57,.05)],.018,H)
        if d: # つんつん頭＋ヘッドホン
            random.seed(4);hc='#f04a24'
            ball(hc,(0,.1,.13),(.63,.55,.52),H);ball(hc,(0,.17,-.1),(.575,.47,.44),H)
            for a in range(0,360,30):
                for t,l in((38,.42),(68,.4)):
                    aa=a+(15 if t>50 else 0)
                    if t>50 and 215<aa%360<325:continue
                    v=Vector((sin(R(t))*cos(R(aa)),sin(R(t))*sin(R(aa)),cos(R(t))));q=v.to_track_quat('Z','Y').to_euler();p=Vector((0,.08,.1))+Vector((v.x*.6,v.y*.52,v.z*.56));cone(hc,p,.17,.01,l,H,[math.degrees(z)+random.uniform(-10,10) for z in q],bev=0,v=20)
            cone(hc,(0,.05,.72),.17,.01,.4,H,(8,10,0),bev=0,v=20)
            for x,r in((-.27,24),(-.02,-6),(.22,-26)):cone(hc,(x,-.44,.44),.13,.01,.3,H,(155,r,0),bev=0,v=20)
            ring('#17181f',(0,.06,.08),.7,.045,H,(90,0,0),(1,1.02,1),rough=.3)
            for x in(-1,1):cone('#17181f',(x*.68,.04,-.05),.19,.17,.16,H,(0,90,0),bev=.04,rough=.3);cone('#35f0c8',(x*.765,.04,-.05),.1,.1,.02,H,(0,90,0),bev=.005,em=1.6)
        else: # 丸いおかっぱ
            hc='#4a2d1e';ball(hc,(0,.1,.1),(.66,.58,.56),H)
            for x in(-1,1):ball(hc,(x*.55,.06,-.12),(.17,.36,.36),H)
            ball(hc,(0,.34,-.12),(.56,.34,.38),H)
            for i in range(5):x=-.36+i*.18;ball(hc,(x,-.4+abs(x)*.35,.4),(.135,.13,.15),H)
        s.mouths={}
        dk='#5a1420'
        s.mouths['flat']=[tube(dk,[(-.1,-.545,-.27),(0,-.555,-.27),(.1,-.545,-.27)],.02,H)]
        s.mouths['smile']=[tube(dk,[(-.13,-.53,-.22),(0,-.545,-.29),(.13,-.53,-.22)],.02,H)]
        s.mouths['frown']=[tube(dk,[(-.13,-.52,-.3),(0,-.545,-.24),(.13,-.52,-.3)],.02,H)]
        s.mouths['open']=[ball(dk,(0,-.485,-.29),(.17,.07,.13),H,rough=.8),ball('#f06a6a',(0,-.52,-.35),(.1,.04,.05),H),box('#ffffff',(0,-.545,-.205),(.2,.03,.05),H,bev=.012)]
        s.mouths['yell']=[ball(dk,(0,-.44,-.32),(.25,.12,.2),H,rough=.8),ball('#f06a6a',(0,-.5,-.42),(.15,.06,.07),H),box('#ffffff',(0,-.545,-.18),(.3,.03,.06),H,bev=.012)]
        s.mouths['o']=[ball(dk,(0,-.52,-.28),(.06,.04,.07),H,rough=.8)]
        for v in s.mouths.values():
            for o in v:o.hide_render=True
        s.arm=[tube(s.top,[(0,0,0)]*3,.125,B) for _ in range(2)];s.hand=[ball(s.skin,(0,0,0),.135,B) for _ in range(2)]
        for x in(-1,1):ball(s.top,(x*.42,-.02,1.22),.135,B)
        s.e0=[e.location.copy() for e in s.ew];s.p0=[p.location.copy() for p in s.pu];s.b0=[b.location.copy() for b in s.br];s.l0=[l.location.copy() for l in s.lid]
        s.lash=[]
        if not d:
            for x in(-1,1):o=tube('#2a1a12',[(x*.22-.115,-.55,.03),(x*.22-.06,-.578,-.02),(x*.22,-.588,-.035),(x*.22+.06,-.578,-.02),(x*.22+.115,-.55,.03)],.016,H);o.hide_render=True;s.lash.append(o)
        s.pose()
    def pose(s,hands=((-.3,-.5,.85),(.3,-.5,.85)),head=(0,0,0),hp=(0,0,0),lean=0,bob=0,look=(0,0),mouth='flat',brow=0,lid=0,pup=1,elbow=.22):
        s.body.location=(0,0,bob);s.body.rotation_euler=(R(lean),0,0);s.head.rotation_euler=[R(a) for a in head];s.head.location=(hp[0],hp[1],1.48+hp[2])
        for i,x in enumerate((-1,1)):
            sh=Vector((x*.42,-.02,1.22));h=Vector(hands[i]);m=(sh+h)/2+Vector((x*elbow,.06,-.16));settube(s.arm[i],[sh,m,h]);s.hand[i].location=h
            s.pu[i].location=s.p0[i]+Vector((look[0]*(.09 if s.k=='d' else .05),(.03 if s.k=='d' else .01)*(look[0]**2+look[1]**2),look[1]*(.09 if s.k=='d' else .05)));q=(.05,.03,.05) if s.k=='d' else (.065,.03,.08);s.pu[i].scale=[q[0]*pup,q[1],q[2]*pup]
            s.br[i].location=s.b0[i]+Vector((0,0,brow*.07))
            if s.lid:s.lid[i].location=s.l0[i]+Vector((0,-.02*lid,-.075*lid))
            if s.lid and lid>1.1:s.lid[i].location=s.e0[i]+Vector((0,-.012,.0));s.lid[i].scale=(.142,.1,.156);s.lid[i].rotation_euler=(0,0,0);s.lash[i].hide_render=False
        for k,v in s.mouths.items():
            for o in v:o.hide_render=k!=mouth
def controller(par,loc,rot=(35,0,0),c='#20222c'):
    g=empty(loc,par,rot);box(c,(0,0,0),(.42,.2,.09),g,bev=.04,rough=.35)
    for x in(-1,1):ball(c,(x*.21,.0,-.04),(.1,.14,.08),g,rough=.35);ball('#0a0a0e',(x*.1,-.05,.06),(.045,.045,.04),g)
    for i,q in enumerate(('#35f0c8','#ffd34a','#ff4a4a','#5a9bff')):a=i*pi/2;ball(q,(.2+cos(a)*.045,.04+sin(a)*.045,.05),.02,g,seg=12,em=.5)
    return g
def area(loc,tgt,e,size,c='#ffffff'):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=size;l.color=hexc(c);o=bpy.data.objects.new('a',l);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def cam(loc,tgt,lens=50):
    o=S.camera
    if not o:c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);S.camera=o
    o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.data.lens=lens;o.data.sensor_fit='VERTICAL';o.data.sensor_height=36
def world(c,s):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*hexc(c),1);b.inputs[1].default_value=s
def new(w,h,spp):
    global S;MAT.clear();bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=False;c.max_bounces=4;c.diffuse_bounces=2;c.glossy_bounces=2;c.transmission_bounces=1;c.caustics_reflective=c.caustics_refractive=False;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.sample_clamp_indirect=3
    S.render.use_persistent_data=True;S.render.resolution_x=w;S.render.resolution_y=h;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=95;S.view_settings.view_transform='Standard'
def shot(path):S.render.filepath=path;bpy.ops.render.render(write_still=True)
