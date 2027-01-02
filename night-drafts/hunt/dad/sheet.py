import sys
from PIL import Image
out,*fs=sys.argv[1:]
ims=[Image.open("shots/"+f+".png").convert("RGB") for f in fs]
H=max(i.height for i in ims);W=sum(i.width+8 for i in ims)
c=Image.new("RGB",(W,H),(255,0,255));x=0
for i in ims: c.paste(i,(x,0));x+=i.width+8
c.save("shots/"+out+".png")
