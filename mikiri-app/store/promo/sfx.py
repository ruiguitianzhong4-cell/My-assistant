import json, numpy as np, wave, bisect
SR=44100; FPS=30
m=json.load(open('meta.json')); fr=m['frames']; N=len(fr); dur=N/FPS
out=np.zeros(int(SR*(dur+0.5)))
rng=np.random.default_rng(1)
def add(sig, t, g=1.0):
    i=int(t*SR); j=min(len(out), i+len(sig)); out[i:j]+=sig[:j-i]*g
def env(n, a, d):
    t=np.arange(n)/SR; return np.minimum(1, t/a)*np.exp(-t/d)
def clang(bright):
    n=int(SR*1.2); t=np.arange(n)/SR; s=np.zeros(n)
    for f,a,d in [(1180,1,.35),(1730,.7,.25),(2610,.5,.18),(3920,.35,.12),(5300,.25*bright,.08)]:
        s+=a*np.sin(2*np.pi*f*bright*t)*np.exp(-t/d)
    s+=rng.standard_normal(n)*np.exp(-t/.02)*.6
    return s/3
def swish():
    n=int(SR*.35); t=np.arange(n)/SR; x=rng.standard_normal(n)
    x=np.convolve(x, np.ones(6)/6, 'same'); return x*np.sin(np.pi*t/.35)**2*.5
def thud():
    n=int(SR*.6); t=np.arange(n)/SR; f=110*np.exp(-t*6)+45
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.15)*1.2 + rng.standard_normal(n)*np.exp(-t/.03)*.4
def taiko(g=1):
    n=int(SR*.8); t=np.arange(n)/SR; f=95*np.exp(-t*9)+52
    return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.22) + rng.standard_normal(n)*np.exp(-t/.012)*.25)*g
def gong():
    n=int(SR*3.5); t=np.arange(n)/SR; s=np.zeros(n)
    for f,a in [(110,1),(167,.6),(233,.5),(311,.35),(440,.2)]: s+=a*np.sin(2*np.pi*f*t+np.sin(2*np.pi*3*t)*.3)
    return s*env(n,.01,1.4)*.35
def vt(ms):  # 実時間→動画の時刻
    i=bisect.bisect_left(fr, ms); return min(i, N-1)/FPS
segs=dict((a,b) for a,b in m['segs'])
end_t=segs['end']/FPS
# BGM：太鼓のパターン（96BPM）＋低い持続音
beat=60/96; pat=[1,0,0,.5,1,0,.6,0]
t=0; k=0
while t < end_t-0.05:
    if pat[k%8]: add(taiko(pat[k%8]), t, .55)
    t+=beat/2; k+=1
n=int(SR*end_t); tt=np.arange(n)/SR
pad=(np.sin(2*np.pi*55*tt)+.6*np.sin(2*np.pi*82.6*tt)+.3*np.sin(2*np.pi*110.3*tt))*.06*np.minimum(1,tt/1.5)*np.minimum(1,(end_t-tt)/.4)
out[:n]+=pad
add(taiko(1.4),0,.9); add(swish(),0.05,1)
for e in m['ev']:
    tv=vt(e[1])
    if tv>=end_t: continue
    if e[0]=='hit': add(clang(1.15 if e[2] else 1.0), tv, .55 if e[2] else .4)
    elif e[0]=='miss': add(swish(), tv, .9)
    elif e[0]=='hurt': add(thud(), tv, .9)
add(gong(), end_t, 1); add(taiko(1.3), end_t, .8)
out/=max(1e-9,np.abs(out).max())/0.89
w=wave.open('sfx.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
print('dur',dur,'events',len(m['ev']))
