"""Refine the approved anatomical model against the machine's two-pose panel.

Usage from repository root: python scripts/guide-render/refine-crunch-machine.py
Dependencies: ffmpeg, numpy, scipy, Pillow. No user photograph is embedded.
"""
from pathlib import Path
import math
import subprocess as sp
import tempfile
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "exercise-guides"
STEM = "crunch-abdominal-maquina"
SIZE = 512
FPS = 30

# Near end of the source excursion: (x, y, travel x, travel y).
# Landmarks shared by the hands and the knurled grips; the paired pads
# follow the forearms. Lower anchors keep the floor, feet and seat inert.
ANCHORS = np.asarray([
    (0,0,0,0),(256,0,0,0),(511,0,0,0),(0,256,0,0),(511,256,0,0),
    (0,511,0,0),(256,511,0,0),(511,511,0,0),
    (99,149,0,0),(139,189,0,0),(173,222,0,0),(175,299,0,0),
    (99,293,0,0),(220,292,0,0),(277,282,0,0),(343,280,0,0),(397,296,0,0),
    (250,348,0,0),(400,441,0,0),(343,456,0,0),
    (129,86,3,7),(171,61,6,12),(222,63,12,16),
    (271,84,17,20),(294,91,19,23),(324,103,20,23),
    (240,84,17,18),(264,132,27,19),(277,151,27,20),
    (220,164,18,14),(214,214,11,8),(214,254,5,4),
    (272,201,17,16),(311,194,19,19),(358,202,18,16),
    (238,227,12,13),(295,223,15,19),(350,216,19,18),
    (281,242,9,10),
], dtype=float)

def eased(t):
    return (1 - math.cos(math.pi * max(0, min(1, t)))) / 2

def params(second):
    # Preserve the source's bounded articulation; give the descent longer
    # than the curl. A short hold makes the contact at peak easy to read.
    if second < 0.18:
        return 0, 0
    if second < 1.43:
        amount = eased((second - .18) / 1.25)
        return round(43 * amount), amount
    if second < 1.68:
        return 43, 1
    if second < 4.12:
        amount = eased((second - 1.68) / 2.44)
        return round(43 + (100 - 43) * amount), 1 - amount
    return 0, 0

def render():
    raw = sp.check_output([
        'ffmpeg','-v','error','-i',str(ASSETS / f'{STEM}-v3.mp4'),
        '-f','rawvideo','-pix_fmt','rgb24','-',
    ])
    frames = np.frombuffer(raw, dtype=np.uint8).reshape((-1,SIZE,SIZE,3))
    yy,xx=np.mgrid[0:SIZE,0:SIZE]
    # Sample the smooth inverse deformation on a small regular lattice,
    # then upsample it bilinearly for each pixel.
    grid_axis = np.linspace(0,SIZE-1,33)
    gy,gx=np.meshgrid(grid_axis,grid_axis,indexing='ij')
    coarse=np.column_stack([gx.ravel(),gy.ravel()])
    up=[yy*32/(SIZE-1),xx*32/(SIZE-1)]
    with tempfile.TemporaryDirectory() as work:
        for i in range(135):
            index,amp=params(i / FPS)
            original=frames[index]
            if amp:
                source = ANCHORS[:,:2]
                travel = ANCHORS[:,2:] * amp
                inverse = RBFInterpolator(source+travel,-travel,kernel='thin_plate_spline',smoothing=.1)
                mesh=inverse(coarse).reshape((33,33,2))
                dx=map_coordinates(mesh[:,:,0],up,order=1)
                dy=map_coordinates(mesh[:,:,1],up,order=1)
                # Retain exact lower-frame detail, including shoes, seat
                # and base. Upper motion tapers above the seated pelvis.
                lock=np.clip((305-yy)/42,0,1); lock=lock*lock*(3-2*lock)
                im=np.stack([map_coordinates(original[:,:,j],[yy+dy*lock,xx+dx*lock],order=1,mode='nearest') for j in range(3)],axis=-1)
            else:
                im=original
            Image.fromarray(im).save(Path(work)/f'{i:03}.png',compress_level=2)
        sp.run(['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',str(Path(work)/'%03d.png'),
                '-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',
                str(ASSETS/f'{STEM}-v4.mp4')],check=True)
        Image.fromarray(frames[0]).save(ASSETS/f'{STEM}-v4.webp',quality=86)

if __name__ == '__main__':
    render()
