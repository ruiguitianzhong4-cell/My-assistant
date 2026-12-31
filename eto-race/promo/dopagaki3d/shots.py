import sys,time;sys.path.insert(0,'.');import kit;from kit import *
D='/tmp/claude-0/s/743052662874/scratchpad/d3/'
WALL={'d':'#8a5ad8','j':'#8cc9a4'}
NOSH=[0];CHS=[]
def room(k,tm='day',back=False):
    w={'day':('#cfe2ff',.55),'eve':('#ffc9a0',.42),'night':('#5a6ad0',.16)}[tm];world(*w)
    box('#c98a4e' if k!='d' else '#5a3f86',(0,0,-.1),(14,12,.2),bev=0);box(WALL.get(k,'#ffb24a'),(0,1.75,3),(14,.2,8),bev=0);box('#fff3df' if k!='d' else '#ffcf4a',(0,1.62,.12),(14,.08,.24),bev=.01)
    sky={'day':'#aee4ff','eve':'#ff9a4a','night':'#1c2560'}[tm]
    if not back: # 窓・棚・小物
        wx=1.02 if k=='d' else -1.02
        box('#fff7ea',(wx,1.6,2.25),(.95,.1,1.15),bev=.03);box(sky,(wx,1.55,2.25),(.8,.06,1.0),bev=0,em={'day':.6,'eve':.75,'night':.5}[tm]);box('#fff7ea',(wx,1.51,2.25),(.05,.06,1.0),bev=0);box('#fff7ea',(wx,1.51,2.25),(.8,.06,.05),bev=0)
        if tm=='night':ball('#fff2b0',(wx+.2,1.5,2.5),.11,em=1.5)
        if NOSH[0]:return
        sx=-wx;box('#7a4a28',(sx,1.45,1.95),(1.0,.4,.06),bev=.015)
        if k=='j':
            for i,(c,h) in enumerate((('#d95a4a',.42),('#3f7fc0',.48),('#e8b83a',.4),('#7a5ab0',.46),('#f0ead8',.44))):box(c,(sx-.38+i*.12,1.4,1.98+h/2),(.1,.28,h),bev=.012)
            cone('#d8744a',(sx+.33,1.4,2.09),.1,.13,.22,bev=.015)
            for a in range(6):ball('#3f9f55',(sx+.33+.12*cos(a),1.4+.1*sin(a),2.32+.05*(a%3)),(.07,.07,.15),rot=(20*sin(a),25*cos(a),0),seg=16)
        else:
            for i,c in enumerate(('#ff4a7a','#35d0ff','#ffd34a','#58e070')):box(c,(sx-.28+i*.02,1.4,2.03+i*.1),(.5,.34,.09),rot=(0,0,i*9-12),bev=.012)
            cone('#e8e8f0',(sx+.33,1.38,2.1),.075,.075,.24,bev=.02,rough=.25,metal=.4);box('#35f0c8',(0,1.6,3.35),(2.6,.05,.05),em=2.2,bev=.01)
def desk(k):box('#e0a868' if k!='d' else '#33284f',(0,-.92,.68),(3.6,.9,.12),bev=.04);box('#b8804a' if k!='d' else '#251d3d',(0,-.85,.3),(3.4,.6,.66),bev=.02)
def lights(k,tm):
    if tm=='day':area((-3,-5,5.2),(0,0,1.4),430,2.5,'#fff0dc');area((4,-3,3),(0,0,1.3),110,3,'#cfe0ff')
    if tm=='eve':area((-3.5,-4.5,3.6),(0,0,1.4),380,2,'#ffb070');area((4,-3,3),(0,0,1.3),90,3,'#b09aff')
    if tm=='night':
        if k=='d':area((0,-3.2,1.5),(0,0,1.8),75,1.2,'#7fa8ff');area((3,1,4),(0,0,1.5),60,2,'#b04aff')
        else:area((1.6,-1.6,2.6),(0,-.2,1.4),70,.5,'#ffc070');area((-3,-5,5),(0,0,1.4),55,2.5,'#8fa0ff')
    if tm!='night':area((2.6,1.2,3.4),(0,0,1.9),55,1);area((-2.6,1.2,3.4),(0,0,1.9),55,1)
