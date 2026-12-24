// toy.js — Bilibili Toy SDK 适配层(云存档 + 排行榜)
// 设计:所有 SDK 调用集中在 sdkCall 一处;非 Toy 环境(GitHub Pages/本地)自动降级为纯本地行为。
// 规范依据:仓库 TOY.md 第 4 节 —— isSupport 能力检测、节流防抖、error.code===307044 指数退避。
const toySync=(()=>{
 const KEY='skyloop-save-v1'
 const has=()=>typeof window!=='undefined'&&window.toy
 const supported=m=>{const s=has();return !!(s&&typeof s.isSupport==='function'&&s.isSupport(m))}
 const state={env:'off',fail:false,syncing:false}

 // —— Toy SDK 签名适配点(实测签名不符时只改这里) ——
 // 手册只给出能力名 setCloudStorage / submitScore,未给签名;按 Promise 风格对接。
 function sdkCall(method,args){
  const s=has()
  try{
   const r=s[method](...args)
   return r&&typeof r.then==='function'?r:Promise.resolve(r)
  }catch(e){return Promise.reject(e)}
 }
 const cloudSet=v=>sdkCall('setCloudStorage',[KEY,v])
 const cloudGet=()=>sdkCall('getCloudStorage',[KEY])
 const submit=n=>sdkCall('submitScore',[n])

 // —— 合并策略:两台设备的成绩取并集去重,按总分排序留前 10 ——
 const byScore=(a,b)=>b.total-a.total||b.level-a.level||b.chain-a.chain
 function mergeRuns(local,cloud){
  const seen=new Set(),out=[]
  for(const r of [...cloud,...local].sort((a,b)=>(b.ts||0)-(a.ts||0))){
   if(!r||typeof r.name!=='string'||![r.total,r.level,r.chain].every(Number.isSafeInteger))continue
   const k=[r.name,r.total,r.level,r.chain,r.ts||0].join('|')
   if(!seen.has(k)){seen.add(k);out.push(r)}
  }
  out.sort(byScore);out.length=Math.min(10,out.length)
  return out
 }

 // —— 发送队列:节流合并 + 指数退避(307044 及其他失败) ——
 let dirty=false,scoreQueued=null,retries=0,timer=0
 let env=null,onMerge=null
 const BACKOFF=[1000,2000,4000],SLOW=30000
 function later(ms){clearTimeout(timer);timer=setTimeout(flush,ms)}
 function queueSave(){ // 防抖:昵称连打、连开一局只发最后一次
  dirty=true
  if(state.env==='toy'&&!state.syncing)later(1500)
 }
 function flush(){
  clearTimeout(timer)
  if(state.env!=='toy'||(!dirty&&scoreQueued===null))return
  state.syncing=true;onMerge&&onMerge(null) // null=同步开始;对象=云端合并结果;undefined=同步结束
  const jobs=[]
  if(dirty)jobs.push(cloudGet().then(remote=>{ // 读改写,避免覆盖其他设备的成绩
   let local={}
   try{local=JSON.parse(localStorage.getItem('skyloop-runs-v1')||'{}')}catch{}
   const merged={
    name:remote&&remote.ts>+(local.ts||0)?remote.name:(local.name||'小兔'),
    runs:mergeRuns(local.runs||[],remote&&Array.isArray(remote.runs)?remote.runs:[]),
    ts:Date.now(),
   }
   try{localStorage.setItem('skyloop-runs-v1',JSON.stringify({name:merged.name,runs:merged.runs}))}catch{}
   onMerge&&onMerge(merged)
   return cloudSet({name:merged.name,runs:merged.runs,ts:merged.ts})
  }))
  if(scoreQueued!==null){const n=scoreQueued;scoreQueued=null;jobs.push(submit(n))}
  Promise.all(jobs).then(()=>{
   dirty=false;retries=0;state.syncing=false;state.fail=false;onMerge&&onMerge()
  }).catch(err=>{
   state.syncing=false;state.fail=true;onMerge&&onMerge()
   const wait=retries<BACKOFF.length?BACKOFF[retries++]:SLOW
   if(err&&err.code===307044)later(wait) // 频控:退避重试
   else if(retries<=BACKOFF.length)later(wait) // 其他错误:有限重试,超限后停止等待下次操作触发
   else{dirty=false;scoreQueued=null;retries=0}
  })
 }

 function init(onMerged){
  onMerge=onMerged
  const s=has()
  if(!s||typeof s.isSupport!=='function'){state.env='off';return} // 非 Toy 环境:纯本地
  state.env='toy'
  if(supported('setCloudStorage')){dirty=true;later(400)} // 开局拉取云端并合并
 }
 function recordRun(entry){ // 局末:本地已存,这里只管云端
  if(state.env!=='toy')return
  queueSave()
  if(supported('submitScore')){scoreQueued=entry.total;later(800)}
 }
 function note(){ // boardNote 文案
  if(state.env!=='toy'||!supported('setCloudStorage'))return'保存在当前浏览器 · 按累计积分取前 10 名'
  if(state.syncing)return'云端同步中…'
  if(state.fail)return'云端暂时无法同步 · 本机已保存，稍后自动重试'
  return'云端同步已开启 · 按累计积分取前 10 名'
 }
 return{init,recordRun,queueSave,note,get env(){return state.env},get syncing(){return state.syncing},get fail(){return state.fail}}
})()
