import json,os,wave,numpy as np
K=open(os.environ['KIRE']).read();head=K[:K.index('# 効果音：')].replace('src, card, out = sys.argv[1:4]; END = 3.2','');g={'__file__':os.environ['KIRE']};exec(compile(head,'k','exec'),g)
SR=48000;P=json.load(open('plan.json'));t=0;S0={}
for p in P:S0[p[0]]=t;t+=p[1]
n=int(t*SR);M=np.zeros(n+SR*3);F=np.zeros(n+SR*3)
def ld(k,r=1):
    x=np.fromfile(f'snd/{k}.f32',np.float32).astype(float);m=int(len(x)*SR/22050/r);return np.interp(np.arange(m)*len(x)/m,np.arange(len(x)),x)
def put(B,a,x,v):i=int(a*SR);m=min(len(x),len(B)-i);B[i:i+m]+=x[:m]*v
def loop(k,a,b,v,r=1,fo=.05):
    x=ld(k,r);m=int((b-a)*SR);y=np.tile(x,m//len(x)+1)[:m].copy();f=int(fo*SR);y[:400]*=np.linspace(0,1,400);y[-f:]*=np.linspace(1,0,f);put(M,a,y,v)
S=lambda k,o=0:S0[k]+o;rng=np.random.default_rng(3)
loop('m0',S('pts'),S('mouth',1.1),1.15);loop('m2',S('mouth',1.1),S('game'),1.0);loop('m3',S('game'),S('end',.0),.72,1.0,.12);loop('m0',S('end',.9),t,1.0,.9,.9)
put(F,S('hook',.2),ld('slam'),.75);put(F,S('hook',.2),ld('sting'),.75);put(F,S('hook',1.0),ld('sting',.8),.8);put(F,S('hook',1.0),ld('slam'),.6)
for k in S0:
    if k not in('hook',):put(F,S(k)-.08,g['whoosh'](.22),.12)
for i in range(46):put(F,S('pts',.1+i*.047),g['pop_'](500+i*18+rng.integers(0,60)),.055+.001*i)
put(F,S('pts',2.3),ld('ding'),.5)
put(F,S('wire',.85),ld('whoosh',.45),.7);put(F,S('wire',2.0),ld('splat'),.45)
put(F,S('bald',.45),g['moku'](300),.4);put(F,S('bald',.7),g['moku'](240),.4)
for i in range(16):put(F,S('vein',.25+i*.115),g['band'](int(SR*.07),1500,6000)*np.hanning(int(SR*.07)),.16)
put(F,S('iris'),ld('boing'),.8);put(F,S('iris',.08),ld('splat',1.4),.4);put(F,S('iris',.75),g['rise'](1.0),.3);put(F,S('iris',1.75),ld('heart'),.8)
for i in range(20):put(F,S('hair',.02+i*.07),ld('shing',1.6+.02*i)[:4500]*np.linspace(1,0,4500),.55)
for i in range(11):put(F,S('hat',.16+i*.11),ld('pat',1.3+.06*i),.6)
put(F,S('hat',1.5),ld('ding'),.4)
f=lambda q:.42 if q<1.1 else .2 if q<1.9 else .085
last=0
for i in range(int(2.9*200)):
    q=i/200;m=int(q/f(q))%2
    if m!=last:put(F,S('mouth',q),g['pop_'](380 if m else 620),.3);last=m
put(F,S('mouth',1.9),ld('sting',1.1),.5)
put(F,S('game'),ld('slam'),.6)
for i in range(18):put(F,S('game',.1+i*.19),ld('flop',1+.1*(i%3)),.3)
put(F,S('end'),ld('slam'),.7);put(F,S('end',.03),ld('sting',.7),.5);put(F,S('end',1.0),g['pop_'](520),.4);put(F,S('end',1.15),ld('ding'),.6)
y=(M*.8+F*.85)[:n];y[-int(.2*SR):]*=np.linspace(1,0,int(.2*SR));print(t,'max',np.abs(y).max().round(2),'曲',np.sqrt((M[:n]**2).mean()).round(3),'音',np.sqrt((F[:n]**2).mean()).round(3));y=np.tanh(y*1.3)
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y/np.abs(y).max()*31000).astype(np.int16).tobytes())
