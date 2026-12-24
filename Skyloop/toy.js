// toy.js — Bilibili Toy SDK 适配层(排行榜上报 + App 内安全区适配)
// 平台自带排行榜 UI:游戏内只负责局末 submitScore 上报一次,不自带榜单界面、不轮询。
// 非平台环境(GitHub Pages/本地)env='off':window.toy 不存在,本机排行榜与 CSS 安全区照常。
// 签名依据:官方 SDK 文档(toy-js-sdk-abilities.md, 2026-12-23)——
//   submitScore({board?, score, scoreNote?}) → Promise<{score}>,score 为绝对分、服务端只留历史最高;
//   getContainerState()/onContainerChange(fn) → safeArea{top,right,bottom,left}(CSS px),仅 B站 App 内;
//   限流错误 error.code===307044,按指数退避重试,不写死阈值。
const toySync=(()=>{
 const has=()=>typeof window!=='undefined'&&window.toy
 const supported=m=>{const s=has();return !!(s&&typeof s.isSupport==='function'&&!!s.isSupport(m))}
 const state={env:'off',fail:false,syncing:false}
 // —— Toy SDK 签名适配点(后续文档变更只改这里) ——
 function sdkCall(method,args){
  const s=has()
  if(!s||typeof s[method]!=='function')return Promise.reject(new Error('toy.'+method+' unavailable'))
  try{const r=s[method](...args);return r&&typeof r.then==='function'?r:Promise.resolve(r)}
  catch(e){return Promise.reject(e)}
 }
 // submitScore 按官方签名传对象;board 1(单榜位可省略,显式传 1 便于以后扩榜)
 const submit=n=>sdkCall('submitScore',[{board:1,score:n}])
 // —— 上报队列:局末事件式提交 + 307044 指数退避(官方最佳实践:结算提交一次,勿轮询) ——
 let scoreQueued=null,retries=0,timer=0
 const BACKOFF=[1000,2000,4000]
 function later(ms){clearTimeout(timer);timer=setTimeout(flush,ms)}
 function flush(){
  clearTimeout(timer)
  if(state.env!=='toy'||scoreQueued===null)return
  state.syncing=true
  const n=scoreQueued
  submit(n).then(()=>{
   scoreQueued=null;retries=0;state.syncing=false;state.fail=false
  }).catch(err=>{
   state.syncing=false;state.fail=true
   if(err&&(err.code===307044||(err.type==='http_error'&&err.code===307044))){
    if(retries<BACKOFF.length)later(BACKOFF[retries++])
    else{scoreQueued=null;retries=0} // 退避耗尽:本次放弃,下次局末再报
   }else{scoreQueued=null;retries=0} // 未登录/参数等其他错误:不重试,下次局末自然再报
  })
 }
 function init(){
  const s=has()
  state.env=s&&typeof s.isSupport==='function'?'toy':'off'
 }
 function recordRun(entry){ // 局末上报总分;score 为绝对分,服务端只保留历史最高
  if(state.env!=='toy'||!supported('submitScore'))return
  scoreQueued=entry.total
  if(!state.syncing)later(800)
 }
 function queueSave(){} // 兼容旧调用点:本机数据(昵称/成绩)不上云
 function note(){return'保存在当前浏览器 · 按累计积分取前 10 名'}
 return{init,recordRun,queueSave,note,
  get env(){return state.env},
  get platformBoard(){return state.env==='toy'&&supported('submitScore')}, // 平台带榜单时游戏内隐藏本机榜
  get syncing(){return state.syncing},get fail(){return state.fail}}
})()

// —— App 内安全区适配(官方规范:不要用 env(safe-area-inset-*) 自估,直接读 SDK safeArea) ——
// 游戏页面全屏绘制,HUD 边距用 CSS 变量 --safe-t/--safe-b 承接;Web 端该变量为 0,CSS env() 兜底不变。
// SDK 脚本在 head 中先于 toy.js 加载(同步 script),但仍做就绪等待兜底,防止注入顺序变化导致漏配。
;(()=>{
 function apply(s){
  const r=document.documentElement.style
  r.setProperty('--safe-t',(s&&s.safeArea&&Number.isFinite(s.safeArea.top)?s.safeArea.top:0)+'px')
  r.setProperty('--safe-b',(s&&s.safeArea&&Number.isFinite(s.safeArea.bottom)?s.safeArea.bottom:0)+'px')
 }
 function start(){
  const s=typeof window!=='undefined'&&window.toy
  if(!s||typeof s.isSupport!=='function')return // 非平台环境:交给 CSS env()
  s.isSupport('getContainerState').then(ok=>{
   if(!ok)return
   // 先订阅再拉取:onContainerChange 首次回调即完整状态,拉取结果作冗余确认
   if(typeof s.onContainerChange==='function')s.onContainerChange(apply)
   if(typeof s.getContainerState==='function')s.getContainerState().then(apply).catch(()=>{})
  }).catch(()=>{})
 }
 function boot(tries){
  if(typeof window!=='undefined'&&window.toy&&typeof window.toy.isSupport==='function'){start();return}
  if(tries>0)setTimeout(()=>boot(tries-1),120) // SDK 未就绪:每 120ms 重查,最多 ~1.8s
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot(15))
 else boot(15)
})()
