# 曲「天国と地獄」（オッフェンバック）と効果音。全部ここで合成する。python3 mix.py → audio.wav
import numpy as np,json,subprocess,wave
SR=44100;P=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./plan.js")))']));END=P['END'];I0,ID=P['INS']
for k in('cut','bubble'):
    for r in P[k]:
        for i in(0,1):
            if r[i]>=I0+ID-1e-6:r[i]-=ID
N=int(END*SR)
M=np.zeros((N+SR*4,2));X=np.zeros((N+SR*4,2));rg=np.random.default_rng(4)
tt=lambda d:np.arange(int(d*SR))/SR
def put(B,t,s,v=1,pan=0,raw=0):  # 18.8秒以降は、差しこんだ場面の分だけ後ろへ
    i=int((t+(ID if t>=I0-1e-6 and not raw else 0))*SR);s=s[:len(B)-i];B[i:i+len(s),0]+=s*v*np.sqrt((1-pan)/2)*1.414;B[i:i+len(s),1]+=s*v*np.sqrt((1+pan)/2)*1.414
def lp(x,f):
    F=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(q/f)**4),len(x))
def hp(x,f):return x-lp(x,f)
def env(n,a=.004,r=.05):
    e=np.ones(n);A=max(1,int(a*SR));R=min(n,int(r*SR));e[:A]=np.linspace(0,1,A)[:n];e[-R:]*=np.linspace(1,0,R);return e
