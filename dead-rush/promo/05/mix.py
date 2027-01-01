import json,numpy as np,subprocess,wave,os
H=os.path.dirname(os.path.abspath(__file__));SR=44100;P=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./plan")))'],cwd=H));END=P['END'];L=int(SR*END);rng=np.random.default_rng(3)
bank={k:np.array(v,float) for k,v in json.load(open(os.environ.get('BANK','../pv/v5/bank.json'))).items()};fx=np.zeros(L)
T=lambda d:np.arange(int(SR*d))/SR
def put(s,t,g):
    i=max(0,int(t*SR));n=min(len(s),L-i)
    if n>0:fx[i:i+n]+=s[:n]*g
def lp(x,f):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(q/f)**4)**.5,len(x))
def hp(x,f):return x-lp(x,f)
N=lambda d:rng.standard_normal(int(SR*d));norm=lambda x:x/np.abs(x).max()
boom=lambda n:norm(bank[f'["boom",[{n}]]'])
def sweep(f0,f1,d,a=8):t=T(d);return np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*a))/SR)
def thud(d=.5,f=52):t=T(d);return sweep(f*3,f,d,26)*np.exp(-t/(d*.28))+lp(N(d),900)*np.exp(-t/.05)*.8
def flap(d=.9):t=T(d);return hp(N(d),1800)*(np.sin(2*np.pi*23*t+np.sin(9*t)*3)>.1)*np.exp(-t/.3)*.25
def whoosh(d=.25):t=T(d);return lp(hp(N(d),500),5000)*np.sin(np.pi*t/d)**2
def fall(d=.55):t=T(d);return np.sin(2*np.pi*np.cumsum(1500-1100*t/d)/SR)*np.sin(np.pi*t/d)*.5 # ひゅ〜
def pop(f=700):t=T(.1);return sweep(f*.5,f,.1,40)*np.exp(-t/.03)
def click():t=T(.05);return hp(N(.05),1500)*np.exp(-t/.006)+np.sin(2*np.pi*1900*t)*np.exp(-t/.012)*.5
def squeak(d=.5):t=T(d);return np.sign(np.sin(2*np.pi*np.cumsum(620+240*np.sin(2*np.pi*4*t))/SR))*.18*np.sin(np.pi*t/d)
def chord(fs,d,g=.07):
    t=T(d);o=np.zeros(len(t))
    for i,f in enumerate(fs):
        a=int(i*.05*SR);q=t[:len(t)-a];o[a:]+=(np.sin(2*np.pi*f*q)+.35*np.sin(4*np.pi*f*q))*np.exp(-q/(d*.3))
    return o*g*4
def talk(a,b,f,g=.28):
    for i,t in enumerate(np.arange(a,b,.105)):put(pop(f+f*.2*((i*2)%3)),t,g)
def groan(d=.5,f=95):
    t=T(d);s=np.sign(np.sin(2*np.pi*np.cumsum(f*(1-.25*t/d)+9*np.sin(2*np.pi*6*t))/SR));return norm(lp(s,620)*np.sin(np.pi*t/d)**.6)
def wail(d):
    t=T(d);return norm(lp(np.sign(np.sin(2*np.pi*np.cumsum(560+230*np.sin(2*np.pi*t/1.5-1.57))/SR)),1900)*np.clip(t/.05,0,1)*np.clip((d-t)/.05,0,1))
put(norm(thud(.3,80)),0,.5);talk(.15,1.1,210);put(norm(thud(.3,70)),1.5,.6);put(groan(.9,88),1.58,.3)
talk(3.1,3.55,210);put(pop(600),3.45,.25);put(whoosh(),4.4,.35)
def past(t0,hit,n,g):
    put(click(),hit-.06,.5);put(boom(n),hit,g);put(norm(thud(.8,44)),hit,.75);put(fall(.6)[::-1],hit+.13,.2)
