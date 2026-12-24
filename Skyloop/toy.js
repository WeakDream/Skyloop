// toy.js — Bilibili Toy SDK 适配层(排行榜上报)
// 平台自带排行榜 UI:游戏内只负责 submitScore 上报,不自带榜单界面。
// 非平台环境(GitHub Pages/本地)env='off',游戏内本机排行榜照常使用。
// 规范依据:仓库 TOY.md —— isSupport 能力检测、防抖、error.code===307044 指数退避。
const toySync=(()=>{
 const has=()=>typeof window!=='undefined'&&window.toy
 const supported=m=>{const s=has();return !!(s&&typeof s.isSupport==='function'&&s.isSupport(m))}
 const state={env:'off',fail:false,syncing:false}
 // —— Toy SDK 签名适配点(实测签名不符时只改这里) ——
 function sdkCall(method,args){
  const s=has()
  try{const r=s[method](...args);return r&&typeof r.then==='function'?r:Promise.resolve(r)}
  catch(e){return Promise.reject(e)}
 }
 const submit=n=>sdkCall('submitScore',[n])
 // 自由文本输入安全检测(平台准入要求):昵称等自由文本在读取/保存前必须过审。
 // 放行条件按平台规范:status==='ok' && passed===true;检测不可用时不放行,回退默认昵称。
 async function safeText(text,scene){
  const s=has()
  if(!s||typeof s.checkInputSafety!=='function')return false
  try{
   const r=await sdkCall('checkInputSafety',[{text,scene}])
   return !!(r&&r.status==='ok'&&r.passed===true)
  }catch{return false}
 }
 // —— 上报队列:防抖合并 + 指数退避(307044 频控等) ——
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
   if(retries<BACKOFF.length)later(BACKOFF[retries++])
   // 退避耗尽:保留待上报分数,下次局末触发时再试
  })
 }
 function init(){
  const s=has()
  state.env=s&&typeof s.isSupport==='function'?'toy':'off'
 }
 function recordRun(entry){ // 局末上报总分;排行榜展示由平台承担
  if(state.env!=='toy'||!supported('submitScore'))return
  scoreQueued=entry.total
  if(!state.syncing)later(800)
 }
 function queueSave(){} // 兼容旧调用点:本机数据(昵称/成绩)不上云
 function note(){return'保存在当前浏览器 · 按累计积分取前 10 名'}
 return{init,recordRun,queueSave,note,safeText,
  get env(){return state.env},
  get platformBoard(){return state.env==='toy'&&supported('submitScore')}, // 平台带榜单时游戏内隐藏本机榜
  get syncing(){return state.syncing},get fail(){return state.fail}}
})()
