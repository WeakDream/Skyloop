// toy.js — Bilibili Toy SDK 适配层(排行榜上报 + App 内安全区适配)
// Toy 提供排行榜数据能力；游戏内自行展示总榜和我的排名，局末提交、按需读取、不轮询。
// 非平台环境(GitHub Pages/本地)env='off':window.toy 不存在,本机排行榜与 CSS 安全区照常。
// 签名依据:官方 SDK 文档(toy-js-sdk-abilities.md, 2026-12-23)——
//   submitScore({board?, score, scoreNote?}) → Promise<{score}>,score 为绝对分、服务端只留历史最高;
//   getContainerState()/onContainerChange(fn) → safeArea{top,right,bottom,left}(CSS px),仅 B站 App 内;
//   限流错误 error.code===307044,按指数退避重试,不写死阈值。
const toySync=(()=>{
 const has=()=>typeof window!=='undefined'&&window.toy
 const state={env:'off',board:false,fail:false,syncing:false,status:'idle'}
 let onChange=()=>{},probeSDK=null,probe=null
 function notify(){onChange({platformBoard:state.board,status:state.status})}
 function setStatus(value){state.status=value;notify()}
 function checkSupport(){
  const s=has()
  if(!s||typeof s.isSupport!=='function'||typeof s.submitScore!=='function'){
   state.env='off';state.board=false;notify();return Promise.resolve(false)
  }
  state.env='toy'
  if(probe&&probeSDK===s)return probe
  probeSDK=s
  // SDK isSupport 返回 Promise<boolean>，必须等待实际结果而非判断 Promise 本身。
  probe=Promise.resolve().then(()=>s.isSupport('submitScore')).then(ok=>{
   if(probeSDK!==s)return false
   state.board=ok===true
   notify()
   return state.board
  }).catch(()=>{
   if(probeSDK===s){probe=null;state.board=false;notify()}
   return false
  })
  return probe
 }
 // SDK 官方对象签名，单榜使用 board=1。
 // 总榜与上报同榜位。排行榜游客可读，本人排名需登录；不请求头像或额外身份资料。
 const RANK_BOARD=1,RANK_PERIOD='all',RANK_LIMIT=10
 let rankCache=null,rankInFlight=null,rankEpoch=0
 function rankFailure(error){
  if(Number(error?.code)===307044)return {status:'busy'}
  if(error?.type==='not_logged_in')return {status:'login'}
  if(error?.type==='user_denied')return {status:'denied'}
  if(error?.type==='unsupported')return {status:'unsupported'}
  return {status:'error'}
 }
 async function readRankMethod(method,params,interpret){
  const sdk=has()
  if(!sdk||typeof sdk.isSupport!=='function'||typeof sdk[method]!=='function')return {status:'unsupported'}
  try{
   if(await sdk.isSupport(method)!==true)return {status:'unsupported'}
   return {status:'ok',value:interpret(await sdk[method](params))}
  }catch(error){return rankFailure(error)}
 }
 function rankRows(value){
  if(!Array.isArray(value))throw new Error('Unexpected rank response')
  return value.slice(0,RANK_LIMIT).map(row=>{
   if(!row||!Number.isSafeInteger(row.rank)||row.rank<1||!Number.isSafeInteger(row.score))throw new Error('Invalid rank row')
   return {rank:row.rank,score:row.score,nickname:typeof row.nickname==='string'&&row.nickname.trim()?row.nickname:'匿名玩家'}
  })
 }
 function ownRank(value){
  if(!value||typeof value.ranked!=='boolean')throw new Error('Unexpected personal rank response')
  if(!value.ranked)return {ranked:false}
  if(!Number.isSafeInteger(value.rank)||value.rank<1||!Number.isSafeInteger(value.score))throw new Error('Invalid personal rank')
  return {ranked:true,rank:value.rank,score:value.score}
 }
 function loadLeaderboard(refresh=false){
  // 官方榜单有数秒缓存。打开时复用结果，手动刷新也避免在缓存期内密集重复请求。
  if(rankInFlight)return rankInFlight
  if(rankCache&&(rankCache.epoch===rankEpoch&&!refresh||Date.now()-rankCache.fetchedAt<3500))
   return Promise.resolve({...rankCache,cached:true,stale:rankCache.epoch!==rankEpoch})
  const epoch=rankEpoch
  rankInFlight=(async()=>{
   const params={board:RANK_BOARD,period:RANK_PERIOD}
   const list=await readRankMethod('getRankList',{...params,limit:RANK_LIMIT},rankRows)
   // 独立读取本人排名；游客不能查询本人排名也不影响公开总榜展示。
   const mine=list.status==='busy'?{status:'busy'}:await readRankMethod('getMyRank',params,ownRank)
   rankCache={list,mine,fetchedAt:Date.now(),epoch}
   return {...rankCache,cached:false,stale:epoch!==rankEpoch}
  })().finally(()=>{rankInFlight=null})
  return rankInFlight
 }
 function submit(n){
  const s=has()
  if(!state.board||!s||typeof s.submitScore!=='function')return Promise.reject(new Error('toy.submitScore unavailable'))
  try{return Promise.resolve(s.submitScore({board:RANK_BOARD,score:n}))}
  catch(e){return Promise.reject(e)}
 }
 // 局末防抖上报；只维护待上报的最高分，避免多局成绩相互覆盖。
 let pending=null,reportedBest=-Infinity,retries=0,timer=0,backingOff=false
 const BACKOFF=[1000,2000,4000]
 function later(ms,backoff=false){
  if(timer)clearTimeout(timer)
  backingOff=backoff
  timer=setTimeout(()=>{timer=0;backingOff=false;flush()},ms)
 }
 function queue(n){pending=pending===null?n:Math.max(pending,n)}
 function flush(){
  if(!state.board||state.syncing||pending===null)return
  const n=pending
  pending=null
  if(n<=reportedBest){setStatus('unchanged');return}
  state.syncing=true;state.fail=false;setStatus('syncing')
  submit(n).then(result=>{
   reportedBest=Math.max(reportedBest,n,Number.isFinite(result?.score)?result.score:-Infinity)
   rankEpoch++ // 新成绩提交后标记读取缓存过期，但不自动轮询。
   state.syncing=false;state.fail=false;retries=0
   if(pending!==null&&pending>reportedBest){setStatus('queued');later(800)}
   else{pending=null;setStatus('success')}
  }).catch(err=>{
   state.syncing=false;state.fail=true
   queue(n) // 保留失败的最高分，不能覆盖提交过程中产生的更高分
   if(Number(err?.code)===307044&&retries<BACKOFF.length){
    setStatus('retry');later(BACKOFF[retries++],true)
   }else{
    retries=0;setStatus('failed') // 不反复弹窗或轮询，等待下次真实结算
   }
  })
 }
 function init(change){
  if(typeof change==='function')onChange=change
  checkSupport()
 }
 function recordRun(entry){
  const n=entry?.total
  if(!Number.isSafeInteger(n)||n<0)return
  checkSupport().then(ok=>{
   if(!ok)return
   if(n<=reportedBest&&pending===null&&!state.syncing){setStatus('unchanged');return}
   if(n>reportedBest)queue(n)
   if(pending!==null&&!state.syncing&&!backingOff){setStatus('queued');later(800)}
  })
 }
 function queueSave(){} // 保留兼容接口；不接云存档。
 function note(){return'保存在当前浏览器 · 按累计积分取前 10 名'}
 return{init,recordRun,queueSave,note,loadLeaderboard,
  get env(){return state.env},get platformBoard(){return state.board},
  get syncing(){return state.syncing},get fail(){return state.fail},get status(){return state.status}}
})()

