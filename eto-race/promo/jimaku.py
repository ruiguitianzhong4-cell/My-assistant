# 本人の実況動画に、字幕・効果音を付け、録音の「ピコーン」を消す
# 使い方: KIRE=kire_sfx.pyの場所 NENGA=部長年の年賀状.png python3 jimaku.py 元.mp4 フォントのフォルダ 紹介カード.mp4 完成.mp4 [1min|ippon|ato]
import sys,tempfile,subprocess,re,os,numpy as np
src,fonts,card,out=sys.argv[1:5];SHORT=len(sys.argv)>5;SR=48000;TMP=tempfile.mkdtemp()
# (出る秒, 消える秒, 文字, 種類) 種類: n=ふつう y=強調 r=痛い b=大きく
S=[(.65,3.15,'未、未定。遊んでいきましょう','n'),(4.35,5.05,'起きろ！','y'),(5.12,6.3,'起きろ！！','b'),
(9.1,9.95,'飛んで','n'),(10.1,10.95,'回って','n'),(11.15,11.8,'弾いて','n'),(11.82,12.7,'馬つぶして','n'),
(13.1,14.95,'ガンギマリロボットが来て','y'),(14.98,15.85,'弾いて','n'),(15.95,16.7,'よけて','n'),(17.0,17.95,'龍つぶして','n'),(18.05,18.95,'走って','n'),(19.15,20.1,'つぶして','n'),
(20.25,20.85,'モアイ','n'),(20.88,22.4,'おい、どこから来てんねん','y'),(22.9,25.0,'モアイがドッスンや','n'),(25.4,27.3,'おおお、お前ずる！','y'),
(27.8,28.6,'走って','n'),(28.65,29.0,'飛んで','n'),(29.02,29.5,'痛い！','r'),(29.55,33.0,'あー！いてっ！いてっ！いてっ！','r'),
(33.95,35.65,'カメ、遅いやろ','n'),(35.7,37.5,'みんなガンギマリすぎ','y'),
(38.4,39.35,'はい、飛んで','n'),(39.4,40.0,'はい、飛んで','n'),(40.05,40.4,'いいよ','n'),(40.45,40.95,'飛んで','n'),(41.0,41.4,'飛んで','n'),(41.42,42.6,'痛い！痛い！','r'),
(42.9,43.8,'走って','n'),(43.85,44.55,'よけて','n'),(44.6,45.45,'痛い！痛い！','r'),(45.5,46.5,'長いな','n'),(46.7,48.1,'炎、長いな','y'),(48.35,50.0,'お、怪物きたで','n'),
(50.6,51.5,'弾いて','n'),(51.6,52.6,'はい、飛んで','n'),(53.3,54.0,'カメ、カメ','n'),(54.02,54.95,'カメ早い','n'),(55.0,55.85,'カメ早い、カメ早い！','y'),(55.9,57.4,'カメが早いのはおかしい','b'),
(57.9,59.05,'はい、はい、はい','n'),(59.08,59.5,'飛んで','n'),(59.52,59.98,'逃げて','n'),(60.0,60.6,'痛い！','r'),(60.65,61.7,'飛んでないし','n'),
(61.85,63.5,'部長、おい！','b'),(63.75,64.6,'部長が…','n'),(64.65,66.55,'来年「部長」はヤバいやろ','y'),(66.65,68.0,'えっと、部長で…','n'),(68.05,69.0,'はい、部長をつぶして','n'),(69.05,70.7,'俺が部長や','b'),
(71.75,72.75,'はい、逃げて','n'),(72.78,73.3,'はい','n'),(73.35,73.9,'あー！','r'),(73.92,75.45,'ネズミ！ネズミ！ネズミ！','r'),(75.48,76.15,'はい、弾いて','n'),(76.18,76.6,'よし','n'),(76.65,78.7,'はい、ネズミは猫に食われてください','y'),
(78.9,79.65,'いやいや','n'),(79.68,80.15,'あとちょっと','n'),(80.18,81.6,'いけるいけるいける！','b'),(82.98,84.6,'え？','y'),
(85.65,86.45,'来年は','n'),(86.48,88.5,'イノシシ年です','b'),(89.12,89.6,'ちゃん','b'),(89.6,91.2,'ちゃんちゃん！','b')]
# 使う区間（元の動画の秒）。最後に紹介カードをつなぐ
# 切るほど曲と背景が飛んで不自然になるので、短い版は切らない(ippon)か、1か所だけ「〜15秒後〜」をはさむ(ato)
MODE=sys.argv[5] if SHORT else 'all'
SEG={'1min':[(33.72,91.0)],'all':[(0,91.3)],'ippon':[(53.14,91.0)],'ato':[(33.72,37.48),(53.14,91.0)]}[MODE];GAP=1.0 if MODE=='ato' else 0
SEG=[(round(a*30)/30,round(b*30)/30) for a,b in SEG];CARD=3.8 if MODE=='1min' else 4.2 if SHORT else 5;OFF=[];END=0
for a,b in SEG:OFF.append(END);END+=b-a+(GAP if (a,b)!=SEG[-1] else 0)
def where(t):   # 元の秒 → 完成の秒（使わない所なら None）
    return next((o+t-a for (a,b),o in zip(SEG,OFF) if a<=t<b),None)