def front(k,tm='day'):room(k,tm);desk(k);lights(k,tm);cam((0,-8.2,2.15),(0,0,2.02),60);return Char(k)
def over(kind,scr,two=False,tm='day'):
    k=kind;room(k,tm,True);lights(k,tm);box('#22232b',(0,1.35,2.34),(2.5,.12,1.46),bev=.04,rough=.3);plane(D+scr,(0,1.28,2.34),2.36,1.33,em=.8);box('#7a4a28' if k!='d' else '#33284f',(0,1.1,1.42),(4.4,.8,.1),bev=.02);box('#22232b',(0,1.3,1.54),(.5,.3,.14),bev=.03)
    area((0,1.0,2.4),(0,-2,1.2),45,1.6,'#cfe6ff');cam((0,-8.2,2.15),(0,0,2.02),60)
    if two:a=Char('d',(-.62,-.7,-.72),180);b=Char('j',(.62,-.7,-.76),180);a.root.scale=b.root.scale=(.84,)*3;return a,b
    return Char(k,(.0,-.7,-1.12),180)
W=lambda p,n=1,o=0:sin(2*pi*(p*n+o))
def hook(end=False):
    world('#cfe2ff',.55);box('#e8a04a',(0,0,-.1),(14,12,.2),bev=0);box('#8a5ad8',(-3.5,2.2,3),(7,.2,8),bev=0);box('#4fb58a',(3.5,2.2,3),(7,.2,8),bev=0);d=Char('d',(-.8,0,0),8,True);j=Char('j',(.8,0,0),-8,True);CHS[:]=[d,j];lights('','day')
    cam((0,-10.6,2.15),(0,0,2.0),62);c=controller(d.body,(0,-.66,1.06),(50,0,0))
    def f(p):
        if end:
            c.location=(-.52,-.35,2.3+.06*W(p));d.pose(hands=((-.6,-.25,2.2+.1*W(p)),(.62,-.25,2.2+.1*W(p,1,.5))),mouth='yell',brow=1.2,bob=.09*abs(W(p)),head=(0,8*W(p),0));j.pose(hands=((-.28,-.55,1.02),(.62,-.42,1.75+.06*W(p))),mouth='open',lid=-.1,brow=.4,head=(0,-5+3*W(p),0),bob=.03*abs(W(p)))
        else:
            c.location=(.02*W(p,3),-.66,1.06+.02*W(p,4));d.pose(hands=((-.2,-.62,1.02+.03*W(p,4)),(.2,-.62,1.02+.03*W(p,4,.5))),mouth='yell',brow=1,look=(.5*W(p),-.3),head=(3,3*W(p,2),0),bob=.02*W(p,4));j.pose(hands=((-.5,-.25,.72),(.72,-.35,1.7+.0*p)),mouth='smile',lid=.3,head=(0,4*W(p),0));h=Vector((.66+.12*W(p,2),-.38,1.72));j.pose(hands=((-.5,-.25,.72),h),mouth='smile',lid=.3,head=(0,4*W(p),0))
    return f
def j1():
    s=front('j');g=empty((0,-.72,1.0),s.body,(-28,0,0));
    for x in(-1,1):box('#fffaf0',(x*.2,0,0),(.4,.04,.52),g,rot=(0,0,x*-16),bev=.01);box('#3f7fc0',(x*.2,-.03,0),(.43,.03,.56),g,rot=(0,0,x*-16),bev=.012)
    return lambda p:s.pose(hands=((-.42,-.68,.95),(.42,-.68,.95)),look=(.8*W(p),-.9),lid=.55,mouth='flat',head=(9+2*W(p),0,3*W(p)))
def d1():
    s=front('d');c=controller(s.body,(0,-.7,1.1),(50,0,0))
    def f(p):c.rotation_euler=(R(50),R(8*W(p,2)),0);s.pose(hands=((-.22,-.68,1.06+.05*W(p,4)),(.22,-.68,1.06+.05*W(p,4,.5))),mouth='open',brow=.8,look=(.9*W(p,2),.2),head=(2,5*W(p,2),0),bob=.02*W(p,4),pup=.85)
    return f
def j2():
    s=over('j','scr_village.png');return lambda p:s.pose(head=(3+4*W(p),3*W(p),0))
