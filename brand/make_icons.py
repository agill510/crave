import sys, os
from PIL import Image, ImageDraw
root = sys.argv[1]
ACC=(0xFF,0x5A,0x3C,255); INK=(0x22,0x08,0x04,255); BG=(0x10,0x0D,0x0B,255); TILE=(0xFF,0xE9,0xC7,255)  # warm cream, a bit more saturated than app bg
PLATE=(150,160,96); BITES=[(174,71),(209,90),(233,121)]; BR=30
def mark(size, fg, bg, scale=1.0, rounded=False, transparent_cut=False):
    S=4; W=size*S; im=Image.new('RGBA',(W,W),(0,0,0,0)); d=ImageDraw.Draw(im)
    if bg: 
        if rounded: d.rounded_rectangle([0,0,W-1,W-1], radius=int(W*0.3), fill=bg)
        else: d.rectangle([0,0,W,W], fill=bg)
    k=W/300*scale; off=W*(1-scale)/2
    def circ(cx,cy,r,f):
        x=off+cx*k; y=off+cy*k; d.ellipse([x-r*k,y-r*k,x+r*k,y+r*k], fill=f)
    circ(*PLATE, fg)
    for x,y in BITES: circ(x,y,BR, bg if bg else (0,0,0,0))
    return im.resize((size,size), Image.LANCZOS)
img=os.path.join(root,'assets/images')
mark(1024, INK, TILE).convert('RGB').save(os.path.join(img,'icon.png'))
mark(1024, INK, TILE).convert('RGB').save(os.path.join(root,'brand/crave-icon-1024.png'))
mark(1024, INK, None, scale=0.62).save(os.path.join(img,'android-icon-foreground.png'))
mark(1024, (255,255,255,255), None, scale=0.62).save(os.path.join(img,'android-icon-monochrome.png'))
mark(512, ACC, None).save(os.path.join(img,'splash-icon.png'))
mark(48, INK, TILE, rounded=True).save(os.path.join(img,'favicon.png'))
open(os.path.join(root,'brand/crave-logo.svg'),'w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" rx="90" fill="#FFE9C7"/><circle cx="150" cy="160" r="96" fill="#220804"/>{''.join(f'<circle cx="{x}" cy="{y}" r="{BR}" fill="#FFE9C7"/>' for x,y in BITES)}</svg>''')
print('ok')
