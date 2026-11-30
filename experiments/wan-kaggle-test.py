"""Wan 2.1 1.3B — isolated Kaggle GPU test. Not a public video service."""
import os, subprocess, sys
from pathlib import Path
from huggingface_hub import snapshot_download

ROOT=Path("/kaggle/working") if Path("/kaggle/working").exists() else Path.cwd()
WAN=ROOT/"Wan2.1"
MODEL=ROOT/"Wan2.1-T2V-1.3B"
PROMPT="A realistic ginger cat walking naturally along a Paris street, cinematic daylight, smooth camera tracking, detailed fur, continuous natural movement."
def run(*args, cwd=None):
    print("RUN", *args, flush=True)
    subprocess.run(args, cwd=cwd, check=True)

if not WAN.exists():
    run("git","clone","--depth","1","https://github.com/Wan-Video/Wan2.1.git",str(WAN))
run(sys.executable,"-m","pip","install","-r",str(WAN/"requirements.txt"))
snapshot_download(repo_id="Wan-AI/Wan2.1-T2V-1.3B",local_dir=str(MODEL))
run(sys.executable,"generate.py","--task","t2v-1.3B","--size","832*480","--frame_num","81",
    "--ckpt_dir",str(MODEL),"--offload_model","True","--t5_cpu",
    "--sample_shift","8","--sample_guide_scale","6","--prompt",PROMPT,cwd=WAN)
videos=sorted(WAN.glob("*.mp4"),key=lambda p:p.stat().st_mtime,reverse=True)
if not videos:
    raise RuntimeError("No MP4 produced; do not report generation as successful.")
out=ROOT/"mia-wan-test.mp4"
out.write_bytes(videos[0].read_bytes())
if out.stat().st_size<10000:
    raise RuntimeError("MP4 too small to be valid")
run("ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=codec_name,width,height,nb_frames","-of","default=noprint_wrappers=1",str(out))
print("VALIDATED_MP4",out,"bytes",out.stat().st_size)
