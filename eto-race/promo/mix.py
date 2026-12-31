# 音。ゲームが鳴らした効果音を記録(events.json)どおりに作り直し、曲（天国と地獄・著作権切れ）は場面が切れても止まらないように敷く
# 使い方: python3 mix.py 出力フォルダ 完成.mp4 [voice]
import json,sys,subprocess,numpy as np
D,out=sys.argv[1:3];VOICE=len(sys.argv)>3;BGM=.4 if VOICE else 1;SR=48000   # 3つ目に voice と書くと、声を重ねる用の小さい音
J=json.load(open(D+'/events.json'));END=J['end'];cuts=J['cuts'];N=int(END*SR);sfx=np.zeros(N+SR*4);mus=np.zeros(N+SR*4)
def tone(b,t0,f0,d,typ='triangle',v=.3,f1=None,g=1):
    f1=f1 or f0;n=int(d*SR);t=np.arange(n)/SR;f=f0*(max(20,f1)/f0)**(t/d);ph=2*np.pi*np.cumsum(f)/SR;w=np.zeros(n)
    if typ=='sine':w=np.sin(ph)
    else:   # 倍音を足して作る（高すぎる音の濁りを防ぐ）
        for k in range(1,24):
            if typ!='sawtooth' and k%2==0:continue
            a={'square':4/np.pi/k,'sawtooth':(2/np.pi/k)*(-1)**(k+1),'triangle':8/np.pi**2/k**2*(-1)**((k-1)//2)}[typ]
            w+=a*np.sin(k*ph)*(f*k<16000)
    e=v*(.001/v)**(t/d);e[:48]*=np.linspace(0,1,48);i=int(t0*SR)
    if 0<=i<len(b)-n:b[i:i+n]+=w*e*g
near=lambda a,b:abs(a-b)<.002
music=lambda e:(near(e['d'],.16) and near(e['v'],.09)) or (near(e['d'],.13) and near(e['v'],.32)) or (near(e['d'],.07) and near(e['v'],.12))
for c in cuts:
    if 'src' not in c:continue
    for e in J['ev']:
        if not music(e) and c['src']-.12<=e['t']<c['src']+c['d']:tone(sfx,max(c['t'],c['t']+e['t']-c['src']),e['f0'],e['d'],e['type'],e['v'],e['f1'],.2 if e['d']>2 else .45)
TUNE=[0,None,None,None,2,5,4,2,7,None,7,None,7,9,4,5,2,None,2,None,2,5,4,2,0,12,11,9,7,5,4,2]
def play(t,end,b,fast=None,g=1):
    s=0
    while t<end:
        n=TUNE[s%32]
        if n is not None:tone(mus,t,523*2**(n/12),.16,'square',.09,None,.62*g)
        bar=(s>>2)%8;rt=[0,7,0,7,7,7,0,7][bar]
        if s%4==0:tone(mus,t,131*2**(rt/12),.13,'triangle',.32,None,.62*g)
        if s%2:tone(mus,t,262*2**((rt+4)/12),.07,'triangle',.12,None,.62*g)
        s+=1;t+=b if not fast or t<fast else .105
goal=cuts[7]['t']+3.25;card=cuts[8]['t']
play(.02,goal,.125,cuts[6]['t'])
for i,f in enumerate([523,659,784,1047]):tone(sfx,card+.3+i*.09,f,.9 if i==3 else .16,'square',.2,None,.45)   # 年賀状：ジャジャーン
tone(sfx,card+.57,131,.9,'triangle',.5,None,.45)
play(card+1.5,END-.75,.125,None,.8)
for f in(262,330,392,523):tone(mus,END-.72,f,.7,'square',.12,None,.45)
mix=(sfx+mus*BGM)[:N];mix[-2400:]*=np.linspace(1,0,2400);mix*=.9/np.abs(mix).max()
a=np.stack([mix,mix],1).astype(np.float32);a.tofile(D+'/mix.f32')
raw=['-f','f32le','-ar',str(SR),'-ac','2','-i',D+'/mix.f32']
m=subprocess.run(['ffmpeg','-hide_banner',*raw,'-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True).stderr
I=float(json.loads(m[m.rindex('{'):])['input_i']);g=(-24 if VOICE else -15)-I
subprocess.run(['ffmpeg','-v','error','-y','-i',D+'/video.mp4',*raw,'-af',f'volume={g}dB,alimiter=limit=.84:level=0,aresample={SR}','-c:v','copy','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',out],check=True)
