"""Reproducibly import reviewed assets from the animation production workspace."""
import json,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
P=Path(__file__).resolve().parents[1]
A=P.parent/'entreno_mockups_67'
OUT=P/'public'/'exercise-guides'
OUT.mkdir(exist_ok=True)
entries=json.loads((P/'scripts'/'animated-guide-import.json').read_text())
def ff(*args):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def build(e):
    source=A/e['src']
    stem=e['slug']+'-v2'
    video=OUT/(stem+'.mp4');poster=OUT/(stem+'.webp')
    # One native H.264 stream, no sound, progressive download and no data-heavy preview.
    ff('-i',source,'-map','0:v:0','-an','-vf',"scale='min(576,iw)':'min(640,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",'-c:v','libx264','-preset','medium','-profile:v','main','-level','3.1','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',video)
    ff('-i',video,'-frames:v','1','-c:v','libwebp','-quality','81',poster)
    ff('-i',video,'-f','null','-')
    x=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=width,height','-of','json',str(video)]))['streams'][0]
    return dict(guideName=e['name'],aliases=e.get('aliases',[]),video=video.name,poster=poster.name,description=e['description'],**x,**({'variantNote':e['variantNote']} if 'variantNote' in e else {}))
with ThreadPoolExecutor(3) as pool:
    guides=list(pool.map(build,entries))
(P/'src'/'data'/'animatedGuideAssets.json').write_text(json.dumps(guides,ensure_ascii=False,indent=2)+'\n')
print(f'{len(guides)} guías, {sum((OUT/x["video"]).stat().st_size for x in guides):,} bytes en MP4.')
