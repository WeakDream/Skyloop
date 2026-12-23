from PIL import Image,ImageDraw
from pathlib import Path
import plistlib,struct,zipfile
out=Path('skytest')
icon=Image.new('RGBA',(1024,1024))
d=ImageDraw.Draw(icon)
d.rounded_rectangle((42,42,982,982),214,'#152f50')
d.ellipse((95,361,935,870),'#ffbe34')
d.ellipse((151,410,878,810),'#18b9b2')
for x,k in [(347,-1),(677,1)]:
 d.ellipse((x-95,128,x+95,556),'#fff4dc')
 d.ellipse((x-45,185,x+45,443),'#ff9276')
d.rounded_rectangle((266,660,760,786),60,'#ef4627')
d.ellipse((198,345,826,730),'#fff9ee')
for x in [377,647]:d.ellipse((x-33,493,x+33,585),'#1a2342')
d.ellipse((477,565,547,612),'#ff7b72')
icon.save(out/'rabbit.ico',sizes=[(i,i) for i in [16,32,48,64,128,256]])
icon.save(out/'rabbit.icns')
pack=lambda *x:struct.pack('>'+len(x)*'I',*x)
fat=bytearray(pack(0xcafebabe,2)+bytes(40))
for i,arch in enumerate(['x86_64','aarch64']):
 b=(out/arch).read_bytes()
 magic,cpu,sub,kind=struct.unpack_from('<IIII',b)
 assert magic==0xfeedfacf and kind==2 and cpu==[0x1000007,0x100000c][i]
 fat+=bytes(-len(fat)%16384)
 fat[8+i*20:28+i*20]=pack(cpu,sub,len(fat),len(b),14)
 fat+=b
info=dict(CFBundleDevelopmentRegion='zh_CN',CFBundleDisplayName='跃环疾驰',CFBundleExecutable='Skyloop',CFBundleIdentifier='game.skyloop.runner',CFBundleName='Skyloop',CFBundlePackageType='APPL',CFBundleIconFile='rabbit.icns',CFBundleVersion='4',CFBundleShortVersionString='1.3',LSMinimumSystemVersion='13.0',NSHighResolutionCapable=True,NSPrincipalClass='NSApplication')
with zipfile.ZipFile('Skyloop-macOS-Universal.zip','w') as z:
 def write(name,b,mode=0o644):
  item=zipfile.ZipInfo('Skyloop.app/Contents/'+name)
  item.create_system=3
  item.external_attr=(0o100000|mode)<<16
  z.writestr(item,b,compress_type=8)
 write('MacOS/Skyloop',fat,0o755)
 write('Info.plist',plistlib.dumps(info))
 write('Resources/Skyloop.html',Path('Skyloop.html').read_bytes())
 write('Resources/rabbit.icns',(out/'rabbit.icns').read_bytes())

