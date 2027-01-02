import sys
from PIL import Image
out=sys.argv[1]; h=int(sys.argv[2]); ims=[Image.open(f+".png").convert("RGB") for f in sys.argv[3:]]
ims=[i.resize((int(i.width*h/i.height),h)) if i.height>i.width*1.0 else i for i in ims]
W=sum(i.width for i in ims)+8*(len(ims)-1); m=Image.new("RGB",(W,max(i.height for i in ims)),(255,0,255)); x=0
for i in ims: m.paste(i,(x,0)); x+=i.width+8
m.save(out+".png")