// —— App 内安全区适配(官方规范:真实设备以 SDK safeArea 为准) ——
// Toy 上传包在 SDK 未就绪/后台 Web 预览中先使用 CSS 默认安全区,普通网页不引入这组默认值。
;(()=>{
 const fields={top:'--safe-t',bottom:'--safe-b',left:'--safe-l',right:'--safe-r'}
 let revision=0
 function apply(state){
  const area=state&&state.safeArea
  if(!area)return false
  const root=document.documentElement
  let applied=false
  for(const [key,variable] of Object.entries(fields)){
   const n=area[key]
   if(Number.isFinite(n)&&n>=0){
    root.style.setProperty(variable,n+'px')
    applied=true
   }
  }
  if(applied)root.setAttribute('data-toy-safe-source','sdk')
  return applied
 }
 async function supports(s,method){
  if(typeof s[method]!=='function')return false
  try{return await s.isSupport(method)===true}catch(e){return false}
 }
 async function listen(s){
  if(!await supports(s,'onContainerChange'))return
  try{s.onContainerChange(state=>{if(apply(state))revision++})}catch(e){}
 }
 async function read(s){
  if(!await supports(s,'getContainerState'))return
  const before=revision
  try{
   const state=await s.getContainerState()
   if(before===revision)apply(state) // 已收到更新的容器通知时,不被较旧快照覆盖
  }catch(e){}
 }
 function boot(tries){
  const s=typeof window!=='undefined'&&window.toy
  if(s&&typeof s.isSupport==='function'){
   // 独立探测与捕获异常,任一能力缺失不拦截另一条安全区读取路径。
   listen(s);read(s);return
  }
  if(tries>0)setTimeout(()=>boot(tries-1),200)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>boot(25))
 else boot(25)
})()
