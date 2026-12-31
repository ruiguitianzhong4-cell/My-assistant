# 本人の実況動画に、字幕・効果音を付け、録音の「ピコーン」を消す
# 使い方: python3 jimaku.py 元.mp4 フォントのフォルダ 完成.mp4
import sys,tempfile,subprocess,re,os,numpy as np
src,fonts,out=sys.argv[1:4];SR=48000;TMP=tempfile.mkdtemp()
# (出る秒, 消える秒, 文字, 種類) 種類: n=ふつう y=強調 r=痛い b=大きく
S=[(.65,3.15,'未、未定。遊んでいきましょう','n'),(4.35,5.05,'起きろ！','y'),(5.12,6.3,'起きろ！！','b'),
(9.1,9.95,'飛んで','n'),(10.1,10.95,'回って','n'),(11.15,11.8,'弾いて','n'),(11.82,12.7,'馬つぶして','n'),
(13.1,14.95,'ガンギマリロボットが来て','y'),(14.98,15.85,'弾いて','n'),(15.95,16.7,'よけて','n'),(17.0,17.95,'龍つぶして','n'),(18.05,18.95,'走って','n'),(19.15,20.1,'つぶして','n'),
(20.25,20.85,'モアイ','n'),(20.88,22.4,'おい、どこから来てんねん','y'),(22.9,25.0,'モアイがどうすんや','n'),(25.4,27.3,'おおお、お前ずる！','y'),
(27.8,28.6,'走って','n'),(28.65,29.0,'飛んで','n'),(29.02,29.5,'痛い！','r'),(29.55,33.0,'あー！いてっ！いてっ！いてっ！','r'),
(33.95,35.65,'カメ、遅いやろ','n'),(35.7,37.5,'みんなガンギマリすぎ','y'),
(38.4,39.35,'はい、飛んで','n'),(39.4,40.0,'はい、飛んで','n'),(40.05,40.4,'いいよ','n'),(40.45,40.95,'飛んで','n'),(41.0,41.4,'飛んで','n'),(41.42,42.6,'痛い！痛い！','r'),
(42.9,43.8,'走って','n'),(43.85,44.55,'よけて','n'),(44.6,45.45,'痛い！痛い！','r'),(45.5,46.5,'長いな','n'),(46.7,48.1,'炎、長いな','y'),(48.35,50.0,'お、怪物きたで','n'),
(50.6,51.5,'弾いて','n'),(51.6,52.6,'はい、飛んで','n'),(53.3,54.0,'カメ、カメ','n'),(54.02,54.95,'カメ早い','n'),(55.0,55.85,'カメ早い、カメ早い！','y'),(55.9,57.4,'カメが早いのはおかしい','b'),
(57.9,59.05,'はい、はい、はい','n'),(59.08,59.5,'飛んで','n'),(59.52,59.98,'逃げて','n'),(60.0,60.6,'痛い！','r'),(60.65,61.7,'飛んでないし','n'),
(61.85,63.5,'部長、おい！','b'),(63.75,64.6,'部長が…','n'),(64.65,66.55,'来年「部長」はヤバいやろ','y'),(66.65,68.0,'えっと、部長で…','n'),(68.05,69.0,'はい、部長をつぶして','n'),(69.05,70.7,'俺が部長や','b'),
(71.75,72.75,'はい、逃げて','n'),(72.78,73.3,'はい','n'),(73.35,73.9,'あー！','r'),(73.92,75.45,'ネズミ！ネズミ！ネズミ！','r'),(75.48,76.15,'はい、弾いて','n'),(76.18,76.6,'よし','n'),(76.65,78.7,'はい、ネズミは猫に食われてください','y'),
(78.9,79.65,'いやいや','n'),(79.68,80.15,'あとちょっと','n'),(80.18,81.6,'いけるいけるいける！','b'),(81.75,83.0,'え、牛が…','y'),(83.05,84.6,'え？','n'),
(85.65,86.45,'来年は','n'),(86.48,88.5,'イノシシ年です','b'),(88.8,91.2,'ちゃんちゃん','y')]
ts=lambda t:f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
C={'n':('&HFFFFFF&',100),'y':('&H3CD2FF&',104),'r':('&H7A7AFF&',108),'b':('&H3CD2FF&',124)}
ev=''
for a,b,s,k in S:
    c,z=C[k];w=sum(.62 if ch in '！、…「」。？' else 1 for ch in s);z=int(min(z,930/w));o=max(14,z//5)
    ev+=f"Dialogue: 0,{ts(a)},{ts(b)},D,,0,0,0,,{{\\an5\\pos(540,1515)\\fs{int(z*1.448)}\\1c{c}\\bord{o}\\fscx125\\fscy125\\t(0,110,\\fscx100\\fscy100)}}{s}\n"
open(TMP+'/j.ass','w').write(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: D,Dela Gothic One,120,&HFFFFFF,&HFFFFFF,&H080D1A,&H080D1A,0,0,0,0,100,100,0,0,3,14,0,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
{ev}""")
# ---- 音 ----
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
v=np.frombuffer(raw,np.float32).reshape(-1,2).copy()
# ピコーン（3.56〜3.86秒・声もゲームの音も鳴っていない）を、直前の無音の部屋の音で置きかえる
a,b=int(3.545*SR),int(3.862*SR);p=v[int(3.36*SR):int(3.53*SR)];n=b-a;fill=np.concatenate([p,p[::-1],p])[:n];f=240;r=np.linspace(0,1,f)[:,None]
old=v[a:b].copy();new=fill.copy();new[:f]=old[:f]*(1-r)+fill[:f]*r;new[-f:]=fill[-f:]*(1-r)+old[-f:]*r;v[a:b]=new
# 効果音は「見切り」の動画で自作したもの（kire_sfx.py）から借りる
K=open(os.environ['KIRE']).read();head=K[:K.index('# 効果音：')].replace('src, card, out = sys.argv[1:4]; END = 3.2','')
g={'__file__':os.environ['KIRE']};exec(compile(head,'k','exec'),g)
E=[(.05,g['dodon'](),.30),(5.62,g['kira'](),.16),(27.15,g['hate'](),.20),(37.15,g['rin'](),.22),(46.12,g['moku'](),.30),(48.05,g['moku'](),.30),(57.35,g['don'](.3),.40),(62.85,g['gaan'](),.26),(70.3,g['dodon'](),.42),(78.6,g['rin'](),.22),(83.75,g['gaan'](),.26),(88.1,g['dodon'](),.42),(90.35,g['ki'](),.35),(90.62,g['ki'](),.40)]
for t,s,q in E:
    i=int(t*SR);m=min(len(s),len(v)-i);v[i:i+m]+=(s[:m]*q)[:,None]
v.astype(np.float32).tofile(TMP+'/mix.f32')
R=['-f','f32le','-ar',str(SR),'-ac','2','-i',TMP+'/mix.f32']
m=subprocess.run(['ffmpeg','-hide_banner',*R,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-[\d.]+)',m)[-1])
subprocess.run(['ffmpeg','-v','error','-y','-i',src,*R,'-map','0:v','-map','1:a','-vf',f"scale=1080:1920:flags=lanczos,ass={TMP}/j.ass:fontsdir={fonts}",'-af',f'volume={-15-I}dB,alimiter=limit=.84:level=0,aresample={SR}','-c:v','libx264','-preset','faster','-crf','23','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',out],check=True)
