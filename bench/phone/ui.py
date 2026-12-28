import os,subprocess,sys,re,time
# What's on the simulator's screen, and tapping it by its words: python3 ui.py [tap "Allow all routes" [seconds]]
A=["timeout","45",os.environ.get("ADB","adb"),"shell"]
def sh(c): return subprocess.run(A+[c],capture_output=True,text=True).stdout
def nodes():
    x=sh("uiautomator dump /sdcard/u.xml >/dev/null 2>&1; cat /sdcard/u.xml"); r=[]
    for m in re.finditer(r"<node [^>]*>",x):
        n=m.group(0); g=lambda k: (re.search(k+'="([^"]*)"',n) or [0,""])[1]; b=list(map(int,re.findall(r"\d+",g("bounds")) or [0]*4)); r.append((g("text") or g("content-desc"),g("package"),g("clickable"),b,g("checked"),g("resource-id").split("/")[-1]))
    return r
def tap(t):
    for n in nodes():
        if n[0].strip().lower()==t.lower(): x,y=(n[3][0]+n[3][2])//2,(n[3][1]+n[3][3])//2; sh("input tap %d %d"%(x,y)); return True
    return False
if len(sys.argv)>1 and sys.argv[1]=="tap": print("tapped",tap(sys.argv[2])); time.sleep(float(sys.argv[3]) if len(sys.argv)>3 else 4)
for n in nodes():
    if n[0]: print(repr(n[0]),n[1].split(".")[-1],n[3],n[4],n[5])
