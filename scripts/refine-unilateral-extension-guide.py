"""Refine the reviewed unilateral-leg-extension clip without re-synthesizing anatomy."""
from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'exercise-guides'
STEM = 'extension-unilateral-cuadriceps'
W = H = 512
FPS = 36
FRAMES = 184
src = OUT / (STEM + '-v2.mp4')
dst = OUT / (STEM + '-control-v3.mp4')
poster = OUT / (STEM + '-control-v3.webp')

ff = ['ffmpeg', '-hide_banner', '-loglevel', 'error']
buf = subprocess.check_output(ff + ['-threads','2','-i', str(src), '-map', '0:v:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-threads','2','pipe:1'])
frames = np.frombuffer(buf, dtype=np.uint8).reshape((-1,H,W,3))
assert frames.shape[0] >= 100

# Use the original lift trajectory, with more time for the eccentric phase and
# matching endpoints on both sides of the loop. Never interpolate unrelated poses.
def smooth(x):
    x = max(0., min(x, 1.))
    return x * x * (3 - 2 * x)

key = [(0.00,6.), (.35,6.), (.60,15.), (1.42,32.), (1.73,39.),
       (2.12,39.), (2.49,32.), (3.99,15.), (4.65,6.), (5.11,6.)]
# Monotone cubic Hermite keeps intermediate speed continuous without stopping
# midway. The endpoints and the peak are at rest.
slopes = [(b[1]-a[1])/(b[0]-a[0]) for a,b in zip(key,key[1:])]
tangents = [0] + [2*a*b/(a+b) if a*b>0 else 0 for a,b in zip(slopes,slopes[1:])] + [0]
def source(t):
    for i,((a,lo),(b,hi)) in enumerate(zip(key,key[1:])):
        if t <= b:
            x=(t-a)/(b-a)
            return ((2*x**3-3*x**2+1)*lo+(x**3-2*x**2+x)*tangents[i]*(b-a)
                    +(-2*x**3+3*x**2)*hi+(x**3-x**2)*tangents[i+1]*(b-a))
    return key[-1][1]

font='DejaVuSans.ttf'
regular=ImageFont.truetype(font, 19)
teal=(120,232,212)
quiet=(202,221,233)

def layer(im, t):
    cue=Image.new('RGBA',im.size)
    d=ImageDraw.Draw(cue)
    def rgb(c,alpha):return (*c,round(255*alpha))
    # Start-of-repetition cue: the plate and the knee hinge must line up.
    alpha=.90*(1-smooth((t-.63)/.32))
    if alpha:
        x,y=309,286
        d.line([(x-11,y+10),(269,340),(245,340)],fill=rgb(teal,.58*alpha),width=2)
        d.ellipse((x-10,y-10,x+10,y+10),outline=rgb(teal,alpha),width=2)
        d.ellipse((x-2,y-2,x+2,y+2),fill=rgb(teal,alpha))
        d.rounded_rectangle((91,322,245,358),radius=10,fill=(9,19,30,round(alpha*225)))
        d.text((103,340),'Eje a la rodilla',font=regular,anchor='lm',fill=rgb(quiet,alpha))
    # Only show the resting-foot marker when it is visually separate. It is
    # placed on the floor, not over the ankle, shoe, or rotating lever.
    alpha=.88*smooth((t-1.11)/.34)*(1-smooth((t-3.52)/.36))
    if alpha:
        d.line([(344,462),(394,462)],fill=rgb(teal,.72*alpha),width=2)
        d.line([(344,462),(344,457)],fill=rgb(teal,.72*alpha),width=2)
        d.line([(394,462),(394,457)],fill=rgb(teal,.72*alpha),width=2)
        d.text((368,475),'Pie en apoyo',font=regular,anchor='mt',stroke_width=2,stroke_fill=(8,18,29,round(alpha*240)),fill=rgb(quiet,alpha))
    return Image.alpha_composite(im.convert('RGBA'),cue).convert('RGB')

out = subprocess.Popen(ff+['-y','-f','rawvideo','-pix_fmt','rgb24','-s','512x512','-r',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','medium','-profile:v','main','-level','3.1','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(dst)],stdin=subprocess.PIPE)
assert out.stdin is not None
for i in range(FRAMES):
    t=i/FPS
    # Preserve the original pixels per frame: blending produces a double-edge
    # on the shoe and roller when the leg is moving quickly.
    im=Image.fromarray(frames[round(source(t))])
    im=layer(im,t)
    if i == 0:
        im.save(poster,'WEBP',quality=84,method=6)
    out.stdin.write(im.tobytes())
out.stdin.close()
if code:=out.wait(): raise SystemExit(code)
subprocess.run(ff+['-threads','2','-i',str(dst),'-f','null','-'],check=True)