def d2():
    s=front('d');c=controller(s.body,(0,-.7,1.1),(50,0,0))
    def f(p):s.pose(hands=((-.22,-.68,1.06),(.24,-.68,1.1+.07*W(p,4))),mouth='flat',brow=-.6,look=(0,.0),head=(0,-9,0),pup=.55,hp=(.02,0,-.03))
    return f
def d2b():
    s=over('d','scr_quest.png');return lambda p:s.pose(head=(0,16+3*W(p),0))
def mug(par,loc):
    g=empty(loc,par);cone('#f3ead6',(0,0,0),.12,.135,.26,g,bev=.02);ring('#f3ead6',(.15,0,0),.075,.022,g,(90,0,0));ball('#6a3a1a',(0,0,.12),(.11,.11,.015),g);return g
def j3():
    s=front('j');m=mug(s.body,(0,-.72,1.38))
    def f(p):z=.03*W(p);m.location=(.0,-.75,1.32+z);m.rotation_euler=(R(12),0,0);s.pose(hands=((-.17,-.72,1.3+z),(.17,-.72,1.3+z)),lid=1.35,mouth='smile',brow=.3,head=(-2+2*W(p),0,0))
    return f
def d3():
    s=front('d');g=empty((0,-.72,1.12),s.body,(-32,0,0));box('#15161c',(0,0,0),(.27,.04,.5),g,bev=.03,rough=.3);box('#8fd0ff',(0,.025,0),(.23,.01,.44),g,em=1.6,bev=.004);area((0,-1.0,1.35),(0,-.3,2.1),2.2,.3,'#9fd4ff').parent=s.body
    c=controller(s.root,(.95,-.95,.82),(0,0,20))
    return lambda p:s.pose(hands=((-.16,-.7,1.02),(.17,-.72,1.1+.09*(p*2%1))),look=(.15*W(p),-1),mouth='flat',brow=-.2,head=(12,2*W(p),0),pup=.8)
def d3b():
    s=over('d','scr_ready.png');return lambda p:s.pose(head=(24+2*W(p),0,0),hp=(0,-.05,-.05))
def j4():
    s=front('j','day');box('#fffaf0',(0,-.98,.76),(.7,.42,.04),bev=.008,rot=(6,0,0));box('#d95a4a',(0,-.98,.745),(.76,.46,.03),bev=.01,rot=(6,0,0));g=empty((0,0,0),s.body);cone('#ffc93a',(0,0,.14),.025,.025,.34,g,bev=0);cone('#3a2a20',(0,0,-.05),.002,.025,.06,g,bev=0)
    def f(p):x=.14+.1*W(p,2);h=(x,-.8,.88+.015*W(p,4));g.location=(x-.02,-.86,.92);g.rotation_euler=(R(-14),R(24),0);s.pose(hands=((-.34,-.76,.84),h),look=(.4*W(p),-1),lid=.55,mouth='flat',brow=-.25,head=(13,3*W(p),0))
    return f
def d4():
    s=front('d');area((0,-3.5,2),(0,0,1.8),150,1.5,'#ff3020');c=controller(s.body,(0,-.7,1.15),(50,0,0))
    def f(p):c.location=(.05*W(p,3),-.7,1.15+.05*W(p,4));s.pose(hands=((-.22+.05*W(p,3),-.68,1.12+.05*W(p,4)),(.22+.05*W(p,3),-.68,1.12+.05*W(p,4))),mouth='yell',brow=-1.4,look=(0,-.1),head=(4,0,9*W(p,2)),pup=.45,bob=.03*W(p,4))
    return f
def j5():
    s=front('j','eve');T=[ball('#8fdcff',(0,0,0),(.05,.035,.07),s.H,rough=.05,em=.35) for _ in range(4)];ha=box('#ffffff',(0,0,0),(.2,.05,.18),s.body,bev=.04)
    def f(p):
        for i,t in enumerate(T):x=(-1,1)[i%2];q=(p+i*.25)%1;t.location=(x*(.25+.03*q),-.57+.0*q,-.13-.34*q);t.scale=(.05,.035,.07)
        ha.location=(.3,-.74,1.22);s.pose(hands=((-.3,-.62,.9),(.3,-.66,1.15)),lid=.95,mouth='smile',brow=.75,head=(-3,3*W(p),0),bob=.015*W(p,2))
    return f
