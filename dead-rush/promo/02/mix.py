import json,numpy as np,subprocess,wave
SR=44100;P=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./plan")))']));END=P['END'];L=int(SR*END);rng=np.random.default_rng(3)
bank={k:np.array(v,float) for k,v in json.load(open('bank.json')).items()};sfx=np.zeros(L);hit=np.zeros(L)
G={'boom':2.6,'siren':5,'shot':2.2,'rush':1.4,'bell':3,'train':4,'gas':1.6,'fan':1.1,'hurt':5,'put':3,'level':0,'snap':1.5}
def put(b,s,t,g):
    i=int(t*SR);n=min(len(s),L-i)
    if i>=0 and n>0:b[i:i+n]+=s[:n]*g
W=P['warp']
def vt(c,x):
    if not c.get('warp'):return c['t0']+x-c['at']
    w=W[c['src']];return float(np.interp(x,[q[1] for q in w],[q[0] for q in w])) if w[0][1]<=x<=w[-1][1] else -1
def ev(c):
    last={}
    for e,n,a in json.load(open(f"f/{c['src']}/m.json"))['ev']:
        t=vt(c,e)
        if not(c['t0']-.001<=t<c['t1']) or t-last.get(n,-9)<{'siren':.2,'train':.09,'shot':.05,'boom':.04,'bell':.1}.get(n,.1):continue
        last[n]=t;put(sfx,bank[json.dumps([n,a],separators=(',',':'))],t,G.get(n,1.5)*(.45 if c['src']=='hook' and n=='shot' else 1))
for c in P['cuts'][:-1]:ev(c)
T=lambda d:np.arange(int(SR*d))/SR
def taiko(v=1):t=T(.45);return v*(np.sin(2*np.pi*np.cumsum(58*(1+1.6*np.exp(-t*30)))/SR)*np.exp(-t/.12)+rng.standard_normal(len(t))*np.exp(-t/.012)*.25)
def whoosh():
    t=T(.22);n=rng.standard_normal(len(t));n=np.diff(n,prepend=0);return n*np.sin(np.pi*t/.22)**2*.22
def tap():t=T(.09);return (np.sin(2*np.pi*1300*t)+np.sin(2*np.pi*2600*t)*.4)*np.exp(-t/.018)*.6
for x in P['text']:put(hit,taiko(),max(0,x[0]),.42 if x[3]>=7 else .26)
for c in P['cuts'][1:]:put(hit,whoosh(),max(0,c['t0']-.12),1)
for t in P['taps']:put(hit,tap(),t,.6)
put(hit,taiko(),P['logo'],.8)
bgm=np.zeros(L);B=np.frombuffer(open('bgm.raw','rb').read(),np.int16)/32767.;B=B[:min(len(B),int(SR*(P['last']+.25)))];bgm[:len(B)]=B;bgm=bgm/ (np.sqrt(np.mean(bgm**2))+1e-9)*.11
t=np.arange(L)/SR;env=np.ones(L);gate=lambda a,b,lv:np.where((t>=a)&(t<b),lv,1.)
env*=gate(4.66,4.875,0)*np.interp(t,[19.05,19.2,20.95,21.0],[1,.14,.14,1])*np.interp(t,[P['last'],P['last']+.12],[1,.0])
# 導火線のチリチリ。最後に近づくほど大きく
z=rng.standard_normal(L);z=np.diff(z,prepend=0)*(rng.random(L)<.02);hit+=np.where(t<P['logo'],z*(.03+.05*(t/P['logo'])**3),0)
put(sfx,bank['["boom",[4]]'],P['logo'],3)
# しめ：最後の小節で太鼓が細かくなり、次の頭でラの和音をのばして終わる
end=np.zeros(L)
for i,b in enumerate([0,.75,1.5,2,2.5,3,3.25,3.5,3.75]):put(hit,taiko(),P['last']-1.5+b*.375,.12+.025*i)
q=T(END-P['last']);sq=lambda f:sum(np.sin(2*np.pi*f*k*q)/k for k in(1,3,5,7))
ch=sum(v*sum(sq(f*x) for x in(.998,1.003)) for f,v in((55,.9),(110,.8),(220,.4),(261.63,.32),(329.63,.32),(440,.3),(880,.16)))
ch*=np.exp(-q/1.15)*np.clip(q/.004,0,1)*np.clip((q[-1]-q)/.5,0,1);put(end,ch/np.abs(ch).max(),P['last'],.55)
cy=rng.standard_normal(len(q));cy=np.diff(cy,prepend=0)*np.exp(-q/.45)*np.clip((q[-1]-q)/.5,0,1);put(end,cy,P['last'],.05);put(hit,taiko(),P['last'],.8)
e=np.abs(sfx);w=int(SR*.05);e=np.convolve(e,np.ones(w)/w,'same');duck=1/(1+4*e)
m=np.tanh((bgm*env*duck+sfx*.75+hit+end)*1.1);print('sfx',np.abs(sfx).max().round(2),'mix rms',np.sqrt(np.mean(m**2)).round(3))
for a in range(0,24,3):print(a,*(round(float(np.sqrt(np.mean(x[a*SR:(a+3)*SR]**2))),3) for x in(bgm*env*duck,sfx*.75,hit)))
o=wave.open('mix.wav','wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*.95*32767).astype(np.int16).tobytes());o.close()
