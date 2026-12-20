#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
mkdir -p .local/demo
node scripts/demo/labels.mjs
python3 scripts/demo/sound.py
cd .local/demo
ffmpeg -v error -i mix.wav -af "volume=-2.57dB" -c:a aac -b:a 192k -movflags faststart -y mix.m4a
name="${OUT:-../../Deepwell-Demo.mp4}"
sec=30
glob="source/*.jpg"
if [[ ${1:-} == intro ]]; then
 name=intro.mp4; sec=4; glob="source/0-*.jpg"
else
 node --input-type=module <<'JS'
import {times} from '../../scripts/demo/tour.mjs'
import {statSync,readdirSync} from 'node:fs'
const frameCount=times.reduce((a,b)=>a+b)*24
if(readdirSync('source').filter(f=>f.endsWith('.jpg')).length!==frameCount)throw Error('Frame count mismatch')
for(const [i,d] of times.entries()) for(let j=0;j<d*24;j++){
 const file='source/'+i+'-'+String(j).padStart(3,'0')+'.jpg'
 if(statSync(file).size<10000) throw Error(file)
}
console.log('All '+frameCount+' originals present')
JS
fi
ffmpeg -hide_banner -v error -y -filter_complex_threads 2 \
 -framerate 24 -pattern_type glob -i "$glob" \
 -framerate 24 -loop 1 -t 4 -i atrium.png \
 -framerate 24 -loop 1 -t 3.5 -i gallery.png \
 -framerate 24 -loop 1 -t 3.5 -i mechanical.png \
 -i mix.m4a \
 -filter_complex "
 [0:v]scale=iw:ih:in_range=full:in_color_matrix=bt601:flags=accurate_rnd,format=rgb24,fade=out:s=700:n=19[scene];
 [1:v]format=rgba,fade=t=out:s=75:n=15:alpha=1[title];
 [2:v]format=rgba,fade=t=in:s=4:n=10:alpha=1,fade=t=out:s=66:n=12:alpha=1,setpts=PTS+11/TB[walk];
 [3:v]format=rgba,fade=t=in:s=4:n=10:alpha=1,fade=t=out:s=66:n=12:alpha=1,setpts=PTS+19.25/TB[plant];
 [scene][title]overlay=0:H-h:format=rgb:eof_action=pass[tmp1];
 [tmp1][walk]overlay=0:H-h:format=rgb:eof_action=pass[tmp2];
 [tmp2][plant]overlay=0:H-h:format=rgb:eof_action=pass,scale=iw:ih:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709[film]" \
 -map '[film]' -map 4:a -t "$sec" -c:a copy -c:v libx264 -threads 4 -crf 17 -preset medium -profile:v high -level:v 3.1 \
 -g 96 -force_key_frames '4,7.75,11,14.5,19.25,22.75,26.25' -color_range tv -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
 -movflags +faststart -metadata title="Deepwell | Underground City" -metadata comment="A camera tour captured in WebGL2 with original stereo sound." "$name"
ffprobe -hide_banner "$name"