def d5():
    s=front('d','eve');random.seed(2);cs=('#ff4a7a','#35d0ff','#ffd34a','#58e070','#ff8a3a','#f4f0ff')
    for i in range(12):sd=-1 if i<6 else 1;k=i%6;box(cs[(i*5+i//6)%6],(sd*(1.0)+random.uniform(-.05,.05),-.95,.79+k*.115),(.52,.36,.105),rot=(0,0,random.uniform(-14,14)),bev=.012)
    return lambda p:s.pose(hands=((-.33,-.62,1.28),(.34,-.7,.86)),head=(3,-13+2*W(p),0),hp=(-.06,-.06,-.1),look=(.7*W(p),.1),mouth='frown',brow=-.4,pup=.6)
def j6():
    s=front('j','night');cone('#e8d0a0',(1.05,-.85,.78),.16,.14,.05);tube('#c8a060',[(1.05,-.85,.8),(1.08,-.85,1.1),(1.05,-.85,1.38)],.025);cone('#ffe2a0',(1.05,-.85,1.45),.27,.14,.3,em=1.6)
    return lambda p:s.pose(hands=((-.62,.05,2.55+.05*W(p)),(.62,.05,2.55+.05*W(p))),lid=1.3,mouth='o',brow=.5,head=(-7+2*W(p),0,0),bob=.02*W(p),elbow=.36)
def d6():
    s=front('d','night');return lambda p:s.pose(hands=((-.55,-.62,.84),(.55,-.62,.84)),head=(-6,10+1.5*W(p),0),hp=(0,-.02,-.08),mouth='o',look=(.0,.35),pup=.5,brow=-.2,lean=2+1.5*W(p))
def p1():
    a,b=over('x','scr_hitsuji.jpg',True)
    def f(p):a.pose(head=(2,10*W(p),0),bob=.05*abs(W(p)));b.pose(head=(2+4*W(p),-6,0))
    return f
def p2():
    s=front('d');c=controller(s.body,(0,-.7,1.2),(50,0,0))
    def f(p):z=.1*abs(W(p));c.location=(0,-.7,1.2+z*.5);s.pose(hands=((-.22,-.68,1.16+z*.5),(.22,-.68,1.16+z*.5)),mouth='yell',brow=1.3,look=(.2*W(p),.1),head=(-3,7*W(p),0),bob=z,pup=1.15)
    return f
def p3():
    NOSH[0]=1;s=front('j','night');NOSH[0]=0;area((-2.5,-5,3),(0,0,1.8),90,2,'#fff0dc');box('#fffaf0',(.98,1.42,2.72),(.98,.03,1.42),bev=0);plane(D+'scr_bucho.png',(.98,1.39,2.72),.92,1.36,em=.45)
    return lambda p:s.pose(hands=((-.3,-.62,.92),(.13,-.66,1.42)),look=(.75,.35),lid=.1,mouth='flat',brow=-.5+.5*W(p),head=(0,7+2*W(p),0))
def thumb(): # サムネ用のポーズ
    f=hook()
    def g(p):
        f(.02);d,j=CHS
        d.pose(hands=((-.2,-.66,1.06),(.2,-.66,1.06)),mouth='yell',brow=1.3,look=(.1,-.1),head=(0,0,-6),pup=.75);j.pose(hands=((-.5,-.25,.72),(.6,-.5,1.62)),mouth='flat',lid=.5,brow=-.2,look=(-.8,0),head=(0,0,4))
    return g
SH=dict(thumb=(thumb,1),hook=(hook,10),j1=(j1,8),d1=(d1,8),j2=(j2,6),d2=(d2,8),d2b=(d2b,6),j3=(j3,8),d3=(d3,8),d3b=(d3b,6),j4=(j4,8),d4=(d4,8),j5=(j5,10),d5=(d5,8),j6=(j6,8),d6=(d6,8),p1=(p1,8),p2=(p2,8),p3=(p3,8),end=(lambda:hook(True),10))
if __name__=='__main__':
    import os;w,h,spp,out=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];one=sys.argv[5]=='1'
    for k in sys.argv[6:]:
        fn,n=SH[k];t=time.time();kit.new(w,h,spp);f=fn()
        for i in range(1 if one else n):
            p=f'{D}{out}/{k}_{i:02d}.jpg'
            if not one and os.path.exists(p):continue
            f((i+(.3*n if one else 0))/n);shot(p)
        print('DONE',k,round(time.time()-t,1),flush=True)
