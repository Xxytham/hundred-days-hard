cd /tmp/claude-0/s/281947574795/scratchpad/hunt/dad; rm -rf out-fix; cp -r out out-fix
python3 - <<'P'
s=open('out-fix/index.html').read(); css=open('largetext.css').read(); js=open('largetext.js').read()
i=s.index('</style>', s.index('/* Cross it off')); s=s[:i]+css+s[i:]
i=s.index('<script>/* TweetNaCl'); s=s[:i]+'<script>'+js+'</script>\n'+s[i:]
open('out-fix/index.html','w').write(s)
P