def osc(f,d,kind='sq',f2=None,br=7,dec=0,vib=0):
    t=tt(d);fr=np.full(len(t),f) if f2 is None else f*(f2/f)**(t/d);fr=fr*(1+vib*np.sin(2*np.pi*6*t));ph=np.cumsum(fr)/SR*2*np.pi;s=0
    for h in range(1,br+1):
        if kind=='sq'and h%2==0:continue
        if kind=='tri':
            if h%2==0:continue
            s=s+np.sin(h*ph)/h**2*(-1)**((h-1)//2)
        elif kind=='sin':s=np.sin(ph);break
        else:s=s+np.sin(h*ph)/h
    return s*env(len(t))*np.exp(-t*dec)
mid=lambda n:523.25*2**(n/12)
noise=lambda d:rg.uniform(-1,1,int(d*SR))
def kick(v=1):t=tt(.28);return np.sin(2*np.pi*(48*t+22*(1-np.exp(-t*30))/3*1.0))*np.exp(-t*13)*v*env(len(t))
def snare():t=tt(.17);return (hp(noise(.17),1400)*.7+np.sin(2*np.pi*190*t)*.5)*np.exp(-t*22)
def hat():t=tt(.05);return hp(noise(.05),6500)*np.exp(-t*80)
def cym(d=1.6):t=tt(d);return hp(noise(d),4000)*np.exp(-t*3.2)*env(len(t))
def pluck(f,d=.9):  # 琴
    n=int(SR/f);b=rg.uniform(-1,1,n);o=np.empty(int(d*SR))
    for i in range(len(o)//n+1):
        k=o[i*n:(i+1)*n];k[:]=b[:len(k)];b=.5*(b+np.roll(b,1))*.996
    return o*env(len(o),.001,.1)
def brass(f,d,v=0):return lp(osc(f,d,'saw',br=14,vib=v),2600)*env(int(d*SR),.02,.06)
def boom(d=1.6):t=tt(d);return np.tanh((lp(noise(d),500)*6*np.exp(-t*4)+np.sin(2*np.pi*(38*t+40*(1-np.exp(-t*9))/9*2))*1.6*np.exp(-t*3.5)))*env(len(t),.002,.3)
def whoosh(d=.35):t=tt(d);n=noise(d);return (lp(n,900)*t/d+hp(lp(n,5000),900)*(t/d)**2)*env(len(t),.05,.08)*1.6
def bell(f,d=2.2):t=tt(d);return sum(np.sin(2*np.pi*f*q*t)*a*np.exp(-t*k)for q,a,k in[(1,1,1.6),(2.76,.5,3),(5.4,.28,5),(8.9,.12,9)])*env(len(t),.001,.2)
thud=lambda:np.sin(2*np.pi*(55*tt(.35)+6*(1-np.exp(-tt(.35)*25))))*np.exp(-tt(.35)*10)*1.3+lp(noise(.35),700)*np.exp(-tt(.35)*18)*1.5
slide=lambda a,b,d:osc(a,d,'sin',b,vib=.01)
# しゃべり（1文字ごとの「もごもご」声）
def talk(t0,s,base,kind='saw',sp=.075,v=.5,pan=0):
    r=np.random.default_rng(len(s)*7+int(base))
    for i,c in enumerate([c for c in s if c not in '、。…！？「」 ']):
        f=base*r.choice([.84,.94,1,1.12,1.26]);a=osc(f,sp*.92,kind,f*r.choice([.92,1.06]),br=20);fm=r.choice([500,750,1000,1500]);y=lp(hp(a,fm*.6),fm*1.5)*1.3+lp(a,400)*.5;put(X,t0+i*sp,y*env(len(y),.008,.02),v,pan)
# ---- 曲 ----
TUNE=[0,None,None,None,2,5,4,2,7,None,7,None,7,9,4,5,2,None,2,None,2,5,4,2,0,12,11,9,7,5,4,2];ROOT=[0,7,0,7,7,7,0,7]
def cancan(t0,t1,key=0,full=0,v=1,st=.1):
    k=0;t=t0
    while t<t1-1e-6:
        q=k%32;rep=k//32;n=TUNE[q];b=(k>>2)%8;rt=ROOT[b]
        if n is not None:
            L=st*(3.4 if q==0 else 1.7 if q in(8,10,16,18)else .95);put(M,t,osc(mid(n+key),L,'sq',br=9,dec=2),.17*v,-.15)
            if full or rep%2:put(M,t,osc(mid(n+key+12),L,'tri',br=5,dec=3),.16*v,.3)
            if full:put(M,t,brass(mid(n+key-12),L),.2*v,.1);put(M,t,osc(mid(n+key-(3 if n in(0,5,7,12)else 3)),L,'sq',br=5,dec=3),.05*v,-.45)
        if k%4==0:put(M,t,osc(mid(rt+key-24),st*1.9,'tri',br=7,dec=4),.5*v);put(M,t,kick(),.62*v)
        if k%4==2:
            for z in((4,7,12)if rt==0 else(5,11,7)):put(M,t,osc(mid(z+key-12),st*.9,'saw',br=8,dec=12),.085*v,.25)
            put(M,t,snare(),.34*v)
        if full or k%2:put(M,t,hat(),.16*v,.35)
        if full and k%32==0:put(M,t,cym(1.3),.22*v)
        k+=1;t=t0+k*st
# 発表：太鼓のロールと「ジャン」
for i,t in enumerate(np.arange(0,1.55,.045)):put(M,t,snare(),.1+.3*(t/1.55)**1.5,(-1)**i*.15)
put(M,0,whoosh(1.58),.18)
for f in(0,4,7,12,16):put(M,1.6,brass(mid(f-12),1.1,.004),.17,(f-8)/20)
put(M,1.6,cym(2),.5);put(M,1.6,kick(),.9);put(M,1.6,bell(262,2),.15);put(X,1.6,boom(.9),.35)
for i,t in enumerate(np.arange(1.65,2.5,.08)):put(X,t,lp(noise(.05),3000)*np.exp(-tt(.05)*50),.35,rg.uniform(-.6,.6))  # 紙ふぶき
put(X,2.35,slide(1100,300,.35),.25,.4);put(X,2.72,thud(),.6,.4);put(X,2.5,whoosh(.2),.4);put(X,2.72,thud(),.5)
# 部長年の世界：琴（自作）＋木の音
SC=[0,1,5,7,8,12,13,17];PH=[5,None,4,5,3,None,2,3,1,2,3,None,4,3,2,None,5,6,5,4,3,None,4,None,2,3,2,1,0,None,0,None]
i=0
for t in np.arange(3.6,11.3,.2):
    if not(8.95<t<10.2):
        p=PH[i%32]
        if p is not None:put(M,t,pluck(mid(SC[p]-5)),.42,-.2 if i%2 else .2);put(M,t+.01,pluck(mid(SC[p]-17)),.24,.1)
        if i%4==0:put(M,t,kick(),.45);put(M,t,pluck(mid([-29,-24][(i//4)%2])),.4)
        if i%4==2:put(M,t,osc(950,.05,'sin',dec=50),.3,.4)
    i+=1
put(M,3.6,bell(392,2),.2)
for j,f in enumerate((0,4,7,12)):put(X,3.7+j*.09,osc(mid(f),.5,'tri',dec=5),.25)          # 日の出
put(X,3.6,whoosh(.9),.4)
put(X,6.1,osc(150,.12,'saw',90),.35,.3)
for q in np.arange(6.18,7.7,.045):put(X,q,hp(noise(.05),1800)*np.exp(-tt(.05)*60),.28*(.5+rg.random()*.7),rg.uniform(-.7,.7))
put(X,7.05,whoosh(.3),.8);put(X,7.35,thud(),.8)
for j in range(5):put(X,7.9+j*.2,osc(700+j*60,.09,'sq',1100+j*60,dec=10),.13)
put(X,8.98,hp(noise(.12),1500)*np.exp(-tt(.12)*20),.5)
for j,(f,d)in enumerate([(7,.22),(6,.22),(5,.22),(4,.62)]):                                            # トホホ
    w=brass(mid(f-15),d,.012 if j==3 else 0);put(M,9.08+j*.24,w,.5)
put(X,11.05,lp(noise(.16),300),1.6);put(X,11.4,boom(),.95);put(X,11.42,whoosh(.4),.6);put(X,11.68,slide(500,1300,.3),.16,-.5);put(X,11.9,thud(),.8,.5)
for j in range(7):put(M,11.5+j*.18,brass(mid([0,0,0,-4,0,0,0][j]-24),.15),.42)
# 神様
for j,f in enumerate((0,4,7,11,14,19)):put(M,12.85+j*.09,pluck(mid(f),1.6),.25,(j-3)/5);put(M,14.15+j*.06,pluck(mid(f-2),1.4),.2,(3-j)/5)
for t in(12.95,13.19,13.43,13.67):put(X,t,thud(),.35)
put(X,14.6,bell(1318,1.8),.3)
# スタート
for t in(16,16.4,16.8):put(X,t,osc(440,.16,'sq'),.26)
put(X,17.2,osc(880,.5,'sq'),.25);put(X,17.2,boom(.8),.5);put(X,17.25,whoosh(.5),.7)
cancan(17.2,18,0,0);cancan(18,18.8,0,0,.22)
for t in(18.05,):put(X,t,lp(osc(75,.38,'saw',95,br=25)*(1+.8*np.sin(2*np.pi*28*tt(.38))),900),.6);put(X,t+.42,slide(900,1500,.28),.13)
# 起きて追いつく（この場面だけ実際の秒で書く）
put(X,18.88,osc(900,.1,'sq',1700),.3,0,1);put(X,18.9,pluck(mid(12),.5),.5,0,1)
put(X,19.1,slide(400,1100,.28),.2,0,1);put(X,19.42,thud(),.5,0,1)
for j,f in enumerate((7,6,3)):put(X,19.55+j*.13,osc(mid(f-12),.1,'tri',dec=8),.5,(-1)**j*.4,1)
for j in range(5):put(X,19.78+j*.05,snare(),.3,0,1)
put(X,19.9,whoosh(.35),1,0,1);put(X,20.2,slide(300,1500,.65),.16,0,1);put(X,20.2,whoosh(.7),.7,0,1)
for j,f in enumerate((7,12,16,19)):put(X,20.75+j*.06,osc(mid(f),.18,'sq',dec=6),.13,0,1)
_i=ID;ID=0;cancan(20.2,21.2,0,0,.8);ID=_i
cancan(18.8,30.8,0,0,.92)
for c in P['cut']+[[25.2]]:
    for j,f in enumerate((392,392,392,311)):put(X,c[0]+j*.07,osc(f,.3 if j==3 else .07,'saw'),.17)
    put(X,c[0],whoosh(.18),.5)
for t in(19.05,19.4,19.8):put(X,t,thud(),.8)
y=lp(osc(70,.9,'saw',48,br=30)*(1+.7*np.sin(2*np.pi*33*tt(.9)))+noise(.9)*.35,1300);put(X,19.0,y*env(len(y),.05,.3),.75)       # 恐竜
for t in(19.35,19.75,20.1):put(X,t,boom(.6),.4,rg.uniform(-.5,.5))
t=tt(1.5);put(X,20.45,np.sin(2*np.pi*np.cumsum(620+260*np.sin(2*np.pi*5*t))/SR)*env(len(t),.1,.2),.2);put(X,20.9,slide(260,900,.9),.16);
y=lp(osc(150,.4,'saw',230,br=12,vib=.03),900);put(X,21.1,y,.6)                                                                # 牛「モー」
put(X,22.05,slide(1800,300,.45),.2);put(X,22.5,boom(1),.9);put(X,22.52,lp(osc(900,.12,'sq',200),2500),.25)
for j in range(5):put(X,23.96+j*.25,osc(300+j*40,.12,'sin',620+j*60),.38,-.3);put(X,23.98+j*.25,lp(noise(.05),1200),.5,-.3)
y=lp(noise(2.2),1500)*(.6+.4*np.sin(2*np.pi*38*tt(2.2)));put(X,25.3,y*env(len(y),.5,.2),.55)                                    # 椅子のロケット
for j in range(9):put(X,25.95+j*.2,whoosh(.16),.32,(-1)**j*.5)
put(X,26.05,thud(),.5);put(X,26.25,thud(),.5)
put(X,27.95,slide(300,1400,.4),.18)
for j in range(5):put(X,28.4+j*.03,bell(1500+j*260,.8),.22,j/5-.4)
put(X,28.4,snare(),.9);put(X,28.66,thud(),.9,.3);put(X,28.7,slide(900,260,.5),.24,.5)
for j,f in enumerate((7,12,16,19)):put(X,29.3+j*.08,osc(mid(f),.25,'sq',dec=6),.13)
# ゴール前：曲が止まり、心臓の音
put(X,30.72,osc(600,.5,'saw',60),.3)
for t in(31,31.14,31.5,31.64,31.95,32.07):put(X,t,kick(),1)
y=hp(noise(1.1),800)*(tt(1.1)/1.1)**3;put(X,31.3,y,.5);put(M,30.85,brass(mid(-24),1.5,.006),.35);put(M,30.85,brass(mid(-18),1.5,.006),.25)
# 大宣伝
put(X,32.4,boom(2),1.1);put(M,32.4,cym(2.4),.6);cancan(32.4,46.8,2,1,1)
for c in(32.45,34):put(X,c,snare(),.4)
for t in(35.6,37.2,38.8):put(X,t,whoosh(.2),.6);put(X,t+.08,thud(),.4)
put(X,37.2+.2,osc(500,.15,'sq',1100),0)
for j in range(9):put(X,40.4+max(0,-.12+j*.16),hp(noise(.07),1500)*np.exp(-tt(.07)*40),.5,(j%3-1)*.5)
put(X,41.8,thud(),1);put(X,41.85,bell(1046,1.6),.25);put(X,42.8,boom(1.2),.6)
for t in(43.3,43.7,44.1):put(X,t,osc(mid(14),.14,'sq',mid(21),dec=8),.16)
put(X,45.15,whoosh(.2),.6);put(X,45.3,thud(),.6)
for z in(0,4,7,12,16,24):put(M,46.8,brass(mid(z+2-12),.7),.16,(z-12)/20)
put(M,46.8,cym(1),.5);put(M,46.8,kick(),1)
# 声
V={'わたしも年男だ':(120,'saw'),'おはよう':(105,'saw'),'仕事始めは元日だ':(120,'saw'),'わたしの年だ！':(125,'saw'),'部長年も、よろしく':(120,'saw'),'じゃ、レースで。':(250,'tri')}
for a,b,s,*_ in P['bubble']:
    if s in V:f,k=V[s];talk(a+.05,s,f,k,.11,.75 if k=='saw'else 1.0)
for(a,b,h,n,s),(f,k)in zip(P['cut'],[(70,'saw'),(420,'sq'),(85,'saw'),(300,'tri')]):talk(a+.45,s,f,k,.07,.6)
# 声と効果音のときは曲を少し下げる
e=np.abs(X).max(1);w=int(.04*SR);e=np.convolve(e,np.ones(w)/w,'same');duck=1-.38*np.clip(e*2.2,0,1);A=M*.8*duck[:,None]+X*.8
A=A[:N];A*=np.minimum(1,np.arange(N)[::-1]/(.25*SR))[:,None];A=np.tanh(A*1.15);A=A/np.abs(A).max()*.86
w=wave.open('audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((A*32767).astype('<i2').tobytes());w.close()
for t in range(0,int(END),3):print(t,round(float(20*np.log10(np.sqrt((A[t*SR:(t+3)*SR]**2).mean())+1e-9)),1),end=' | ')
