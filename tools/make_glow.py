# The light of your line on the Leaderboard, on a screen that can go brighter than white (HDR_LINE in app.html): 8 x 32, PQ (BT.2020),
# a white-hot core of about 1,300 nits in a red halo that ends in black. Needs ffmpeg with libaom; writes base64 to stdout.
import base64, os, subprocess, tempfile
import numpy as np
W,H=8,32
M=np.array([[0.6274,0.3293,0.0433],[0.0691,0.9195,0.0114],[0.0164,0.0880,0.8956]])
def pq(L):
    y=np.clip(L/10000,0,1)**0.1593017578125; return ((0.8359375+18.8515625*y)/(1+18.6875*y))**78.84375
img=np.zeros((H,W,3))
for y in range(H):
    d=abs(y-(H-1)/2)/((H-1)/2)   # 0 middle, 1 edge
    core=np.exp(-(d/0.13)**2); halo=np.exp(-(d/0.36)**2)*max(0,1-d)**0.5
    rgb=np.array([1450*core+330*halo, 760*core+26*halo, 560*core+20*halo])
    img[y,:]=pq(np.clip(M@rgb,0,None))
img[0]=img[-1]=0
Yp=0.2627*img[:,:,0]+0.6780*img[:,:,1]+0.0593*img[:,:,2]; Cb=(img[:,:,2]-Yp)/1.8814; Cr=(img[:,:,0]-Yp)/1.4746
q=lambda a,k,o: np.round(a*k*4+o*4).astype('<u2')
with tempfile.TemporaryDirectory() as t:
    raw, out = os.path.join(t, "glow.raw"), os.path.join(t, "glow.avif")
    open(raw, "wb").write(q(Yp,219,16).tobytes()+q(Cb,224,128).tobytes()+q(Cr,224,128).tobytes())
    c=["-color_primaries","bt2020","-color_trc","smpte2084","-colorspace","bt2020nc","-color_range","tv"]
    subprocess.check_call(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","yuv444p10le","-s","%dx%d"%(W,H)]+c+["-i",raw,"-c:v","libaom-av1","-still-picture","1","-crf","6","-cpu-used","0"]+c+[out])
    print(base64.b64encode(open(out,"rb").read()).decode())
