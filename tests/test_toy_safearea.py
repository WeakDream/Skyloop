"""Browser regressions for the Toy ZIP. Run after toy_pack.py (requires Playwright)."""
from pathlib import Path
import zipfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WITH_SDK = """
const state = {safeArea:{top:55,bottom:32,left:12,right:15}};
window.toy = {
  isSupport: m => Promise.resolve(true),
  onContainerChange: fn => { window.containerListener=fn; fn(state); return ()=>{}; },
  getContainerState: () => Promise.resolve(state)
};
"""
UNSUPPORTED = """
window.calledContainerMethods = [];
window.toy = {
  isSupport: m => Promise.resolve(false),
  getContainerState: () => { calledContainerMethods.push('get'); throw Error('unsupported'); },
  onContainerChange: () => { calledContainerMethods.push('listen'); throw Error('unsupported'); }
};
"""
LISTEN_FAILURE = """
window.toy = {
  isSupport: m => true,
  onContainerChange: () => {throw Error('listener unavailable');},
  getContainerState: () => ({safeArea:{top:72,bottom:42,left:0,right:0}})
};
"""
STALE_READ = """
window.toy = {
  isSupport: m => Promise.resolve(true),
  onContainerChange: fn => {window.containerListener=fn; fn({safeArea:{top:52,bottom:22,left:0,right:0}}); return ()=>{};},
  getContainerState: () => new Promise(resolve=>{window.resolveContainerRead=resolve;})
};
"""


def layout(page):
    return page.evaluate("""() => {
      const h=document.querySelector('header').getBoundingClientRect();
      const f=document.querySelector('footer').getBoundingClientRect();
      const boss=document.querySelector('.boss').getBoundingClientRect();
      return {top:h.top,bottom:innerHeight-f.bottom,left:h.left,right:innerWidth-h.right,
              boss:boss.top,width:innerWidth,height:innerHeight};
    }""")


def near(actual, expected, name):
    assert abs(actual-expected)<1, f'{name}: got {actual}, expected {expected}'


def run():
    with zipfile.ZipFile(ROOT/'Skyloop-Toy.zip') as z:
        assert z.namelist() == ['index.html']
        assert z.testzip() is None
        html=z.read('index.html').decode()
    assert '<html data-toy-package lang=' in html
    ordinary=(ROOT/'index.html').read_text()
    assert '<html data-toy-package lang=' not in ordinary

    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,
                                 args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])

        def open_page(sdk, width=375, height=812, source=html):
            page=browser.new_page(viewport={'width':width,'height':height})
            page.route('**/*', lambda route: (
                route.fulfill(status=200, content_type='text/html', body=source)
                if route.request.url=='https://skyloop.test/index.html' else
                route.fulfill(status=200, content_type='application/javascript',body=sdk)
                if sdk is not None and route.request.url.startswith('https://s1.hdslb.com/')
                else route.abort()))
            page.goto('https://skyloop.test/index.html', wait_until='domcontentloaded')
            page.wait_for_selector('header')
            return page

        page=open_page(None)
        v=layout(page)
        near(v['top'],100,'portrait preview top')
        near(v['bottom'],70,'portrait preview footer')
        assert v['boss']>=100
        print('PASS: 无 SDK 手机预览，HUD 顶边',v['top'],'px，底边',v['bottom'],'px')
        page.close()

        page=open_page(UNSUPPORTED)
        near(layout(page)['top'],100,'unsupported preview')
        assert page.evaluate('calledContainerMethods.length')==0
        print('PASS: SDK unsupported 保留预览安全区且不调用容器能力')
        page.close()

        page=open_page(WITH_SDK)
        page.wait_for_selector('html[data-toy-safe-source="sdk"]')
        v=layout(page)
        near(v['top'],61,'SDK top')
        near(v['bottom'],38,'SDK bottom')
        near(v['left'],12,'SDK left')
        near(v['right'],15,'SDK right')
        page.evaluate('containerListener({safeArea:{top:0,bottom:0,left:0,right:0}})')
        v=layout(page)
        near(v['top'],812*.02,'SDK zero top')
        near(v['bottom'],12,'SDK zero bottom')
        page.evaluate('containerListener({safeArea:{top:103,bottom:76,left:9,right:11}})')
        v=layout(page)
        near(v['top'],109,'SDK change top')
        near(v['bottom'],82,'SDK change bottom')
        print('PASS: SDK 真实四边安全区（含 0）覆盖兜底，动态变化生效')
        page.close()

        page=open_page(LISTEN_FAILURE)
        page.wait_for_selector('html[data-toy-safe-source="sdk"]')
        near(layout(page)['top'],78,'read survives listener error')
        near(layout(page)['bottom'],48,'read survives listener error bottom')
        print('PASS: 订阅同步抛错仍可独立获取安全区，兼容同步能力判断')
        page.close()

        page=open_page(STALE_READ)
        page.wait_for_function('typeof resolveContainerRead==="function"')
        page.evaluate('''() => {
            containerListener({safeArea:{top:91,bottom:50,left:0,right:0}});
            resolveContainerRead({safeArea:{top:35,bottom:15,left:0,right:0}});
        }''')
        near(layout(page)['top'],97,'new notification must not be overwritten')
        near(layout(page)['bottom'],56,'new notification bottom')
        print('PASS: 较旧快照不覆盖较新的容器通知')
        page.close()

        page=open_page(None,width=375,height=429)
        near(layout(page)['top'],429*.02,'half portrait top')
        near(layout(page)['bottom'],12,'half portrait bottom')
        boxes=page.evaluate("""() => {
          const box=s=>document.querySelector(s).getBoundingClientRect();
          return {audio:box('#audio').width,total:parseFloat(getComputedStyle(document.querySelector('#totalScore')).fontSize),
                  stageRight:box('.stage').right,toolsLeft:box('.tools').left,bossTop:box('.boss').top,
                  headerBottom:box('header').bottom,boardRight:box('#openBoard').right,modesLeft:box('#modes').left};
        }""")
        near(boxes['audio'],19,'half touch button at 50%')
        near(boxes['total'],18,'half total font')
        assert boxes['stageRight']+1 <= boxes['toolsLeft']
        assert boxes['bossTop'] >= boxes['headerBottom']+2
        assert boxes['boardRight']+2 <= boxes['modesLeft']
        print('PASS: 半屏顶部和底部原生栏已在游戏视口之外')
        page.close()

        page=open_page(WITH_SDK,width=375,height=429)
        page.wait_for_selector('html[data-toy-safe-source="sdk"]')
        near(layout(page)['top'],61,'half preview still honors SDK top')
        near(layout(page)['bottom'],38,'half preview still honors SDK bottom')
        print('PASS: 半屏识别不覆盖真实 SDK 安全区')
        page.close()

        page=open_page(None,width=844,height=390)
        near(layout(page)['top'],54,'landscape top')
        near(layout(page)['bottom'],54,'landscape bottom')
        print('PASS: 矮横屏预览留白')
        page.close()

        page=open_page(None,source=ordinary)
        near(layout(page)['top'],812*.02,'ordinary site top remains unchanged')
        near(layout(page)['bottom'],12,'ordinary site bottom remains unchanged')
        print('PASS: 普通网页不使用 Toy 预览兜底')
        page.close()

        browser.close()


if __name__=='__main__':
    run()