ts=lambda t:f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
C={'n':('&HFFFFFF&',100),'y':('&H3CD2FF&',104),'r':('&H7A7AFF&',108),'b':('&H3CD2FF&',124)}
ev=''
for a,b,s,k in [(max(a,p)-p+o,min(b,q)-p+o,s,k) for a,b,s,k in S for (p,q),o in zip(SEG,OFF) if min(b,q)-max(a,p)>.12]:
    c,z=C[k];yell=k!='n'
    if yell and s[-1]!='！' and s!='ちゃんちゃん' and not s.endswith('？'):s+='！！'
    w=sum(.62 if ch in '！、…「」。？' else 1 for ch in s);z=int(min(z*1.08,910/w));o=max(9,z//9)
    pop=int(min(150 if yell else 120,104000/(z*w+40)))
    shake=''.join(f"\\t({110+n*45},{155+n*45},\\frz{(-1)**n*(2.6 if k in 'rb' else 1.6)*(1-n/8):.1f})" for n in range(8)) if yell else ''
    for lay,col,bd in((0,'&HFFFFFF&',o+7),(1,'&H080D1A&',o)):
        ev+=f"Dialogue: {lay},{ts(a)},{ts(b)},T,,0,0,0,,{{\\an5\\pos(540,1500)\\fs{int(z*1.448)}\\1c{c}\\3c{col}\\bord{bd}\\fscx{pop}\\fscy{pop}\\t(0,100,\\fscx100\\fscy100){shake}}}{s}\n"
if MODE=='1min':   # 最初の3秒、プレイ画面に重ねるゲームの紹介
    for y,z,c,t in((975,64,'&HFFFFFF&','2027年の干支を'),(1088,80,'&H3CD2FF&','レースで決めるゲーム')):ev+=f"Dialogue: 1,{ts(0)},{ts(2.9)},D,,0,0,0,,{{\\an5\\pos(540,{y})\\fs{int(z*1.448)}\\1c{c}\\bord13}}{t}\n"
if GAP:
    q=OFF[1]-GAP;ev+=f"Dialogue: 1,{ts(q)},{ts(OFF[1])},D,,0,0,0,,{{\\an5\\pos(540,900)\\fs190\\bord0\\fscx125\\fscy125\\t(0,110,\\fscx100\\fscy100)}}〜15秒後〜\n"
open(TMP+'/j.ass','w').write(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: D,Dela Gothic One,120,&HFFFFFF,&HFFFFFF,&H080D1A,&H080D1A,0,0,0,0,100,100,0,0,3,14,0,5,0,0,0,1
Style: T,Dela Gothic One,120,&HFFFFFF,&HFFFFFF,&H080D1A,&H080D1A,0,0,0,0,100,100,0,0,1,10,0,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
{ev}""")
# ---- 音 ----
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
v=np.frombuffer(raw,np.float32).reshape(-1,2).copy()
# ピコーン（3.56〜3.86秒・声もゲームの音も鳴っていない）を、直前の無音の部屋の音で置きかえる
a,b=int(3.545*SR),int(3.862*SR);p=v[int(3.36*SR):int(3.53*SR)];n=b-a;fill=np.concatenate([p,p[::-1],p])[:n];f=240;r=np.linspace(0,1,f)[:,None]
old=v[a:b].copy();new=fill.copy();new[:f]=old[:f]*(1-r)+fill[:f]*r;new[-f:]=fill[-f:]*(1-r)+old[-f:]*r;v[a:b]=new
# 声を張った音に：しゃべっている間だけ、高い成分を足し、音量をそろえて歪ませ、短い響きを付ける（ゲームの音も一緒に混ざっているので、やりすぎない）
def shout(x):
    n=len(x);f=np.fft.rfftfreq(n,1/SR);X=np.fft.rfft(x)
    X*=(f**2/(f**2+140**2))*10**((-3*np.exp(-(np.log2(np.maximum(f,1)/220))**2/.5)+8*np.exp(-(np.log2(np.maximum(f,1)/2600))**2/1.1)+3*np.exp(-(np.log2(np.maximum(f,1)/1100))**2/.8))/20)
    X*=1/(1+(f/9500)**6);y=np.fft.irfft(X,n)
    h=int(.02*SR);e=np.sqrt(np.convolve(y**2,np.ones(h)/h,'same'))+1e-4;gain=np.minimum((.16/e)**.6,3.2)*np.clip((e-.006)/.02,.25,1);gain=np.convolve(gain,np.ones(h)/h,'same')
    y=np.tanh(y*gain*3.2)/1.9
    r=np.random.default_rng(3);L=int(.28*SR);t=np.arange(L)/SR;ir=r.standard_normal(L)*np.exp(-t/.06);ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum());ir[int(.09*SR)]+=.35
    m=1<<int(np.ceil(np.log2(n+L)));w=np.fft.irfft(np.fft.rfft(y,m)*np.fft.rfft(ir,m),m)[:n]
    return y+.2*w
mono=v[:,0].astype(float);loud=shout(mono);env=np.zeros(len(v))
for a,b,_,k in S:
    i,j=int((a-.06)*SR),int(min(b,a+6)*SR);env[i:j]=np.maximum(env[i:j],.72 if k=='n' else 1)
h=int(.05*SR);env=np.convolve(env,np.ones(h)/h,'same');v=((mono*(1-env)+loud*env)[:,None]*np.ones((1,2))).astype(np.float32)
print('張った所の大きさ',round(float(20*np.log10(np.sqrt((v[env>.9]**2).mean())/np.sqrt((mono[env>.9]**2).mean()))),1),'dB')
# 効果音は「見切り」の動画で自作したもの（kire_sfx.py）から借りる
K=open(os.environ['KIRE']).read();head=K[:K.index('# 効果音：')].replace('src, card, out = sys.argv[1:4]; END = 3.2','')
g={'__file__':os.environ['KIRE']};exec(compile(head,'k','exec'),g)
def chan(last):   # 「ちゃん」の声の頭に合わせる：三味線の和音（弦をはじく音）＋拍子木＋太鼓
    r=np.random.default_rng(5);d=1.3 if last else .42;y=np.zeros(int(SR*d)+SR//10)
    for k,f in enumerate((294,440,587)):
        N=int(SR/f);b=r.uniform(-1,1,N);o=np.zeros(int(SR*d)//N*N)
        for i in range(len(o)//N):o[i*N:(i+1)*N]=b;b=.992*(.62*b+.38*np.roll(b,1))
        j=int(SR*.007*k);y[j:j+len(o)]+=o
    y/=np.abs(y).max();q=g['ki']();y[:len(q)]+=q*.55;q=g['don'](.16)[:len(y)];y[:len(q)]+=q*(.7 if last else .45);y[-2400:]*=np.linspace(1,0,2400);return y/np.abs(y).max()
E=[(.05,g['dodon'](),.30),(5.62,g['kira'](),.16),(27.15,g['hate'](),.20),(37.15,g['rin'](),.22),(46.12,g['moku'](),.30),(48.05,g['moku'](),.30),(57.35,g['don'](.3),.40),(62.85,g['gaan'](),.26),(64.62,g['don'](.3),.5),(70.3,g['dodon'](),.42),(78.6,g['rin'](),.22),(83.75,g['gaan'](),.26),(88.1,g['dodon'](),.42),(89.14,chan(0),.42),(89.61,chan(1),.55)]
parts=[]
for p,q in SEG:
    x=v[int(p*SR):int(p*SR)+round((q-p)*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f)[:,None];x[-f:]*=np.linspace(1,0,f)[:,None];parts.append(x)
    if GAP and (p,q)!=SEG[-1]:parts.append(np.zeros((int(GAP*SR),2),np.float32))
v=np.concatenate(parts+[np.zeros((int(CARD*SR),2),np.float32)])
def put(t,s,q):i=int(t*SR);m=min(len(s),len(v)-i);v[i:i+m]+=(s[:m]*q)[:,None]
for t,s,q in E:
    # 短い版で、区間の終わりぎわの音は次の場面の頭に少しこぼれてよい
    w=where(t)
    if w is not None:put(w,s,q)
if GAP:put(OFF[1]-GAP+.05,g['moku'](),.45);put(OFF[1]-GAP+.45,g['moku'](520),.45)
# 紹介カードの曲：ゲームと同じ「天国と地獄」（著作権切れ）
def tone(t0,f,d,typ,vol):
    t=np.arange(int(d*SR))/SR;w=sum(((4/np.pi/k) if typ=='sq' else 8/np.pi**2/k**2*(-1)**((k-1)//2))*np.sin(2*np.pi*f*k*t) for k in range(1,16,2) if f*k<16000);e=vol*(.001/vol)**(t/d);e[:48]*=np.linspace(0,1,48);put(t0,w*e,.9)
N_=None;TUNE=[0,N_,N_,N_,2,5,4,2,7,N_,7,N_,7,9,4,5,2,N_,2,N_,2,5,4,2,0,12,11,9,7,5,4,2]
put(END+.02,g['dodon'](),.45);t=END+.3;k=0
while t<END+CARD-.95:
    if TUNE[k%32] is not None:tone(t,523*2**(TUNE[k%32]/12),.16,'sq',.09)
    rt=[0,7,0,7,7,7,0,7][(k>>2)%8]
    if k%4==0:tone(t,131*2**(rt/12),.13,'tr',.32)
    if k%2:tone(t,262*2**((rt+4)/12),.07,'tr',.12)
    k+=1;t+=.125
for f in(262,330,392,523):tone(t,f,.8,'sq',.11)
v.astype(np.float32).tofile(TMP+'/mix.f32')
R=['-f','f32le','-ar',str(SR),'-ac','2','-i',TMP+'/mix.f32']
m=subprocess.run(['ffmpeg','-hide_banner',*R,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-[\d.]+)',m)[-1])
w0,w1=where(64.6) or 999,where(66.6) or 999;n=len(SEG);fc=(f"[0:v]fps=30,split={n}"+''.join(f'[s{i}]' for i in range(n))+';' if n>1 else '[0:v]fps=30[s0];')
fc+=''.join(f"[s{i}]trim={p-.001:.4f}:{q-.001:.4f},setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p[v{i}];" for i,(p,q) in enumerate(SEG))
fc+=f"[1:v]trim=0:{CARD},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[vc];"+(f'color=0x0b6f6c:s=1080x1920:r=30:d={GAP},setsar=1,format=yuv420p[vg];' if GAP else '')+''.join(f'[v{i}]'+('[vg]' if GAP and i==0 else '') for i in range(n))+f"[vc]concat=n={n+1+bool(GAP)}:v=1:a=0[c0];[2:v]crop=800:850:0:0,scale=316:-1,pad=iw+16:ih+16:8:8:color=0x1a0d08,format=rgba,rotate=-0.07:ow=rotw(-0.07):oh=roth(-0.07):c=none[ny];[c0][ny]overlay=x='18-400*pow(max(0\\,1-(t-{w0:.3f})/0.16)\\,2)':y=880:enable='between(t\\,{w0:.3f}\\,{w1:.3f})'[c];[c]ass={TMP}/j.ass:fontsdir={fonts}[o]"
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-i',card,'-loop','1','-framerate','30','-t',str(END+CARD),'-i',os.environ['NENGA'],*R,'-filter_complex',fc,'-map','[o]','-map','3:a','-af',f'volume={-15-I}dB,alimiter=limit=.84:level=0,aresample={SR}','-c:v','libx264','-preset','faster','-crf','21' if SHORT else '23','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True)
print('長さ',END+CARD,'つなぎ目',[round(o,2) for o in OFF],'カード',round(END,2))
