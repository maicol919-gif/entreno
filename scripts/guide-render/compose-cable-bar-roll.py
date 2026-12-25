"""Combine the two original 3D cameras into a mobile guide. Input: rendered PNGs."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
root=Path(sys.argv[1])
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
for f in range(40):
    wide=Image.open(root/f'f{f:03d}.png').convert('RGB')
    detail=Image.open(root/f'd{f:03d}.png').convert('RGB')
    img=Image.new('RGB',(576,824),(24,30,39))
    img.paste(wide,(0,0))
    img.paste(detail,(0,524))
    d=ImageDraw.Draw(img)
    d.rectangle((0,480,576,524),fill=(28,43,48))
    d.rounded_rectangle((14,490,30,506),radius=5,fill=(73,206,160))
    label='Rueda hacia los dedos' if f<6 or f>=35 else ('Cierra y flexiona con control' if f<=20 else 'Vuelve despacio sin soltar')
    d.text((43,490),label,font=font,fill=(239,246,242))
    img.save(out/f'f{f:03d}.png')
