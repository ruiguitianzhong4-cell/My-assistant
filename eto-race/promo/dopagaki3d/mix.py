# 曲（オリジナル・120BPM）と効果音。じっくり＝落ち着いた伴奏、ドパガキ＝同じ曲が忙しくなる。切れ目なし
import json,os,sys,wave,numpy as np
K=open(os.environ['KIRE']).read();head=K[:K.index('# 効果音：')].replace('src, card, out = sys.argv[1:4]; END = 3.2','');g={'__file__':os.environ['KIRE']};exec(compile(head,'k','exec'),g)
SR=48000;P=json.load(open('plan.json'));t=0;ST={}
for p in P:ST[p[0]]=(t,p[1],p[2]);t+=p[1]
TOT=t;n=int(SR*TOT);M=np.zeros(n+SR*4);F=np.zeros(n+SR*4);rng=np.random.default_rng(2)
def put(B,at,x,v):
    i=int(at*SR);
    if i<0 or i>=len(B):return
    m=min(len(x),len(B)-i);B[i:i+m]+=x[:m]*v
hz=lambda m:440*2**((m-69)/12);T=lambda d:np.arange(int(SR*d))/SR;C={}
def memo(f):
    def h(*a):
        k=(f.__name__,)+a
        if k not in C:C[k]=f(*a)
        return C[k]
    return h
