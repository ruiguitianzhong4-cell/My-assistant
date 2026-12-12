import subprocess, sys, math
SRC = sys.argv[1]; OUT = sys.argv[2]; WORK = sys.argv[3]
FONT = "/usr/share/fonts/truetype/fonts-japanese-gothic.ttf"
D = 24.5
# --- timeline (output seconds) ---
hits = [4.1, 5.1, 6.1, 10.6, 12.6, 13.6, 16.6]
KO = 18.8
def pulse(t0, amp, w): return f"{amp}*exp(-pow((it-{t0})*{w},2))"
# zoom: small punch per hit, ramp in during slow-mo, big hit at KO
Z = "1+" + "+".join(pulse(h, 0.10, 7) for h in hits)
Z += f"+if(between(it,17.4,{KO}),0.30*(it-17.4)/{KO-17.4},0)"
Z += f"+if(between(it,{KO},20.6),0.30*exp(-(it-{KO})*2.2)+0.08*exp(-(it-{KO})*10),0)"
ax = "if(lt(it,8.6),0.5,0.97)"; ay = "0.68"
shake = f"if(between(it,{KO},19.6),18*sin(it*90)*exp(-(it-{KO})*5),0)"
zp = (f"zoompan=z='{Z}':x='(iw-iw/zoom)*{ax}+{shake}':y='(ih-ih/zoom)*{ay}+{shake}*0.6'"
      f":d=1:s=1080x810:fps=30")
pan = "crop=1080:810:x='if(lt(t,8.1),180,if(lt(t,9.1),180+180*(t-8.1),360))':y=0"

def cap(text, t0, t1, size, color, y, border="black", bw=10):
    path = f"{WORK}/cap_{abs(hash(text))}.txt"
    open(path, "w").write(text)
    fs = f"if(lt(t-{t0},0.18),{size}*(1.35-1.95*(t-{t0})),{size})"
    return (f"drawtext=fontfile={FONT}:textfile={path}:fontsize='{fs}':fontcolor={color}"
            f":borderw={bw}:bordercolor={border}:shadowx=6:shadowy=6:shadowcolor=black@0.6"
            f":x=(w-tw)/2:y={y}-th/2:enable='between(t,{t0},{t1})'")

def static(text, size, color, y, border="black", bw=10):
    path = f"{WORK}/top_{abs(hash(text))}.txt"
    open(path, "w").write(text)
    return (f"drawtext=fontfile={FONT}:textfile={path}:fontsize={size}:fontcolor={color}"
            f":borderw={bw}:bordercolor={border}:x=(w-tw)/2:y={y}")

caps = [
    cap("5HITコンボ！", 4.0, 7.2, 120, "yellow", 1500),
    cap("まだまだ続く…！", 10.3, 13.3, 100, "white", 1500, border="0x1a3cff"),
    cap("9HIT!!", 13.4, 16.0, 150, "yellow", 1500, border="red"),
    cap("トドメの一撃…", 16.4, KO-0.05, 100, "white", 1500),
    cap("決まったーー!!", KO, 21.6, 135, "white", 1500, border="red", bw=14),
    cap("完全勝利", 22.0, D, 170, "0xFFD700", 1500, border="0x8B0000", bw=14),
]
top = [static("自作の格ゲーで", 88, "white", 300),
       static("CPUをボコボコにした", 96, "yellow", 410, border="red", bw=12)]
slow = (f"drawtext=fontfile={FONT}:text='SLOW':fontsize=54:fontcolor=white:box=1:boxcolor=red@0.85"
        f":boxborderw=12:x=w-tw-60:y=600:enable='between(t,17.4,19.8)'")
flash = f"drawbox=x=0:y=0:w=iw:h=ih:color=white@0.85:t=fill:enable='between(t,{KO},{KO+0.07})'"
flash2 = f"drawbox=x=0:y=0:w=iw:h=ih:color=white@0.4:t=fill:enable='between(t,{KO+0.07},{KO+0.14})'"

fc = f"""
[0:v]crop=1152:648:9:938,scale=1440:810,setsar=1,split=3[va][vb][vc];
[va]trim=7.9:25.3,setpts=PTS-STARTPTS[a1];
[vb]trim=25.3:26.5,setpts=(PTS-STARTPTS)*2[b1];
[vc]trim=26.5:31.2,setpts=PTS-STARTPTS[c1];
[a1][b1][c1]concat=n=3:v=1:a=0,fps=30,split[g1][g2];
[g1]{pan},scale=2160:1620,{zp},setsar=1[panel];
[g2]scale=-2:1920,crop=1080:1920,boxblur=28:3,eq=brightness=-0.12:saturation=1.3[bg];
[bg][panel]overlay=0:555,
{",".join(top)},{slow},{",".join(caps)},{flash},{flash2}[v0];
color=c=red:s=1080x14:r=30[bar];
[v0][bar]overlay=x='-w+w*t/{D}':y=H-h:shortest=1,format=yuv420p[v];
[0:a]asplit=3[sa][sb][sc];
[sa]atrim=7.9:25.3,asetpts=PTS-STARTPTS[aa];
[sb]atrim=25.3:26.5,asetpts=PTS-STARTPTS,atempo=0.5[ab];
[sc]atrim=26.5:31.2,asetpts=PTS-STARTPTS[ac];
[aa][ab][ac]concat=n=3:v=0:a=1,aresample=48000,loudnorm=I=-15:TP=-2:LRA=11[game];
aevalsrc='0.9*sin(2*PI*(45+90*exp(-7*t))*t)*exp(-3.5*t)+0.25*(random(0)*2-1)*exp(-18*t)':s=48000:d=1.4,adelay={int(KO*1000)}:all=1[boom];
aevalsrc='0.5*sin(2*PI*(700+500*exp(-30*t))*t)*exp(-22*t)':s=48000:d=0.25,asplit=6[p1][p2][p3][p4][p5][p6];
[p1]adelay=4000:all=1[q1];[p2]adelay=10300:all=1[q2];[p3]adelay=13400:all=1[q3];
[p4]adelay=16400:all=1[q4];[p5]adelay=22000:all=1[q5];[p6]adelay=1:all=1,volume=0[q6];
aevalsrc='0.35*(random(0)*2-1)*sin(PI*t/1.0)*exp(-1.5*t)':s=48000:d=1.0,lowpass=f=1800,adelay=17400:all=1[whoosh];
[game][boom][q1][q2][q3][q4][q5][q6][whoosh]amix=inputs=9:normalize=0:duration=first,alimiter=limit=0.95,aformat=channel_layouts=stereo[a]
"""
open(f"{WORK}/fc.txt", "w").write(fc)
cmd = ["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex_script", f"{WORK}/fc.txt",
       "-map", "[v]", "-map", "[a]", "-t", str(D), "-c:v", "libx264", "-crf", "19", "-preset", "medium",
       "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT]
subprocess.run(cmd, check=True)