for q in np.arange(4.5,7.4,.375):put(norm(thud(.16,95)),q,.26)
put(norm(bank['["siren",[true]]']),4.6,.24);put(norm(bank['["siren",[false]]']),6.05,.2);put(groan(.5,130),5.3,.16);put(groan(.5,120),6.4,.18)
t=T(1.5);put(lp(N(1.5),1400)*(t/1.5)**3,6,.45);past(4.5,7.5,20,1)
talk(9.1,9.7,210)
for a in(10.5,12,13.5):put(whoosh(),a-.1,.35);past(a,a+.375,14,.85)
put(whoosh(),14.9,.3);put(groan(.45,100),15.15,.28);put(norm(thud(.3,80)),15.2,.5);put(groan(.7,112),15.5,.3)
talk(16.55,16.85,210);put(chord([523,659,784,1046],1),16.92,.35);talk(16.95,17.3,240)
for i in range(7):put(hp(N(.06),1200)*np.exp(-T(.06)/.012),17.0+i*.13,.16)
put(groan(.5,150),17.1,.2)
put(wail(3),18,.15);put(wail(3)*np.exp(-T(3)/3),21,.12)
for i in range(11):put(click(),18.45+i*.09,.16)
for q in(19.55,19.82,20.05):put(norm(thud(.35,64)),q,.75);put(groan(.3,84),q,.3)
put(groan(.7,76),20.4,.3)
for i in range(19):put(norm(thud(.14,70+8*(i%3))),20.95+i*.08,.3)
put(groan(.6,130),21.2,.22);put(groan(.6,118),22.55,.2);put(pop(300),23.25,.6);put(squeak(.3),23.3,.25);put(click(),23.9,.8)
put(boom(28),24,1.5);put(norm(thud(1.3,36)),24,1.2);t=T(1.4);put(lp(N(1.4),700)*np.exp(-t/.45),24,.8);put(boom(18),24.16,.7)
put(norm(thud(.3,95)),24.84,.9);put(hp(N(.15),900)*np.exp(-T(.15)/.03),24.84,.4)
talk(25.6,26.05,190);put(groan(.6,80),26.35,.35);put(norm(thud(.25,80)),26.35,.35)
put(whoosh(.5),26.85,.6);put(boom(6),27,.5);put(norm(thud(.5,62)),27.12,.7);put(whoosh(.3),27.47,.5);put(norm(thud(.7,50)),27.75,1);put(boom(6),27.75,.45)
for q,g in((28.5,.7),(28.875,.4),(29.25,.4)):put(norm(thud(.3,75)),q,g)
put(chord([523,659,784,1046,1568],1.4),28.5,.3)
bgm=np.zeros(L);B=np.frombuffer(open('bgm.raw','rb').read(),np.int16)/32767.;B=B[:min(len(B),int(SR*(P['last']+.25)))];bgm[:len(B)]=B;bgm*=.11/(np.sqrt(np.mean(bgm**2))+1e-9)
t=np.arange(L)/SR;env=np.interp(t,[P['last'],P['last']+.12],[1,0]) # 曲の速さと大きさは最初から最後まで同じ。効果音で下げない
end=np.zeros(L);q=T(END-P['last']);i0=int(P['last']*SR);sq=lambda f:sum(np.sin(2*np.pi*f*k*q)/k for k in(1,3,5,7))
ch=sum(v*sum(sq(f*x) for x in(.998,1.003)) for f,v in((65.41,.9),(130.81,.8),(261.63,.4),(311.13,.32),(392,.32),(523.25,.3),(1046.5,.16)))
ch=norm(ch*np.exp(-q/1.0)*np.clip(q/.004,0,1)*np.clip((q[-1]-q)/.5,0,1))*.55;n=min(len(ch),L-i0);end[i0:i0+n]=ch[:n]
put(norm(thud(.5)),P['last'],.7)
music=np.tanh((bgm*env+end)*2.1)*.6;e=np.tanh(fx*1.25)*.46;m=music*.9+e;m*=.9/np.abs(m).max();bar=int(SR*1.5)
print('曲だけの1小節ごとの大きさ',[round(float(np.sqrt(np.mean(music[a*bar:(a+1)*bar]**2))),3) for a in range(20)]);print('効果音',[round(float(np.sqrt(np.mean(e[a*bar:(a+1)*bar]**2))),3) for a in range(20)])
o=wave.open('mix.wav','wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*32767).astype(np.int16).tobytes());o.close()
