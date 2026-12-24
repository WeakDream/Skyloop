// Run: node tests/test_toy_rank.js. No real leaderboard calls.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'..','Skyloop','toy.js'),'utf8')
const ranking=source.slice(0,source.indexOf('// —— App 内安全区适配'))
const turn=()=>new Promise(resolve=>setImmediate(resolve))
async function setup(toy){
 const events=[],timers=new Map(),window={toy};let timerId=0
 const ctx=vm.createContext({window,setTimeout:(fn,ms)=>{const id=++timerId;timers.set(id,{fn,ms});return id},clearTimeout:id=>timers.delete(id)})
 vm.runInContext(ranking+'\n;globalThis.subject=toySync',ctx)
 const api=ctx.subject
 api.init(s=>events.push([s.platformBoard,s.status]))
 await turn()
 async function record(n){api.recordRun({total:n});await turn()}
 async function fire(ms){
  assert.equal(timers.size,1,'expected one pending timer')
  const [id,t]=timers.entries().next().value
  assert.equal(t.ms,ms)
  timers.delete(id);t.fn();await turn()
 }
 return {api,events,timers,window,record,fire}
}
async function run(){
 let calls=[]
 let h=await setup({isSupport:()=>Promise.resolve(false),submitScore:x=>calls.push(x)})
 await h.record(125);assert.equal(h.api.platformBoard,false);assert.equal(h.timers.size,0);assert.equal(calls.length,0)
 console.log('PASS unsupported Promise false: preserve local board and do not submit')

 let resolveCapability
 h=await setup({isSupport:()=>new Promise(r=>resolveCapability=r),submitScore:x=>Promise.resolve({score:x.score})})
 assert.equal(h.api.platformBoard,false);resolveCapability(true);await turn();assert.equal(h.api.platformBoard,true)
 console.log('PASS submit capability enables only after the asynchronous true result')

 h=await setup({isSupport:()=>Promise.resolve(true),submitScore:x=>{calls.push([x.board,x.score]);return Promise.resolve({score:x.score})}})
 await h.record(0);assert.equal(h.api.status,'queued');await h.fire(800)
 assert.deepEqual(calls,[[1,0]]);assert.equal(h.api.status,'success')
 console.log('PASS real zero score and official object signature')

 calls=[];let finish
 h=await setup({isSupport:()=>true,submitScore:x=>{calls.push([x.board,x.score]);return new Promise(r=>finish=r)}})
 await h.record(220);await h.record(100);await h.fire(800);assert.deepEqual(calls,[[1,220]])
 assert.equal(h.api.syncing,true)
 await h.record(350);await h.record(200);assert.equal(h.timers.size,0)
 finish({score:220});await turn();assert.equal(h.api.status,'queued')
 await h.fire(800);assert.deepEqual(calls,[[1,220],[1,350]])
 finish({score:350});await turn();await h.record(300)
 assert.equal(h.api.status,'unchanged');assert.equal(h.timers.size,0)
 console.log('PASS keep highest score through debounce and concurrent uploads')

 calls=[];let n=0
 h=await setup({isSupport:()=>true,submitScore:x=>{calls.push(x.score);n++;return n<=3?Promise.reject({code:n===1?'307044':307044}):Promise.resolve({score:x.score})}})
 await h.record(100);await h.fire(800);assert.equal(h.api.status,'retry')
 await h.record(300);await h.fire(1000);await h.fire(2000);await h.fire(4000)
 assert.deepEqual(calls,[100,300,300,300]);assert.equal(h.api.status,'success')
 console.log('PASS 1s / 2s / 4s backoff, higher pending score retained')

 calls=[]
 h=await setup({isSupport:()=>true,submitScore:x=>{calls.push(x.score);return calls.length===1?Promise.reject({code:999}):Promise.resolve({score:x.score})}})
 await h.record(800);await h.fire(800);assert.equal(h.api.status,'failed');assert.equal(h.timers.size,0)
 await h.record(200);await h.fire(800);assert.deepEqual(calls,[800,800]);assert.equal(h.api.status,'success')
 console.log('PASS failed high score retained until next genuine game end; no polling')

 calls=[]
 h=await setup({isSupport:()=>true,submitScore:x=>{calls.push(x.score);return calls.length<=4?Promise.reject({code:307044}):Promise.resolve({score:x.score})}})
 await h.record(900);await h.fire(800);await h.fire(1000);await h.fire(2000);await h.fire(4000)
 assert.equal(h.api.status,'failed');assert.equal(h.timers.size,0)
 await h.record(100);await h.fire(800);assert.deepEqual(calls,[900,900,900,900,900])
 console.log('PASS retry exhausted stops requests until next genuine game end')

 calls=[]
 h=await setup(undefined)
 await h.record(33);assert.equal(h.timers.size,0);assert.equal(h.api.platformBoard,false)
 h.window.toy={isSupport:()=>Promise.resolve(true),submitScore:x=>{calls.push(x.score);return Promise.resolve({score:x.score})}}
 await h.record(70);await h.fire(800);assert.deepEqual(calls,[70]);assert.equal(h.api.platformBoard,true)
 await h.record(NaN);await h.record(2.5);await h.record(-1);assert.equal(h.timers.size,0)
 console.log('PASS late SDK injection and rejection of invalid scores')
}
run().catch(e=>{console.error(e);process.exitCode=1})
