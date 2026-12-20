#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
if [[ ! -f .local/demo/mix.wav ]]; then python3 scripts/demo/sound.py; fi
ffmpeg -loglevel error -y -framerate 24 -i "${OUT:-.local/studies}/%03d.jpg" -i .local/demo/mix.wav \
-filter_complex "[0:v]scale=iw:ih:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709,fade=out:s=181:n=10[v];[1:a]atrim=0:8,volume=-2.57dB,afade=t=out:st=7.36:d=0.64[a]" \
-map '[v]' -map '[a]' -c:a aac -b:a 192k -c:v libx264 -threads 4 -crf 16 -preset medium -profile:v high -level:v 3.2 \
-g 96 -force_key_frames '4' -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
-movflags +faststart -metadata title="Deepwell | Shaft Lights and Bridge Elevation" "${FILM:-Deepwell-Studies.mp4}"
