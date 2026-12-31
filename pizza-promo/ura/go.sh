[ -n "$SKIPO" ] || { rm -rf o; for r in "0 .22" ".22 .46" ".46 .72" ".72 1"; do node shoot.js o $r & done; wait; }; ls o | wc -l
A="-af loudnorm=I=-15:TP=-1.5:LRA=11,volume=1.5dB,aresample=48000 -ac 2 -c:v libx264 -crf 19 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest"
ffmpeg -v error -y -framerate 30 -i o/%05d.jpg -i mix.wav $A pizza_youtube.mp4 &
ffmpeg -v error -y -framerate 30 -i o/%05d.jpg -i mix.wav -filter_complex "[0]split[a][b];[a]scale=108:192,gblur=8,scale=1080:1920:flags=bicubic,eq=brightness=-0.05[g];[b]scale=904:1608:flags=lanczos[f];[g][f]overlay=88:100[v]" -map "[v]" -map 1:a $A pizza_insta.mp4 & wait
for k in youtube insta; do f=pizza_$k.mp4; ffmpeg -v error -i $f -f null - && echo $k $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 $f) $(ffmpeg -hide_banner -i $f -vn -af ebur128=peak=true -f null - 2>&1 | grep -E '^ +(I|Peak):'); done
ffmpeg -v error -y -i pizza_youtube.mp4 -vf "select='eq(mod(n,42),20)',scale=230:-1,tile=11x2" -frames:v 1 c.png; echo OK
