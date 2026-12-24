# Contact sheet: py -3.12 tools/sheet.py <shotsDir> <outDir> [thumbWidth]
import sys,os,glob,re,collections
from PIL import Image,ImageDraw
src,out=sys.argv[1],sys.argv[2]; tw=int(sys.argv[3]) if len(sys.argv)>3 else 360
os.makedirs(out,exist_ok=True)
g=collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(src,'*.jpg'))):
    m=re.match(r'(.+)-(\d\d)\.jpg$',os.path.basename(f))
    if m: g[m.group(1)].append(f)
for k,fs in g.items():
    ims=[Image.open(f) for f in fs]; w,h=ims[0].size; th=int(h*tw/w)
    cols=4 if w>500 else 6; rows=(len(ims)+cols-1)//cols
    S=Image.new('RGB',(cols*(tw+6),rows*(th+22)),'white'); d=ImageDraw.Draw(S)
    for i,im in enumerate(ims):
        x=(i%cols)*(tw+6); y=(i//cols)*(th+22)
        S.paste(im.resize((tw,th)),(x,y+18)); d.text((x+2,y+2),f'{k}-{i:02d}',fill='black')
    S.save(os.path.join(out,k+'.jpg'),quality=70)
print('ok',len(g))
