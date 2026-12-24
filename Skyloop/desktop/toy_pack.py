"""Bilibili Toy 准入打包:生成可直接上传的 Skyloop-Toy.zip。

产物为标准 .zip,包根直接含 index.html 入口,全部文件在 Toy 后缀白名单内。
规则依据见仓库 TOY.md。

用法(在仓库根目录执行):
  python Skyloop/desktop/toy_pack.py            # 单文件版(默认,推荐)
  python Skyloop/desktop/toy_pack.py --multi    # 多文件版
"""
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'Skyloop'
OUT = ROOT / 'Skyloop-Toy.zip'

# Toy 平台静态资源后缀白名单(非白名单后缀会被平台自动过滤)
WHITELIST = {'.html', '.htm', '.css', '.js', '.json', '.wasm', '.webmanifest', '.map',
    '.txt', '.data', '.md', '.csv', '.tsv', '.xml', '.lrc', '.ini', '.pdf',
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico',
    '.woff2', '.woff', '.ttf', '.eot', '.otf',
    '.mp3', '.wav', '.ogg', '.m4a', '.mp4', '.webm', '.mov',
    '.atlas', '.ani', '.part', '.nani', '.unityweb', '.pck', '.sog', '.bin', '.dat',
    '.glb', '.hdr', '.cconb', '.skel', '.dbbin', '.resj', '.resjson', '.csf',
    '.mix', '.hva', '.vxl'}


JS_FILES = ('package/build/three.min.js', 'world.js', 'music.js', 'toy.js', 'game.js')


def toy_entry():
    """只给 Toy 包标记预览安全区;普通网页/独立运行版不改变。"""
    s = (SRC / 'index.html').read_text(encoding='utf-8-sig')
    return s.replace('<html lang', '<html data-toy-package lang', 1)


def single_members():
    """始终从当前源码构建,不复用可能过期的仓库根 index.html。"""
    s = toy_entry()
    lic = (SRC / 'package' / 'LICENSE').read_text(encoding='utf-8')
    for name in JS_FILES:
        code = (SRC / name).read_text(encoding='utf-8-sig')
        tag = '<script src="%s"></script>' % name
        if tag not in s:
            raise ValueError('缺少内联入口: ' + name)
        s = s.replace(tag, '<script>' + code.replace('</script>', r'<\/script>') + '</script>')
    s = s.replace('<html data-toy-package', '<!-- Three.js license\n' + lic + '-->\n<html data-toy-package', 1)
    return {'index.html': s.encode('utf8')}


def multi_members():
    """多文件版:保留相对路径,并包含 Toy SDK 适配层。"""
    files = {name: SRC / name for name in JS_FILES}
    files['LICENSE.txt'] = SRC / 'package' / 'LICENSE'
    return {'index.html': toy_entry().encode('utf8'),
            **{arc: p.read_bytes() for arc, p in files.items()}}


def build(members):
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        for arc, data in members.items():
            z.writestr(arc, data)


def verify():
    """逐条核对 Toy 准入硬性规则,返回违规列表。"""
    bad = []
    hosts = set()
    with zipfile.ZipFile(OUT) as z:
        names = [n for n in z.namelist() if not n.endswith('/')]
        if 'index.html' not in names:
            bad.append('包根目录缺少 index.html 入口')
        if 'index.html' in names:
            entry = z.read('index.html').decode('utf8')
            if not re.search(r'<html\s+data-toy-package(?:\s|>)', entry):
                bad.append('Toy 预览安全区标记缺失')
            for name in JS_FILES:
                src = '<script src="%s"></script>' % name
                if src in entry and name not in names:
                    bad.append('入口引用的 JS 缺失: ' + name)
            if '<script src="toy.js"></script>' not in entry and 'const toySync=' not in entry:
                bad.append('Toy SDK 适配层缺失')
        if len(names) > 2000:
            bad.append('文件数 %d 超过 Toy 建议上限 2000' % len(names))
        for n in names:
            if not n.lower().endswith(tuple(WHITELIST)):
                bad.append('非白名单后缀: %s' % n)
        for n in names:
            if not n.endswith(('.html', '.htm', '.css', '.js')):
                continue
            text = z.read(n).decode('utf8', 'replace')
            # 站点根路径引用(线上挂 /toy/<slug>/ 子目录,会 404 白屏)
            for m in re.finditer(r'''(?:\b(?:src|href)\s*=\s*|url\(\s*)["']?/(?!/)[^"'\s)]+''', text):
                bad.append('%s: 站点根路径引用 %s' % (n, m.group(0)[:60]))
            # 站外跳转
            for m in re.finditer(r'window\.open|target\s*=\s*["\']_blank', text):
                bad.append('%s: 站外跳转 %s' % (n, m.group(0)))
            hosts |= set(re.findall(r'https?://([A-Za-z0-9.-]+)', text))
    return bad, len(names), hosts


def main():
    members = multi_members() if '--multi' in sys.argv else single_members()
    build(members)
    bad, count, hosts = verify()
    size = OUT.stat().st_size
    print('打包完成: %s' % OUT.name)
    print('  包内文件数: %d' % count)
    print('  包体积: %.1f KB' % (size / 1024))
    for arc in members:
        print('  + %s' % arc)
    if hosts:
        print('  文本中出现的外部域名(需人工确认非实际请求):')
        for h in sorted(hosts):
            print('    - %s' % h)
    if bad:
        print('\n[不合规] 发现 %d 处:' % len(bad))
        for b in bad:
            print('  ! %s' % b)
        sys.exit(1)
    print('\n[合规] 通过 Toy 准入自检:入口/白名单/相对路径/无站外跳转/文件数')


if __name__ == '__main__':
    main()
