import sys
from PIL import Image
o=sys.argv[1]; ims=[Image.open(f'shots/{n}.png').convert('RGB') for n in sys.argv[2:]]
h=max(i.height for i in ims); w=sum(i.width+8 for i in ims); c=Image.new('RGB',(w,h),(255,0,255)); x=0
for i in ims: c.paste(i,(x,0)); x+=i.width+8
c.save(f'shots/{o}.png')
