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
# 会社
put(fall(.66),.06,.28);put(norm(thud(.7)),.72,.95);put(boom(3),.72,.3);put(flap(),.78,.8);put(pop(500),1.05,.35)
for i,t in enumerate(np.arange(1.2,1.95,.11)):put(pop(210+40*(i%3)),t,.28) # 上司のもごもご
# 電車
t=T(1.5);put(lp(N(1.5),240)*1.6*np.clip(t/.1,0,1)*np.clip((1.5-t)/.1,0,1),3,.55)
for q in(3.15,3.3,3.9,4.05):put(norm(thud(.2,85)),q,.3)
put(squeak(),3.35,.35);put(squeak(.4),4.0,.3)
# 小指
for q in(4.56,4.74,4.92):put(norm(thud(.14,110)),q,.22)
put(norm(thud(.35,120)),5.02,.9);put(hp(N(.12),900)*np.exp(-T(.12)/.02),5.02,.35);put(sweep(500,1900,.35,-1)*np.exp(-T(.35)/.16),5.06,.18)
for i in range(3):put(pop(900),5.3+i*.17,.2)
# ベッド・スマホ
put(sweep(420,160,.9,2.5)*np.sin(np.pi*T(.9)/.9),6.1,.16) # ため息
put(chord([1318,1760],.6),6.78,.22);put(whoosh(),7.4,.3);put(click(),8.22,.7);put(chord([523,659,784,1046],.9),8.28,.28);put(whoosh(.4),8.3,.4)
# ゲーム
put(norm(bank['["siren",[true]]']),8.75,.22);put(norm(bank['["siren",[false]]']),10.13,.18)
r=sweep(90,700,1.6,-.0);t=T(1.7);put(lp(N(1.7),1400)*(t/1.7)**3,10.25,.5) # ため
put(click(),11.9,.6);put(boom(20),12,1);put(norm(thud(.9,42)),12,.8);put(chord([523,659,784,1046,1318],1.2),13.5,.28)
for a in(15,16.5,18):put(whoosh(),a-.1,.35);put(click(),a+.3,.5);put(boom(14),a+.375,.85);put(norm(thud(.6,46)),a+.375,.6)
# 会社2
put(whoosh(),19.4,.3);put(fall(.4),19.54,.24);put(norm(thud(.6)),19.95,.8);put(flap(.6),20,.6)
for i,t in enumerate(np.arange(20.15,20.6,.11)):put(pop(210+40*(i%3)),t,.28)
put(norm(thud(.25,90)),20.78,.5);put(pop(900),20.8,.3);put(whoosh(.4),21.5,.5)
# 大群
t=T(2.2);gr=np.sign(np.sin(2*np.pi*np.cumsum(62+9*np.sin(2*np.pi*2.3*t)+5*np.sin(2*np.pi*7*t))/SR))+np.sign(np.sin(2*np.pi*np.cumsum(81+12*np.sin(2*np.pi*1.7*t+1))/SR));put(lp(gr,520)*np.sin(np.pi*t/2.2)**.5,21.8,.14)
for q in(22.875,23.25,23.625):put(norm(thud(.3,60)),q,.45)
t=T(1.1);put(lp(N(1.1),2200)*(t/1.1)**3,22.85,.55);put(click(),23.93,.8)
put(boom(28),24,1.5);put(norm(thud(1.3,36)),24,1.2);t=T(1.4);put(lp(N(1.4),700)*np.exp(-t/.45),24,.8);put(boom(18),24.16,.7)
put(norm(thud(.3,95)),24.84,.9);put(hp(N(.15),900)*np.exp(-T(.15)/.03),24.84,.4);put(squeak(.55),24.95,.35)
# ロゴが組み上がる
put(whoosh(.5),25.35,.6)
for i in range(34):put(click(),25.72+i*.019,.13+.005*i)
put(norm(thud(.6,55)),26.25,.9);put(boom(6),26.25,.45);put(norm(thud(.4,70)),26.5,.6)
for q,g in((27,.7),(27.375,.4),(27.75,.4)):put(norm(thud(.3,75)),q,g)
put(chord([523,659,784,1046,1568],1.4),27,.3)
bgm=np.zeros(L);B=np.frombuffer(open('bgm.raw','rb').read(),np.int16)/32767.;B=B[:min(len(B),int(SR*(P['last']+.25)))];bgm[:len(B)]=B;bgm*=.11/(np.sqrt(np.mean(bgm**2))+1e-9)
t=np.arange(L)/SR;env=np.interp(t,[P['last'],P['last']+.12],[1,0]) # 曲の速さと大きさは最初から最後まで同じ。効果音で下げない
end=np.zeros(L);q=T(END-P['last']);i0=int(P['last']*SR);sq=lambda f:sum(np.sin(2*np.pi*f*k*q)/k for k in(1,3,5,7))
ch=sum(v*sum(sq(f*x) for x in(.998,1.003)) for f,v in((65.41,.9),(130.81,.8),(261.63,.4),(311.13,.32),(392,.32),(523.25,.3),(1046.5,.16)))
ch=norm(ch*np.exp(-q/1.0)*np.clip(q/.004,0,1)*np.clip((q[-1]-q)/.5,0,1))*.55;n=min(len(ch),L-i0);end[i0:i0+n]=ch[:n]
put(norm(thud(.5)),P['last'],.7)
music=np.tanh((bgm*env+end)*2.1)*.6;e=np.tanh(fx*1.25)*.46;m=music*.9+e;m*=.9/np.abs(m).max();bar=int(SR*1.5)
print('曲だけの1小節ごとの大きさ',[round(float(np.sqrt(np.mean(music[a*bar:(a+1)*bar]**2))),3) for a in range(20)]);print('効果音',[round(float(np.sqrt(np.mean(e[a*bar:(a+1)*bar]**2))),3) for a in range(20)])
o=wave.open('mix.wav','wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*32767).astype(np.int16).tobytes());o.close()