@memo
def pluck(m,d=.7):
    N=int(SR/hz(m));b=rng.uniform(-1,1,N);b=(b+np.roll(b,1)+np.roll(b,2))/3;o=[]
    for _ in range(int(SR*d)//N):o.append(b);b=.994*(.5*b+.5*np.roll(b,1))
    y=np.concatenate(o);y=y/np.abs(y).max();y[-800:]*=np.linspace(1,0,800);return y
@memo
def marimba(m):x=T(.5);f=hz(m);return (np.sin(2*np.pi*f*x)*np.exp(-x/.13)+.3*np.sin(2*np.pi*f*4*x)*np.exp(-x/.03))*np.minimum(1,x/.002)
@memo
def bass(m,d=.32):x=T(d+.1);f=hz(m);return (np.sin(2*np.pi*f*x)+.35*np.sin(4*np.pi*f*x)+.12*np.sin(6*np.pi*f*x))*np.minimum(1,x/.004)*np.exp(-x/d)
@memo
def sq(m,d=.09):x=T(d+.03);f=hz(m);return (np.sin(2*np.pi*f*x)+np.sin(6*np.pi*f*x)/3+np.sin(10*np.pi*f*x)/5)*np.minimum(1,x/.002)*np.exp(-x/d)
@memo
def kick():x=T(.25);return np.sin(2*np.pi*(48*x+7.5*(1-np.exp(-x/.028))))*np.exp(-x/.09)
@memo
def snap():x=T(.16);return g['band'](len(x),1200,6500)*np.exp(-x/.035)
@memo
def hat():x=T(.05);return g['band'](len(x),6500,15000)*np.exp(-x/.012)
CH=[(48,[60,64,67]),(45,[57,60,64]),(41,[57,60,65]),(43,[59,62,67])]
MEL=[[79,None,76,79,None,81,79,None],[76,None,72,74,76,None,72,None],[77,None,81,77,None,76,74,None],[74,79,None,77,74,None,71,None]]
def side(t):
    for k,(a,d,s) in ST.items():
        if a<=t+1e-6<a+d:return k,s
    return 'end','v'
for e in range(int(TOT*4)): # 八分音符=0.25秒
    at=e*.25;k,s=side(at);bar=(e//8)%4;b8=e%8;root,cs=CH[bar];busy=s=='d' and k not in('d6','d3b','d2b') or k in('end','p1');stop=k in('d6',) 
    if at>TOT-1.6:break
    if stop: # やるゲームがもうない：伴奏が止まり、低い音だけ
        if b8==0:put(M,at,bass(root-0,.9),.35)
        continue
    if b8 in(0,3,6) or (busy and b8%2==0):put(M,at,bass(root+(12 if b8==6 else 0)),.42)
    if b8%2==1 or busy:
        for i,c in enumerate(cs):put(M,at+i*.008,pluck(c+(0 if busy else 0)),.13)
    m=MEL[(e//8)%4][b8]
    if m:put(M,at,marimba(m if k not in('d3b','d2b') else m-12),.26)
    if busy:
        for q in(0,.125):c=cs[(e*2+(q>0))%3]+12+(12 if (e*2+(q>0))%4==3 else 0);put(M,at+q,sq(c),.055)
        if b8%2==0:put(M,at,kick(),.5)
        if b8%4==2:put(M,at,snap(),.26)
        for q in(0,.125):put(M,at+q,hat(),.07)
    else:
        if b8 in(0,4):put(M,at,kick(),.26)
        if b8 in(2,6):put(M,at,snap(),.1)
for i,c in enumerate((48,60,64,67,72,76)):put(M,TOT-1.5+i*.02,pluck(c,1.4),.2) # 終わりの和音
put(M,TOT-1.5,bass(36+12,.9),.4)
# 場面の頭と、出来事の音
S=lambda k,o:ST[k][0]+o
def ping(m,d=.25):x=T(d);return np.sin(2*np.pi*hz(m)*x)*np.exp(-x/.07)*np.minimum(1,x/.002)
def click(f=1700):x=T(.03);return np.sin(2*np.pi*f*x)*np.exp(-x/.005)
for i,k in enumerate(ST):
    a,d,s=ST[k]
    if i:put(F,a-.09,g['whoosh'](.22),.10);put(F,a,g['pop_'](430 if s=='j' else 640),.24)
put(F,.05,g['dodon'](),.34);put(F,1.75,g['pop_'](700),.3)
for q in range(7):put(F,S('d1',.25+q*.3),g['whoosh'](.16),.2);put(F,S('d1',.28+q*.3),g['pop_'](600+q*70),.16)
for q in range(2):put(F,S('j1',.7+q*.9),g['band'](int(SR*.12),1500,7000)*np.hanning(int(SR*.12)),.12)
for q in range(20):put(F,S('j2',.4+q*.075),sq(72+(q*5)%4,.03),.07)
for q in range(22):put(F,S('d2',.1+q*.083),click(1500+(q%3)*250),.24)
put(F,S('d2b',.12),g['ayashi'](),.24)
put(F,S('j3',1.0),g['rin'](1318,1.2),.10)
for q in range(8):put(F,S('d3',.2+q*.28),click(900),.2)
put(F,S('d3b',.15),g['seq']([1047,1319],.12,.4),.22);put(F,S('d3b',1.3),ping(55,.5),.0)
for q in range(9):put(F,S('j4',.2+q*.23),g['band'](int(SR*.1),2500,8000)*np.hanning(int(SR*.1)),.10)
for q in range(8):put(F,S('d4',.15+q*.3),g['don'](.12),.36);put(F,S('d4',.3+q*.3),click(2100),.16)
put(F,S('d4',2.5),g['gaan'](),.24)
put(F,S('j5',.3),g['harp'](),.18)
put(F,S('d5',1.3),g['moku'](330),.32);put(F,S('d5',1.55),g['moku'](260),.32)
put(F,S('j6',.5),g['kira'](),.14)
put(F,S('d6',.2),g['rin'](523,2.4),.24)
put(F,S('p1',1.2),g['hate'](),.0);put(F,S('p1',.1),g['kira'](),.26);put(F,S('p1',1.75),g['dodon'](),.36)
for q in range(4):put(F,S('p2',.15+q*.55),g['pop_'](500+q*120),.28)
put(F,S('p3',.3),g['ayashi'](),.26);put(F,S('p3',1.5),g['moku'](300),.3)
put(F,S('end',0),g['boom'](),.3);put(F,S('end',1.25),g['pop_'](520),.34);put(F,S('end',1.4),g['kira'](),.24)
y=(M*.62+F*.8)[:n];y[-int(.15*SR):]*=np.linspace(1,0,int(.15*SR));print('長さ',TOT,'最大',round(np.abs(y).max(),2),'曲/効果音 RMS',round(float(np.sqrt((M[:n]**2).mean())*.62),3),round(float(np.sqrt((F[:n]**2).mean())*.8),3))
y=np.tanh(y*1.1);w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y/max(1,np.abs(y).max())*32000).astype(np.int16).tobytes())
