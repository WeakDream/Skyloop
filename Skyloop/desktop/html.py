from pathlib import Path
p=Path('Skyloop/index.html')
s=p.read_text(encoding='utf-8-sig')
for name in ('package/build/three.min.js','world.js','home.js','toy.js','music.js','game.js','return.js'):
 src=Path('Skyloop',name).read_text(encoding='utf-8-sig')
 s=s.replace('<script src="'+name+'"></script>','<script>'+src.replace('</script>',r'<\/script>')+'</script>')
s=s.replace('<html lang','<!-- Three.js license\n'+Path('Skyloop/package/LICENSE').read_text()+'-->\n<html lang')
Path('Skyloop.html').write_text(s,encoding='utf8')
Path('index.html').write_text(s,encoding='utf8')
