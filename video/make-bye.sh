#!/usr/bin/env bash
# Lisa's goodbye as one spoken sentence: "Tot de volgende video: <title>."
# The narrator voice says the whole sentence in one take (smooth). The part up to "video" plays over
# Lisa's original HeyGen clip, retimed so her lips last as long as the new words; the title goes to the end card.
#
#   video/make-bye.sh <slug> <heygen-clip> <speech-start> <video-end> <full.wav> <split>
#     heygen-clip   Lisa saying "Tot de volgende video" (her own HeyGen take, so the lips are right)
#     speech-start  second in that clip where she starts speaking; video-end: where "video" ends
#     full.wav      the narrator saying the whole sentence; split: second in it between "video" and the title
# Writes video/out/<slug>/nl/avatar-bye.mp4 and vo-end.wav/.mp3 (the end card needs "voice": true, "voiceAt": 0).
set -euo pipefail
slug=$1 clip=$2 s0=$3 s1=$4 full=$5 split=$6
dir=video/out/$slug/nl
# Where the narrator's "video" ends: the start of the pause before the split.
head_end=$(ffmpeg -v info -t "$split" -i "$full" -af silencedetect=noise=${BYE_DB:--40}dB:d=0.05 -f null - 2>&1 | grep -o 'silence_start: [0-9.]*' | tail -1 | cut -d' ' -f2)
f=$(echo "scale=4; $head_end / ($s1 - $s0)" | bc)            # stretch of Lisa's lips to fit the new words
lead=$(echo "scale=3; $s0 * $f" | bc)
len=$(echo "scale=3; ($s1 + 0.04) * $f" | bc)
ffmpeg -v error -y -i "$clip" -i "$full" -filter_complex \
  "[0:v]trim=0:$(echo "$s1 + 0.04" | bc),setpts=(PTS-STARTPTS)*$f[v];[1:a]atrim=0:$head_end,afade=t=out:st=$(echo "$head_end - 0.04" | bc):d=0.04,adelay=$(echo "$lead * 1000 / 1" | bc)|$(echo "$lead * 1000 / 1" | bc),apad[a]" \
  -map '[v]' -map '[a]' -t "$len" -c:v libx264 -crf 16 -c:a aac -b:a 192k "$dir/avatar-bye.mp4"
ffmpeg -v error -y -ss "$head_end" -i "$full" -af "afade=t=in:d=0.03" "$dir/vo-end.wav"
ffmpeg -v error -y -i "$dir/vo-end.wav" -b:a 192k "$dir/vo-end.mp3"
echo "bye: lips x$f, ${len}s; end voice $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$dir/vo-end.wav")s"
