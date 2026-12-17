cd "$(dirname "$0")" && cat head.html body.html js1.js js2.js js3.js js3p.js js4.js js5.js js6.js js7.js > ../public/abc-nova/index.html && python3 -c "
import re;h=open('../public/abc-nova/index.html').read();open('/tmp/abc-check.js','w').write(re.findall(r'<script>(.*?)</script>',h,re.S)[0])" && node --check /tmp/abc-check.js && echo BUILD_OK
