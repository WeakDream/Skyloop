// Node-only mocked Bilibili SDK tests; never calls the live platform.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'..','Skyloop','toy.js'),'utf8')
const rankCode=source.slice(0,source.indexOf('// —— App 内安全区适配'))
const tick=()=>new Promise(r=>setImmediate(r))
async function setup(toy){
 const window={toy};let now=10000,timerId=0;const timers=new Map()
 const ctx=vm.createContext({window,Date:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id)})
 vm.runInContext(rankCode+'\n;globalThis.subject=toySync',ctx)
 const api=ctx.subject;api.init(()=>{});await tick()
 return {api,window,advance:ms=>now+=ms,async record(n){api.recordRun({total:n});await tick()},async fire(ms){const [id,t]=timers.entries().next().value;assert.equal(t.ms,ms);timers.delete(id);t.fn();await tick()}}
}
const clean=x=>JSON.parse(JSON.stringify(x))
const list=[{rank:1,score:900,nickname:'玩家甲',avatar:'//ignored'},{rank:2,score:0,nickname:'玩家乙'}]
;(async()=>{
 let calls=[]
 const sdk={isSupport:()=>Promise.resolve(true),submitScore:({score})=>Promise.resolve({score}),
  getRankList:args=>{calls.push(['list',clean(args)]);return Promise.resolve(list)},
  getMyRank:args=>{calls.push(['my',clean(args)]);return Promise.resolve({ranked:true,rank:2,score:0})}}
 let h=await setup(sdk)
 assert.deepEqual(calls,[],'no rank read at boot')
 let r=await h.api.loadLeaderboard()
 assert.deepEqual(calls,[['list',{board:1,period:'all',limit:10}],['my',{board:1,period:'all'}]])
 assert.deepEqual(clean(r.list.value),[{rank:1,score:900,nickname:'玩家甲'},{rank:2,score:0,nickname:'玩家乙'}])
 assert.deepEqual(clean(r.mine.value),{ranked:true,rank:2,score:0})
 console.log('PASS official exact arguments, SDK array, 0 is a ranked score; no boot reads')

 await h.api.loadLeaderboard();await h.api.loadLeaderboard(true);assert.equal(calls.length,2)
 h.advance(4000);await h.api.loadLeaderboard(true);assert.equal(calls.length,4)
 console.log('PASS cache reuse and manual refresh after server cache window')

 await h.record(1010);await h.fire(800)
 r=await h.api.loadLeaderboard();assert.equal(r.cached,true);assert.equal(r.stale,true)
 h.advance(4000);r=await h.api.loadLeaderboard();assert.equal(r.cached,false);assert.equal(r.stale,false);assert.equal(calls.length,6)
 console.log('PASS score submission invalidates prior rank snapshot without polling')

 h=await setup({...sdk,getMyRank:()=>Promise.reject({type:'not_logged_in'})})
 r=await h.api.loadLeaderboard()
 assert.equal(r.list.status,'ok');assert.equal(r.mine.status,'login')
 console.log('PASS guest can still read public leaderboard')

 h=await setup({...sdk,isSupport:m=>Promise.resolve(m!=='getRankList')})
 r=await h.api.loadLeaderboard()
 assert.equal(r.list.status,'unsupported');assert.equal(r.mine.status,'ok')
 console.log('PASS separate capability checks; my rank remains usable')

 h=await setup(undefined);r=await h.api.loadLeaderboard()
 assert.equal(r.list.status,'unsupported');assert.equal(r.mine.status,'unsupported')
 console.log('PASS no SDK shows unsupported instead of invented platform data')

 let ownCalls=0
 h=await setup({...sdk,getRankList:()=>Promise.reject({code:307044,type:'http_error'}),getMyRank:()=>{ownCalls++;return Promise.resolve({ranked:false,rank:0,score:0})}})
 r=await h.api.loadLeaderboard()
 assert.equal(r.list.status,'busy');assert.equal(r.mine.status,'busy');assert.equal(ownCalls,0)
 console.log('PASS rate-limited read does not send another request immediately')

 h=await setup({...sdk,getRankList:()=>Promise.resolve({bad:true}),getMyRank:()=>Promise.resolve({ranked:false,rank:0,score:0})})
 r=await h.api.loadLeaderboard()
 assert.equal(r.list.status,'error');assert.deepEqual(clean(r.mine.value),{ranked:false})
 console.log('PASS malformed list is not reported as an empty rank; ranked=false explicit')

 let done,readCount=0
 h=await setup({...sdk,getRankList:()=>{readCount++;return new Promise(r=>done=r)}})
 const one=h.api.loadLeaderboard(),two=h.api.loadLeaderboard(true)
 await tick();assert.equal(readCount,1);assert.equal(one,two);done([]);r=await one
 assert.deepEqual(clean(r.list.value),[]);console.log('PASS concurrent refresh share one request and legitimate empty list')
})().catch(e=>{console.error(e);process.exitCode=1})
