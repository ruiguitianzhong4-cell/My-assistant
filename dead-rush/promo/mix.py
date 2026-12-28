import json,numpy as np,subprocess,wave
SR=44100;P=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./plan")))']));END=P['END'];L=int(SR*END);rng=np.random.default_rng(3)
bank={k:np.array(v,float) for k,v in json.load(open('bank.json')).items()};sfx=np.zeros(L);hit=np.zeros(L)
G={'boom':2.6,'siren':5,'shot':2.2,'rush':1.4,'bell':3,'train':4,'gas':1.6,'fan':1.1,'hurt':5,'put':3,'level':0,'snap':1.5}
def put(b,s,t,g):
    i=int(t*SR);n=min(len(s),L-i)
    if i>=0 and n>0:b[i:i+n]+=s[:n]*g
def ev(src,t0,t1,at):
    last={}
    for e,n,a in json.load(open(f'f/{src}/m.json'))['ev']:
        t=t0+e-at
        if not(t0-.001<=t<t1) or t-last.get(n,-9)<{'siren':.2,'train':.09,'shot':.05,'boom':.04,'bell':.1}.get(n,.1):continue
        last[n]=t;k=json.dumps([n,a],separators=(',',':'));put(sfx,bank[k],t,G.get(n,1.5)*(.45 if src=='hook' and n=='shot' else 1))
for c in P['cuts']:
    if c.get('src'):ev(c['src'],c['t0'],c['t1'],c['at'])
ev('phone',4.5,9,0)
T=lambda d:np.arange(int(SR*d))/SR
def taiko(v=1):t=T(.45);return v*(np.sin(2*np.pi*np.cumsum(58*(1+1.6*np.exp(-t*30)))/SR)*np.exp(-t/.12)+rng.standard_normal(len(t))*np.exp(-t/.012)*.25)
def whoosh():
    t=T(.22);n=rng.standard_normal(len(t));n=np.diff(n,prepend=0);return n*np.sin(np.pi*t/.22)**2*.22
def tap():t=T(.09);return (np.sin(2*np.pi*1300*t)+np.sin(2*np.pi*2600*t)*.4)*np.exp(-t/.018)*.6
for x in P['text']:put(hit,taiko(),x[0],.42 if x[3]>=160 else .26)
for c in P['cuts'][1:]:put(hit,whoosh(),max(0,c['t0']-.12),1)
for t in P['taps']:put(hit,tap(),t,.6)
put(hit,taiko(),P['logo'],.8)
bgm=np.frombuffer(open('bgm.raw','rb').read(),np.int16)[:L]/32767.;bgm=bgm/ (np.sqrt(np.mean(bgm**2))+1e-9)*.11
t=np.arange(L)/SR;env=np.ones(L);env[t<2.25]=.75;env*=1-np.clip((t-8.8)/.05,0,1)*(1-np.clip((t-9.2)/.05,0,1));env*=np.where((t>23.1)&(t<23.9),.35,1)*np.clip((END-t)/.4,0,1)
e=np.abs(sfx);w=int(SR*.05);e=np.convolve(e,np.ones(w)/w,'same');duck=1/(1+4*e)
m=np.tanh((bgm*env*duck+sfx*.75+hit)*1.1);print('sfx',np.abs(sfx).max().round(2),'mix rms',np.sqrt(np.mean(m**2)).round(3))
for a in range(0,24,3):print(a,*(round(float(np.sqrt(np.mean(x[a*SR:(a+3)*SR]**2))),3) for x in(bgm*env*duck,sfx*.75,hit)))
o=wave.open('mix.wav','wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*.95*32767).astype(np.int16).tobytes());o.close()
