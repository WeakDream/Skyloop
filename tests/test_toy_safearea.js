// Run: node tests/test_toy_safearea.js (no dependencies, no external requests)
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const source=fs.readFileSync(path.join(root,'Skyloop','toy.js'),'utf8')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const area=(top,bottom,left=0,right=0)=>({safeArea:{top,bottom,left,right}})
async function start(sdk){
 const props={},attrs={},timers=[]
 const window={toy:sdk}
 const document={readyState:'complete',documentElement:{
  style:{setProperty:(k,v)=>props[k]=v},setAttribute:(k,v)=>attrs[k]=v
 }}
 vm.runInNewContext(source,{window,document,setTimeout:fn=>timers.push(fn),clearTimeout:()=>{}})
 await tick()
 return {props,attrs,timers,window}
}
function equalInsets(result,top,bottom,left=0,right=0){
 assert.deepEqual(result.props,{
  '--safe-t':top+'px','--safe-b':bottom+'px','--safe-l':left+'px','--safe-r':right+'px'
 })
 assert.equal(result.attrs['data-toy-safe-source'],'sdk')
}
;(async()=>{
 let r=await start(undefined)
 assert.deepEqual(r.props,{})
 assert.equal(r.timers.length,1)
 r.window.toy={isSupport:()=>true,getContainerState:()=>area(48,22)}
 r.timers.shift()()
 await tick()
 equalInsets(r,48,22)
 console.log('PASS: SDK 晚注入，原 CSS 兜底保留直至有效值到达')

 let calls=0
 r=await start({isSupport:()=>Promise.resolve(false),
   onContainerChange:()=>{calls++},getContainerState:()=>{calls++}})
 assert.equal(calls,0);assert.deepEqual(r.props,{})
 console.log('PASS: Web SDK 能力不支持，不调用容器能力，不清空 CSS 兜底')

 let listener
 r=await start({isSupport:()=>Promise.resolve(true),
   onContainerChange:fn=>{listener=fn;fn(area(55,32,12,15));return()=>{}},
   getContainerState:()=>Promise.resolve(area(55,32,12,15))})
 equalInsets(r,55,32,12,15)
 listener(area(0,0));equalInsets(r,0,0)
 listener(area(103,76,9,11));equalInsets(r,103,76,9,11)
 listener({safeArea:{top:NaN,bottom:-1}})
 equalInsets(r,103,76,9,11)
 console.log('PASS: SDK 四边真实值、真实零值、变化事件和无效值')

 r=await start({isSupport:()=>true,onContainerChange:()=>{throw new Error('unsupported')},
   getContainerState:()=>area(72,42)})
 equalInsets(r,72,42)
 console.log('PASS: 订阅抛错时读取路径仍正常，并兼容同步能力结果')

 r=await start({isSupport:m=>m==='onContainerChange',
   onContainerChange:fn=>{fn(area(64,24));return()=>{}},
   getContainerState:()=>{throw new Error('must not call')}})
 equalInsets(r,64,24)
 console.log('PASS: 仅支持订阅时也能读取安全区')

 let resolveRead
 r=await start({isSupport:()=>true,
   onContainerChange:fn=>{listener=fn;fn(area(52,22));return()=>{}},
   getContainerState:()=>new Promise(resolve=>resolveRead=resolve)})
 listener(area(91,50));resolveRead(area(35,15));await tick();equalInsets(r,91,50)
 console.log('PASS: 新的容器通知不会被晚返回的旧快照覆盖')

 r=await start({isSupport:()=>true,onContainerChange:()=>{throw new Error('unavailable')},
   getContainerState:()=>Promise.reject(new Error('unavailable'))})
 assert.deepEqual(r.props,{})
 console.log('PASS: SDK 两条路径均不可用时保留 CSS 默认值')
})().catch(e=>{console.error(e);process.exitCode=1})
