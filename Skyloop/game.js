const ctx=$('fx').getContext('2d'),pool=[],effects=[],trail=[],keys=['风车岛','枫糖湾','薄荷礁']
let W,H,zoom=1,world,stage,score,goal,hero,boss,base,enemy,combo,hits,needed,air,duration,landing,boostStacks,initialEnemy,frenzy,phase,time=0,notice=0,spawn,paused=false,muted=false,ac,transition=0,nextWorld,shake=0,flash=0,active=false
const wrap=a=>(a%tau+tau)%tau,diff=(a,b)=>wrap(a-b+pi)-pi
// Simulation angles never depend on the camera. E runs left to right.
const mobileCamera=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer: coarse) and (hover: none)').matches
// Older versions saved the automatic default as if it were a manual choice.
const cameraKey='skyloop-camera-choice'
let mode=mobileCamera?'E':'A',turn=0,lead=0,spring=0,pulse=0,links=[]
try{const saved=localStorage.getItem(cameraKey);if(['A','E'].includes(saved))mode=saved}catch{}
const viewAngle=a=>mode==='A'?a:pi-a+turn
const heading=a=>(mode==="A"?0:pi)-a
const trackAngle=viewAngle // reflection is its own inverse
function centerView(){
 lead=spring=0;turn=mode==='A'?0:hero-1.19
 trail.length=0
}
function chooseMode(m,remember=true){
 if(defeat)return
 mode=m;centerView()
 if(strike&&mode!=='A'){turn=strike.origin-.84;strike.startTurn=turn}
 for(const b of $('modes').children)b.setAttribute('aria-pressed',String(b.dataset.mode===m))
 if(remember)try{localStorage.setItem(cameraKey,m)}catch{}
 draw(0)
}
function advanceView(dt){
 if(mode!=='A'&&phase==='move'){turn+=(hero-1.19-turn)*(1-Math.exp(-dt*5));return}
 if(mode==='A'||strike||ignition||phase==='ready'||phase==='lost'||phase==='move')return
  const goal=.63*Math.tanh((velocity()-base)*.58)
  spring+=((goal-lead)*66-14*spring)*dt
  lead+=spring*dt
  turn=hero-1.19-lead
}
function sendPower(from,to){
 links.push({from,to,t:0});pulse=1
 if(links.length>12)links.shift()
}
function homeFX(){
 if(defeat||strike||phase==='move'||phase==='lost')return
 let [x,y]=point(0,0,0),r=H/(cam.top-cam.bottom)
 ctx.save()
 if(charge||rush||ignition||pulse){
  // Charge follows the water channel, leaving the buildings unobstructed.
  const hot=rush||ignition||charge===cost
  const color=rush?'#ff8b38':'#ffdb4d'
  const radius=6.03*r
  const arc=(start,end,width,ink)=>{
   ctx.lineWidth=width;ctx.strokeStyle=ink
   ctx.beginPath();ctx.ellipse(x,y+.14*r,radius,radius*.758,0,start,end);ctx.stroke()
  }
  ctx.lineCap='round'
  const segments=rush?rushLimit:cost
  for(let i=0;i<segments;i++){
   const a=pi/2+tau*i/segments+.039,b=a+tau/segments-.078
   if(rush&&i>=jumpsLeft){
    ctx.shadowBlur=0;arc(a,b,Math.max(2,r*.18),'#12305266');continue
   }
   if(!hot&&i>=charge)continue
   ctx.shadowColor=color;ctx.shadowBlur=hot?9:3
   arc(a,b,r*(hot?.32+.08*sin(time*6):.22),'#f39e24')
   arc(a,b,Math.max(1.6,r*.14),hot?'#fff9ad':'#fff5c0')
  }
  if(hot){
   for(let i=0;i<10;i++){
    const a=(rush?time*2:performance.now()*.00065)+i*tau/10
    if(rush&&wrap(a-pi/2)>=tau*jumpsLeft/segments)continue
    const w=r*(.13+.07*sin(a*4+i))
    ctx.save();ctx.translate(x+radius*cos(a),y+.14*r+radius*.758*sin(a))
    ctx.fillStyle='#fffde1';ctx.beginPath()
    for(let n=0;n<8;n++){
     const d=n%2?w*.32:w*1.65
     ctx.lineTo(d*cos(n*pi/4),d*sin(n*pi/4))
    }
    ctx.closePath();ctx.fill();ctx.restore()
   }
  }
  ctx.shadowBlur=0
  if(pulse){
   ctx.globalAlpha=pulse;ctx.strokeStyle='#fffda8';ctx.lineWidth=2
   ctx.beginPath();ctx.ellipse(x,y,r*(6.45-pulse),r*(6.45-pulse)*.758,0,0,tau);ctx.stroke();ctx.globalAlpha=1
  }
 }
 for(const l of links){
  const pos=a=>a===null?[x,y-r]:point(a,.55)
  const [ax,ay]=pos(l.from),[bx,by]=pos(l.to)
  for(let i=0;i<10;i++){
   let t=unit(l.t-i*.024)
   ctx.fillStyle=i?'#ffd532':'#fffde3';ctx.beginPath()
   ctx.arc(ax+(bx-ax)*t,ay+(by-ay)*t-r*1.6*sin(pi*t),(10-i)*.56,0,tau);ctx.fill()
  }
 }
 ctx.restore()
}
function resize(){
 W=innerWidth;H=innerHeight;let d=Math.min(devicePixelRatio,2);render.setPixelRatio(d);render.setSize(W,H,false);$('fx').width=W*d;$('fx').height=H*d;ctx.setTransform(d,0,0,d,0,0);projection()
}
function projection(){let h=Math.max(22*H/W,H<610?24:22.4)*zoom;cam.top=h/2;cam.bottom=-h/2;cam.left=-h*W/H/2;cam.right=-cam.left;cam.updateProjectionMatrix()}
function point(a,y=.12,r=R){a=viewAngle(a);let v=new T.Vector3(r*cos(a),y,r*sin(a)).project(cam);return [(v.x+1)*W/2,(1-v.y)*H/2]}
let soundtrack
const levelControl=$('musicLevel')
try{levelControl.value=localStorage.getItem('skyloop-volume')??'65'}catch{}
function musicVolume(){
 $('musicPercent').textContent=levelControl.value+'%'
 soundtrack?.volume(+levelControl.value/100)
}
levelControl.oninput=()=>{
 musicVolume()
 try{localStorage.setItem('skyloop-volume',levelControl.value)}catch{}
}
musicVolume()
function updateMusic(){
 if(!soundtrack||paused||document.hidden)return
 const closing=enemy-velocity()
 const seconds=closing>0?wrap(hero-boss)/closing:Infinity
 const danger=phase==='run'&&!rush?unit((5-seconds)/4):0
 soundtrack.schedule({mode:ignition?'ignite':focusClock?'guide':rush?'rush':phase,combo,danger})
}
function sound(){
 active=true
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!ac&&Audio){
  ac=new Audio();soundtrack=windmillScore(ac);musicVolume()
  setInterval(updateMusic,38)
 }
 if(ac?.state==='suspended'&&!paused)ac.resume()
}
function tone(freq,len=.14,type='sine',delay=0){
 if(!ac||muted)return;let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.value=freq;o.connect(v);v.connect(soundtrack.fx);v.gain.setValueAtTime(.058,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);o.stop(t+len)
}
function toast(s,t=1.45){notice=t;$('toast').textContent=s}
function burst(a,s,c='#fff38c'){
 effects.push({a,s,c,t:0});if(effects.length>16)effects.shift()
}
const stockByTier=[3,3,2,2,1],growth=.05,chainWindow=1.25
let placementLimit=stockByTier[0]
const bonuses=[0,.03,.07,.12,.18,.25]
let emptyTime=0,order=0,chase=0,chainLeft=0,taunt='',tauntLeft=0,bite=0,defeat=null,stolen=0
function placed(){return pool.filter(m=>m.on&&m.order)}
function resetPressure(){
 chase=chainLeft=boostStacks=tauntLeft=bite=0
 enemy=initialEnemy
}
function pressure(dt){
 if(!rush)chase+=dt
 chainLeft=Math.max(0,chainLeft-dt)
 if(!chainLeft)boostStacks=0
 bite=Math.max(0,bite-dt)
 tauntLeft=Math.max(0,tauntLeft-dt)
 const extra=bonuses[Math.min(boostStacks,5)]*Math.min(1,chainLeft/.38)
 enemy=initialEnemy*(1+growth*chase+extra)
}
function eat(m){
 if(m.handPlaced){
  taunt=['多谢投喂！','你放的？真香！','再送我一只？','这口归我啦！'][stolen++%4]
  tauntLeft=1.32
 }else{tauntLeft=0;taunt=""}
 remove(m);boostStacks++;chainLeft=chainWindow;bite=.28;pressure(0)
 burst(boss,'','#ff9058')
 tone(115+Math.min(boostStacks,8)*25,.15,'triangle')
 if(boostStacks>=3)tone(185+boostStacks*8,.13,'triangle',.07)
}
function add(a,manual=false,player=manual){
 if(pool.some(m=>m.on&&Math.abs(diff(m.a,a))<.125))return false
 if(player&&placed().length>=placementLimit){
  if(emptyTime<=0)tone(155,.16,'triangle')
  emptyTime=1.25
  return false
 }
 let m=pool.find(m=>!m.on)
 if(!m){m={g:slime(),s:shadow(.51)};pool.push(m)}
 m.on=m.g.visible=m.s.visible=true;m.a=wrap(a);m.manual=manual;m.handPlaced=player&&manual;m.order=player?++order:0;m.age=0;at(m.g,a,R,.11);at(m.s,a,R,.107);return true
}
function remove(m){if(m.order)emptyTime=0;m.on=m.g.visible=m.s.visible=false}
function randomMob(){
 if(pool.filter(m=>m.on).length>=11)return
 for(let i=0;i<12;i++){let a=hero+.62+rnd()*5;if(pool.every(m=>!m.on||Math.abs(diff(m.a,a))>.4)&&add(a))break}
}
const cost=5, windup=.88, startSpeed=.42, jumpGain=.24, pointGain=20
let openingAngle=0,charge=0, ignition=0, rush=false
const rushLimit=5
let jumpsLeft=0
const rescueDuration=2
let rescueUsed=false,rescueLeft=0
function clearSkill(){rescueLeft=0;charge=ignition=jumpsLeft=0;rush=false}
function skill(){
 if(paused||ignition)return
 if(phase==='ready'){begin();return}
 if(phase!=='run')return
 if(rush){if(!jumpsLeft)return;soundtrack?.cue("tap");if(place(aim(),false))sendPower(null,aim());return}
 if(charge<cost)return
 rescueLeft=0
 sound();sendPower(null,hero);charge=0;ignition=windup;effects.length=0;shake=0;notice=0;trail.length=0
 tone(130,.42,'triangle');tone(260,.3,'triangle',.14)
}
// Intro models are pooled separately from the collision slimes.
const pickups=Array.from({length:Math.max(...stockByTier)},(_,i)=>({
 model:slime(),shade:shadow(.48),offset:.31+i*.29,delay:.12+i*.25
}))
const pullTime=.62
const entranceDuration=1.62
let entrance=0
function popSlime(model,shade,start){
 const p=unit((entrance-start)/.32)
 const size=smooth(p/.52)
 model.position.y+=.46*4*p*(1-p)
 model.scale.multiplyScalar(size)
 model.scale.y*=1+.25*sin(tau*p)
 shade.scale.multiplyScalar(size)
}
function drawEntrance(runner){
 const hop=unit(entrance/.69),land=sin(pi*unit((entrance-.69)/.19))
 const size=smooth(entrance/.23)
 at(bunny,runner,R*hop,bunny.position.y+3.7*4*hop*(1-hop))
 bunny.scale.multiplyScalar(size)
 bunny.scale.y*=1+.16*sin(pi*hop)-.24*land
 bunny.scale.x*=1+.16*land
 bunny.rotation.x=-.34*sin(tau*hop)
 hs.scale.x*=smooth((hop-.64)/.36)
 const drop=unit((entrance-.99)/.41)
 const impact=sin(pi*unit((entrance-1.4)/.22))
 demon.position.y+=5*(1-drop*drop)
 demon.scale.multiplyScalar(smooth(drop/.55))
 demon.scale.y*=1-.28*impact
 demon.scale.x*=1+.2*impact
 bs.scale.setScalar(smooth(drop))
}
let introTime=0
let introClock=0,stockCount=0,openingTap=null
function gather(dt){
 time+=dt;introClock+=dt
 for(let i=stockCount;i<placementLimit;i++){
  if(introClock<pickups[i].delay+pullTime)break
  stockCount++;tone([587.33,739.99,880][i],.26,'triangle')
  if(stockCount===placementLimit)tone(1174.66,.3,'sine',.09)
 }
 if(introClock<introTime)return
 phase='run'
 if(openingTap!==null){const a=openingTap;openingTap=null;place(a)}
}
function drawPickups(){
 const active=phase==='gather'||phase==='ready'
 for(const [i,item] of pickups.entries()){
  const {model,shade,offset,delay}=item
  model.visible=shade.visible=active&&i<placementLimit&&i>=stockCount
  if(!model.visible)continue
  const u=unit((introClock-delay)/pullTime),f=u*u
  const angle=viewAngle(hero-offset*(1-f)),h=.14+.58*f+1.22*sin(pi*u)
  at(model,angle,R,h);at(shade,angle,R,.104)
  const scale=1-smooth((u-.66)/.34)
  model.scale.set(scale,scale*(1+.22*sin(pi*u)),scale)
  shade.scale.setScalar(.47*scale/(1+h*.5))
  if(entrance<entranceDuration)popSlime(model,shade,.66+i*.11)
 }
}
function pickupFX(){
 const [x,y]=point(hero,.86)
 ctx.save()
 for(let index=0;index<placementLimit;index++){
  const item=pickups[index]
  const u=(introClock-item.delay)/pullTime
  if(u<=0||u>1.36)continue
  if(u>=1){
   const k=(u-1)/.36
   ctx.globalAlpha=1-k;ctx.strokeStyle='#b9fff4';ctx.lineWidth=3
   ctx.beginPath();ctx.arc(x,y,(.4+k)*H/(cam.top-cam.bottom),0,tau);ctx.stroke()
   label('+1',x,y-22-32*k,'#adffea',16);ctx.globalAlpha=1
  }else{
   for(let i=1;i<=9;i++){
    const v=Math.max(0,u-i*.023)
    const [a,b]=point(hero-item.offset*(1-v*v),.57+.58*v*v+1.22*sin(pi*v))
    ctx.beginPath();ctx.arc(a,b,(10-i)*.45,0,tau);ctx.fillStyle=i%2?'#d2b4ff':'#a1fffb';ctx.fill()
   }
  }
 }
 ctx.restore()
}
let taught=false,lesson=false,focusClock=0,returnClock=0,levelBase=startSpeed
function jumpTime(n){return Math.max(.43,.65-.018*n)}
// Stage is zero-based. Reuse the fifth circle's racing rules thereafter.
// Calibrated for a missed opening jump and a 0.5s delay before rejoining.
const bossRatios=[1.35,1.44,1.50,1.56,1.62]
let landingTolerance=.17
function startLevel(){
 lesson=stage===0&&!taught;focusClock=returnClock=0
 entrance=introClock=stockCount=0;openingTap=null;effects.length=0;notice=0
 defeat=null;order=stolen=0;strike=null;openingAngle=hero;clearSkill();centerView();links=[];pulse=0
 score=hits=combo=air=boostStacks=frenzy=transition=0;phase='gather'
 const tier=Math.min(stage,bossRatios.length-1)
 placementLimit=stockByTier[tier]
 introTime=pickups[placementLimit-1].delay+pullTime+.28
 for(let i=0;i<placementLimit;i++)pickups[i].offset=.6+(i-(placementLimit-1)/2)*.29
 emptyTime=0
 base=levelBase=startSpeed+tier*.023
 initialEnemy=base*bossRatios[tier]
 needed=3
 landingTolerance=.17+tier*.018
 // Match the growing island score multiplier with proportional targets.
 goal=10500+stage*1575
 boss=hero-1.20;resetPressure()
 restoreSlimes()
 $('level').textContent=String(stage+1).padStart(2,'0');$('isle').textContent=keys[stage%3];$('supply').textContent=stage
}
let banked=0,bestChain=0,lastEntry=null
function reset(){
 rescueUsed=false
 banked=bestChain=0;lastEntry=null
 if(world||nextWorld){let root=nextWorld||world;scene.remove(root);root.traverse(m=>{if(m.isMesh&&m.material.vertexColors){m.geometry.dispose();m.material.dispose()}})}nextWorld=null;pool.forEach(remove);effects.length=trail.length=0;zoom=1;projection();stage=0;hero=2.17;world=island(0);notice=0;startLevel()
}
let flightSpeed=0
function pace(chain=combo,boosted=rush){
 const speed=(boosted?Math.max(base,enemy*.85):base)+Math.min(chain,10)*jumpGain+Math.max(0,chain-10)*.05+(phase==='super'?.7+(7-frenzy)*.31:0)
 return boosted?Math.max(speed,enemy+.32):speed
}
function launchRush(){
 rush=true;jumpsLeft=stage===0?Infinity:rushLimit;emptyTime=0;shake=.16;tauntLeft=0
 // Shorten the remaining flight without moving the marked landing spot.
 if(air>0&&flightSpeed<enemy+.32){
  const ratio=flightSpeed/(enemy+.32)
  air*=ratio;duration*=ratio;flightSpeed=enemy+.32
 }
 place(aim(),false);burst(hero,'爆气！','#ffda38')
}
function velocity(){return air>0?flightSpeed:pace()}
function aim(){return air>0?landing:hero+.24}
function place(a,manual=true){
 if(defeat||ignition||!Number.isFinite(a)||strike&&(!strike.hit||strike.final))return
 if(phase==='lost')return
 if(!paused&&phase==='ready'){begin();openingTap=a;return}
 if(phase==='gather')return
 if(lesson){
  if(!focusClock||paused||Math.abs(diff(a,landing))>.23)return
  a=landing
  lesson=false;taught=true;focusClock=0;returnClock=.65
 }
 if(paused||phase==='move'||phase==='super')return
 sound()
 if(Math.abs(diff(a,aim()))<.17)a=aim()
 let found=pool.find(m=>m.on&&Math.abs(diff(m.a,a))<.125)
 if(found){if(manual)found.manual=true;if(Math.abs(diff(found.a,aim()))<.19)found.a=wrap(aim());return}
 if(add(a,manual)){tone(275,.09);burst(a,'','#bdfcff');return true}
}
function plan(){bestChain=Math.max(bestChain,combo);flightSpeed=pace();landing=hero+air*flightSpeed}
function bounce(m){
 if(m.manual&&phase==='run'&&!rush&&charge<cost){
  charge++;sendPower(m.a,null)
  if(charge===cost){tone(988,.35,'triangle',.13)}
 }
 remove(m);combo++;
 let pts=Math.round((50+pointGain*Math.min(combo,20))*(1+.15*stage));score+=pts
 duration=air=phase==='super'?.32:jumpTime(combo);plan()
 if(rush&&stage>0)jumpsLeft--
 if(lesson&&combo===2){focusClock=.001;effects.length=0}
 burst(hero,'+'+pts);shake=Math.min(.095,.023*combo);flash=.15
 soundtrack?.stomp(combo)
}
function restoreSlimes(){
 pool.forEach(remove)
 const second=stage===0?.58+(levelBase+jumpGain)*jumpTime(1):1.09
 for(const offset of [.58,second,2.25,3.09,3.74,4.32,4.88])add(openingAngle+offset)
 spawn=stage===0&&!hits?3.25:2
}
// The attack clock is real time. The track simulation resumes on landing.
let strike=null
const contact=.82, lift=1.02, finish=3.22
const unit=x=>Math.max(0,Math.min(1,x))
function smooth(x){x=unit(x);return x*x*(3-2*x)}
function catchBoss(){
 const final=hits+1>=needed
 if(rush||final)clearSkill()
 const height=air?1.64*sin(pi*air/duration):0
 strike={startTurn:turn,t:0,origin:hero,enemyOrigin:boss,height,hit:false,final}
 phase='strike';notice=flash=shake=0;effects.length=trail.length=0
 landing=hero+1.04;air=duration=finish
 tone(440,.28,'triangle');tone(588,.32,'triangle',.12)
}
function reboundHeight(v){return (1-v)*(1.13+9.4*v)}
function strikeHeight(a){
 if(a.t<contact){
  const t=a.t/contact
  return a.height*(1-t)+1.57*t+9.6*t*(1-t)
 }
 if(a.t<lift)return 1.57-.44*smooth((a.t-contact)/(lift-contact))
 return reboundHeight(unit((a.t-lift)/(finish-lift)))
}
function advanceStrike(dt){
 const a=strike
 if(mode!=="A")turn=a.startTurn+(a.origin-.84-a.startTurn)*smooth(a.t/contact)
 a.t=Math.min(finish,a.t+dt);air=finish-a.t
 const t=unit(a.t/contact),v=unit((a.t-lift)/(finish-lift))
 hero=a.origin+.14*t+.90*v
 boss=a.enemyOrigin+.14*t-.095*smooth((a.t-contact)/.38)+.22*v*v
 if(!a.hit&&a.t>=contact){
  a.hit=true;resetPressure()
  hits++;base=levelBase+(initialEnemy-levelBase)*hits/needed
  if(!a.final)restoreSlimes()
  soundtrack?.cue("hit");tone(86,.42,'triangle');tone(156,.18,'sawtooth');tone(784,.27,'sine',.1)
 }
 if(a.t<finish)return
 hero=landing;strike=null;lead=hero-turn-1.19;spring=0;air=0;trail.length=0
 if(a.final){
  phase='super';frenzy=7;score+=500;toast('魔王击破！  7 秒狂热',1.9)
  tone(587,.38)
  air=duration=.3;combo++;plan()
 }else{
  phase='run';land()
 }
}
function upgrade(){
 phase='move';transition=0;pool.forEach(remove);effects.length=0;trail.length=0;combo=air=0
 let deep=world
 for(let i=0;i<5&&deep;i++)deep=deep.userData.inner
 if(deep?.userData.inner){let cut=deep.userData.inner;deep.remove(cut);delete deep.userData.inner;cut.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})}
 nextWorld=island(stage+1,world);nextWorld.userData.inner=world;nextWorld.scale.setScalar(1/homeScale);nextWorld.position.y=-.07/homeScale
 toast('补给岛激活  ·  积分 +'+(stage+1)*15+'%',2.2)
}
const defeatDuration=1.72
function lose(){
 defeat={t:0,angle:hero,height:air?1.64*sin(pi*air/duration):0}
 clearSkill();phase='caught';notice=air=0;trail.length=effects.length=links.length=0
 shake=.2;tone(95,.32,'sawtooth');tone(62,.45,'triangle',.08)
}
function advanceDefeat(dt){
 const d=defeat
 d.t=Math.min(defeatDuration,d.t+dt);time+=dt*.35;shake*=Math.exp(-dt*8)
 hero=d.angle+.43*(1-(1-unit(d.t/.92))**2)
 boss=d.angle+.105*smooth(d.t/.44)
 if(d.t<defeatDuration)return
 phase='lost'

 recordRun()
 $('result').textContent=lastEntry.total.toLocaleString('zh-CN')
 $('loss').showModal()

}
// The countdown uses real play time. Only the race simulation slows down.
function rescueStep(dt){
 if(phase!=='run'||charge!==cost||rush||ignition||lesson||strike||defeat){
  rescueLeft=0
  return dt
 }
 const closing=enemy-velocity()
 if(closing<=0){rescueLeft=0;return dt}
 const gap=wrap(hero-boss),seconds=gap/closing
 if(!rescueUsed&&gap<=1.35&&seconds<=1){
  rescueUsed=true;rescueLeft=rescueDuration
  notice=emptyTime=0
 }
 if(!rescueLeft)return dt
 rescueLeft=Math.max(0,rescueLeft-dt)
 // Leave time to react even if a bite suddenly raises the boss speed.
 const rate=Math.min(.15,seconds/(rescueLeft+.15)*.7)
 return dt*(rate+(1-rate)*smooth(1-rescueLeft/.32))
}
function step(dt){
 if(focusClock){
  focusClock+=dt
  dt=Math.min(dt*.16,Math.max(0,air-duration/2))
  if(dt<=0)return
 }else if(returnClock>0){
  returnClock=Math.max(0,returnClock-dt)
  dt*=.26+.74*smooth(1-returnClock/.65)
 }
 if(!rescueUsed||rescueLeft)dt=rescueStep(dt)
 emptyTime=Math.max(0,emptyTime-dt)
 updateGame(dt)
 if(!defeat)advanceView(dt)
 pulse=Math.max(0,pulse-dt*2.2)
 for(const l of links)l.t+=dt*2.7
 links=links.filter(l=>l.t<1)
}
function updateGame(dt){
 if((phase==='ready'||phase==='gather')&&entrance<entranceDuration){
  entrance=Math.min(entranceDuration,entrance+dt)
  return
 }
 if(phase==='lost'||phase==='ready')return
 if(phase==='gather'){gather(dt);return}
 if(defeat){advanceDefeat(dt);return}
 if(ignition>0){
  let prev=ignition;ignition=Math.max(0,prev-dt)
  if(prev>windup*.6&&ignition<=windup*.6){
   tone(196,.32,'sawtooth');tone(784,.46,'triangle');tone(1175,.3,'triangle',.08)
  }
  if(!ignition)launchRush()
  return
 }
 if(strike){
  time+=dt*.19
  for(let e of effects)e.t+=dt*.45
  while(effects[0]?.t>.68)effects.shift()
  advanceStrike(dt);return
 }
 time+=dt;notice-=dt;flash-=dt;shake*=Math.exp(-dt*12)
 for(let e of effects)e.t+=dt;while(effects[0]?.t>.68)effects.shift()
 if(phase==='move'){
 transition+=dt/2.45;let u=Math.min(1,transition),k=u*u*(3-2*u);zoom=1+k*(1/homeScale-1);projection();hero+=dt*.88
 if(u===1){world=nextWorld;nextWorld=null;world.scale.setScalar(1);world.position.y=0;zoom=1;projection();banked+=score;stage++;startLevel();toast('第 '+(stage+1)+' 圈  ·  '+keys[stage%3])}return
 }
 spawn-=dt
 if(spawn<=0){randomMob();spawn=phase==='super'?.15:1.65}
 if(phase==='run')pressure(dt)
 const bossStep=enemy*dt
 let before=hero-boss,dist=velocity()*dt;hero+=dist;boss+=enemy*dt
 if(phase==='run'){
 // Only collect monsters crossed during this substep, including the track seam.
 if(!rush)for(let m of pool)if(m.on&&wrap(boss-m.a)<=bossStep)eat(m)
 let d=Math.floor((hero-boss)/tau)-Math.floor(before/tau)
 if(d>0){catchBoss();return}
 // Once normal racing resumes, even an airborne runner can be caught.
 if(d<0){lose();return}
 }
 if(phase==='super'){
 frenzy-=dt
 if(frenzy<=0){phase='clear';air=combo=0;toast('狂热结束');if(score<goal)toast('继续踩怪，集满积分')}
 else add(landing)
 }
 if(air>0){
 air-=dt
 if(air<=0)land()
 }else{
 let m=pool.find(m=>m.on&&diff(hero,m.a)>=0&&diff(hero,m.a)<=dist+.00001)
 if(m){if(lesson)hero+=diff(m.a,hero);bounce(m)}
 }
 if(phase==='clear'&&score>=goal)upgrade()
}
function land(){
 // Keep the fifth flight protected, then resolve its landing as a normal stomp.
 if(rush&&!jumpsLeft)clearSkill()
 let m=pool.filter(m=>m.on).sort((a,b)=>Math.abs(diff(a.a,hero))-Math.abs(diff(b.a,hero)))[0]
 if(m&&Math.abs(diff(m.a,hero))<landingTolerance)bounce(m)
 else if(phase==='super'){add(hero);let n=pool.find(m=>m.on&&Math.abs(diff(m.a,hero))<.13);if(n)bounce(n)}
 else{air=combo=0;trail.length=0;if(charge<cost)charge=0}
}
function label(s,x,y,c,size){
 ctx.font='1000 '+size+'px "Microsoft YaHei",Arial';ctx.textAlign='center';ctx.lineJoin='round';ctx.strokeStyle='#162842';ctx.lineWidth=4;ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function aura(x,y,u){
 const scale=H/(cam.top-cam.bottom),k=Math.max(0,(u-.4)/.6)
 ctx.save()
 if(ignition){
  let shade=ctx.createRadialGradient(x,y,scale,x,y,scale*4)
  shade.addColorStop(0,'rgba(13,18,48,0)');shade.addColorStop(1,'rgba(13,18,48,'+(.56*sin(pi*u))+')')
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 }
 ctx.translate(x,y);ctx.scale(scale,scale)
 const glow=ctx.createRadialGradient(0,0,.32,0,0,2.15)
 glow.addColorStop(0,'#fff9ab00');glow.addColorStop(.4,'#ffb90077');glow.addColorStop(1,'#ff800000')
 ctx.fillStyle=glow;ctx.fillRect(-2.2,-2.2,4.4,4.4)
 if(ignition&&k>0){
  ctx.strokeStyle='#fff8bb';ctx.lineWidth=.13*(1-k);ctx.beginPath();ctx.ellipse(0,.72,5*k,.4+3*k,0,0,tau);ctx.stroke()
 }
 for(let i=0;i<24;i++){
  const a=i*tau/24+.11*sin(i*8)+u*.48
  const d=ignition?(k?1+k*(2+i%4):3.3-5*u):.94+.24*sin(time*18+i)
  ctx.save();ctx.rotate(a);ctx.fillStyle=i%2?'#ffbd22':'#ffffbc'
  ctx.beginPath();ctx.moveTo(d,0);ctx.lineTo(d+.3,-.07);ctx.lineTo(d+.38+(i%4)*.16+(ignition?k:0),0);ctx.lineTo(d+.3,.07);ctx.fill();ctx.restore()
 }
 ctx.restore()
}
function caughtFX(){
 const t=defeat.t,k=unit(t/.52)
 const [x,y]=point(defeat.angle,.95),scale=H*cam.zoom/(cam.top-cam.bottom)
 ctx.save()
 const shade=ctx.createRadialGradient(x,y,scale,x,y,scale*9)
 shade.addColorStop(0,'#51042a00');shade.addColorStop(1,'#5209299c')
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 if(k<1){
  ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha=1-k
  ctx.lineWidth=.14;ctx.strokeStyle='#fff6b8';ctx.beginPath();ctx.arc(0,0,.6+2.5*k,0,tau);ctx.stroke()
  for(let i=0;i<16;i++){
   ctx.rotate(tau/16);ctx.fillStyle=i%2?'#ff623b':'#ffef88'
   const d=.48+2*k;ctx.beginPath();ctx.moveTo(d,0);ctx.lineTo(d+.3,.14);ctx.lineTo(d+1+i%3*.3,0);ctx.lineTo(d+.3,-.14);ctx.fill()
  }
 }else if(t>.88){
  let [a,b]=point(hero,1.42)
  for(let i=0;i<3;i++){const u=t*5+i*tau/3;label('★',a+cos(u)*scale*.8,b+sin(u)*scale*.26,'#ffe559',17)}
 }
 ctx.restore()
}
function rescueFX(){
 const [x,y]=point(0,0,0),radius=6.03*H/(cam.top-cam.bottom)
 const t=rescueDuration-rescueLeft,wave=.5-.5*cos(t*tau*1.6)
 ctx.save()
 ctx.globalAlpha=smooth(t/.12)*smooth(rescueLeft/.3)
 ctx.translate(x,y);ctx.scale(1,.76)
 const shade=ctx.createRadialGradient(0,0,radius*.81,0,0,radius*1.5)
 shade.addColorStop(0,'#07152e00');shade.addColorStop(1,'#07152eaa')
 ctx.fillStyle=shade;ctx.fillRect(-x,-y/.76,W,H/.76)
 ctx.strokeStyle='#fff6a4';ctx.shadowColor='#ffb728';ctx.shadowBlur=12
 ctx.lineWidth=3;ctx.lineCap='round'
 ctx.beginPath();ctx.arc(0,0,radius*1.04,-pi/2,-pi/2+tau*rescueLeft/rescueDuration);ctx.stroke()
 ctx.fillStyle='#fff7ae'
 for(let i=0;i<4;i++){
  ctx.rotate(pi/2)
  const d=radius*(.89-.12*wave),a=Math.min(11,radius*.13)
  ctx.beginPath();ctx.moveTo(d,0);ctx.lineTo(d+a,-a);ctx.lineTo(d+a,a);ctx.fill()
 }
 ctx.restore()
}
function guideFX(){
 const [x,y]=point(landing,.14),radius=Math.max(22,H/(cam.top-cam.bottom)*.95)
 const pulse=(1+sin(focusClock*6))*.5
 ctx.save()
 const shade=ctx.createRadialGradient(x,y,radius,x,y,radius*3.8)
 shade.addColorStop(0,'#09163000');shade.addColorStop(1,'#071831ac')
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 ctx.strokeStyle='#fff495';ctx.lineWidth=3
 ctx.beginPath();ctx.ellipse(x,y,radius*(1+.22*pulse),radius*(.76+.17*pulse),0,0,tau);ctx.stroke()
 const below=y<H*.46, sign=below?1:-1
 const bx=Math.max(87,Math.min(W-87,x)),by=y+sign*(radius+39+4*pulse)
 ctx.fillStyle='#ffdf5b';ctx.beginPath()
 ctx.moveTo(x,y+sign*(radius+6));ctx.lineTo(bx-9,by-sign*14);ctx.lineTo(bx+9,by-sign*14);ctx.fill()
 ctx.beginPath();ctx.roundRect(bx-82,by-17,164,34,14);ctx.fill()
 ctx.fillStyle='#162e49';ctx.font='900 14px "Microsoft YaHei",sans-serif';ctx.textAlign='center'
 ctx.fillText('点金色圆环放史莱姆',bx,by+5)
 ctx.restore()
}
// Tiny rabbit faces share the runner's cream, pink and dark outline.
function echoRabbit(x,y,size,index){
 ctx.save()
 ctx.translate(x,y)
 ctx.scale(size/10,size/10)
 const oval=(x,y,w,h,fill,outline=false,angle=0)=>{
  ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,tau)
  ctx.fillStyle=fill;ctx.fill()
  if(outline)ctx.stroke()
 }
 ctx.strokeStyle='#192e4b';ctx.lineWidth=1.8
 const tint=index===1?'#ffe35b':'#78ffeb'
 ctx.shadowColor=tint;ctx.shadowBlur=5
 oval(0,3,10,4,tint,true)
 ctx.shadowBlur=0
 ctx.translate(0,-2+sin(time*6-index)*.8)
 for(const side of [-1,1]){
  oval(side*4,-6,2.9,6.5,'#fff8e9',true,side*.24)
  oval(side*4,-6,1.25,4.3,'#ff91a1',false,side*.24)
 }
 oval(0,1,8.6,6.7,'#fff8e9',true)
 for(const side of [-1,1]){
  oval(side*3.6,.4,1.1,1.65,'#271e36')
  oval(side*5.6,2.7,1.6,.95,'#ff9ca6')
 }
 oval(0,2,1.05,.8,'#ec6579')
 ctx.restore()
}
function echoLandings(){
 if(!stage||air<=0||!['run','clear','super'].includes(phase))return
 // Keep the next three predictions on readable tracks, even after old islands retire.
 const count=Math.min(stage,3)
 let angle=landing,elapsed=air
 for(let i=1;i<=count;i++){
  const chain=combo+i,superJump=phase==='super'
  if(superJump&&elapsed>=frenzy)break
  const span=superJump?.32:jumpTime(chain)
  angle+=span*(pace(chain,rush&&i<=jumpsLeft)+(superJump?elapsed*.31:0))
  elapsed+=span
  const scale=homeScale**(count-i+1)
  const [x,y]=point(angle,.07*(1-scale)/(1-homeScale)+.12*scale,R*scale)
  echoRabbit(x,y,Math.min(13,7+scale*9),i)
 }
}
// Trace the current flight in track coordinates so both camera modes follow the arc.
function forecastProgress(){
 if(stage<3||combo<4||air<=0||!['run','clear'].includes(phase))return null
 return (duration-air)/Math.min(.18,duration*.30)
}
function forecastFX(progress){
 if(progress===null||progress>=1.65)return
 const end=1-(1-unit(progress))**2
 const start=1-air/duration
 if(end<=start)return
 // Lift the guide above the runner so the projected curve clears the track.
 const sample=t=>point(landing-(1-t)*duration*flightSpeed,.14+1.64*sin(pi*t)+3.6*t*(1-t))
 ctx.save()
 ctx.globalAlpha=1-smooth((progress-1)/.65)
 ctx.lineCap='round';ctx.strokeStyle='#bb640f';ctx.lineWidth=4
 ctx.shadowColor='#f28400';ctx.shadowBlur=4
 ctx.setLineDash([2,5]);ctx.beginPath()
 ctx.moveTo(...sample(start))
 for(let i=1;i<=22;i++)ctx.lineTo(...sample(start+(end-start)*i/22))
 ctx.stroke()
 ctx.strokeStyle='#fff6a2';ctx.lineWidth=2.3;ctx.stroke()
 const [x,y]=sample(end)
 ctx.setLineDash([]);ctx.strokeStyle='#e2830d'
 ctx.fillStyle='#fff798';ctx.beginPath();ctx.arc(x,y,4,0,tau);ctx.stroke();ctx.fill()
 ctx.restore()
}
const scoreFormat=new Intl.NumberFormat('zh-CN')
let shownTotal=-1,shownScore=-1,shownGoal=-1
function updateScores(){
 const total=banked+score
 if(total!==shownTotal){
  $('totalScore').textContent=scoreFormat.format(total)
  $('totalScore').classList.toggle('longTotal',total>=100000000)
  shownTotal=total
 }
 if(score===shownScore&&goal===shownGoal)return
 shownScore=score;shownGoal=goal
 $('score').textContent=score
 $('goalScore').textContent=' / '+goal
 $('fill').style.width=Math.min(100,score/goal*100)+'%'
 const digits=String(score).length+String(goal).length+String(stage+1).length
 $('isle').hidden=digits>12
 $('level').closest('.progressLine').classList.toggle('longProgress',digits>15)
}
function draw(dt){
 const track=world.userData.track
 track.scale.x=mode==='A'?1:-1
 track.children[0].rotation.y=turn
 const runner=viewAngle(hero),foe=viewAngle(boss)

 const u=ignition?1-ignition/windup:0, squash=u<.4?-sin(u*pi*1.25)*.4:.32*sin((u-.4)*pi/.6)

 const moving=phase==='move',superMode=phase==='super',p=moving?Math.min(1,transition):0,r=R*zoom,jump=strike?strikeHeight(strike):moving?3*sin(p*pi):air?sin(pi*(1-air/duration))*1.64:0
 if(world.userData.rotor)world.userData.rotor.rotation.z=time*.65
 if(!world.userData.rotor)world.traverse(m=>{if(m.userData.rotor)m.userData.rotor.rotation.z=time*.65})
 waves.position.x=sin(time*.57)*.45
 at(bunny,runner,r,.12+jump+.045*Math.abs(sin(time*14)));bunny.rotation.y=heading(runner);bunny.scale.set(zoom*(1-squash*.45),zoom*(1+squash),zoom*(1-squash*.45))
 body.rotation.x=air?.28:.14;scarf.rotation.x=.22+.14*sin(time*16);feet.forEach((f,i)=>f.position.z=(i?1:-1)*(air?.19:.2*sin(time*18)))
 at(hs,runner,r,.105);hs.scale.x=.55*zoom/(1+jump*.3)
 demon.visible=bs.visible=!!defeat||!!strike||['run','ready','gather','lost'].includes(phase);at(demon,foe,R,.27+.14*sin(time*7));at(bs,foe,R,.108);demon.rotation.y=heading(foe)
 const elapsed=strike?strike.t-contact:-1
 const crush=elapsed<0?0:smooth(elapsed/.16)*(1-smooth((elapsed-.18)/.55))
 const shrink=strike?.final?1-smooth((elapsed-.12)/.58):1
 demon.scale.set((1+.33*crush)*shrink,(1-.53*crush)*shrink,shrink)
 plume.scale.z=(1-crush)*(.9+.12*sin(time*20))
 demon.rotation.z=crush*.31
 if(strike){
  const f=unit(strike.t/contact)
  bunny.rotation.x=-.58*sin(pi*f)+.22*crush
  body.rotation.x=.06-.32*sin(pi*f)
  scarf.rotation.x=.6+.55*sin(pi*f)
  feet.forEach((foot,i)=>foot.position.z=(i?1:-1)*(.07+.24*sin(pi*f)))
  demon.visible=bs.visible=shrink>0
 }else bunny.rotation.x=0
 bunny.rotation.z=0
 if(bite>0&&!strike&&!defeat)demon.scale.multiplyScalar(1+.24*sin(pi*bite/.28))
 if(defeat){
  const t=defeat.t,v=unit(t/.88),hop=unit((t-.88)/.34)
  bunny.position.y=.12+defeat.height*(1-v)+8*v*(1-v)+.44*sin(pi*hop)
  bunny.rotation.x=-tau*smooth(v);bunny.rotation.z=-.98*smooth((t-.7)/.33)
  bunny.scale.y=1-.37*smooth((t-.76)/.18)+.15*sin(pi*hop)
  demon.scale.setScalar(1+.32*sin(pi*unit(t/.46))+.12*smooth(t/.64))
  demon.rotation.y=heading(foe)*(1-smooth((t-.48)/.58))
  demon.position.y=.21+.45*Math.abs(sin(t*7))
  hs.scale.x=.58/(1+bunny.position.y*.3)
 }

 for(let m of pool)if(m.on){m.age+=dt;at(m.g,viewAngle(m.a),R,.13);at(m.s,viewAngle(m.a),R,.104);m.s.scale.setScalar(1);m.g.scale.set(1,1+.09*sin(time*5+m.a)+.25*Math.max(0,1-m.age*4),1)}
 drawPickups()
 bs.scale.setScalar(1)
 if(entrance<entranceDuration){
  drawEntrance(runner)
  pool.forEach((m,i)=>{
   if(m.on){
    popSlime(m.g,m.s,.56+.08*i)
   }
  })
 }
 if(phase==='gather'){
  const pull=sin(pi*unit(introClock/introTime))
  bunny.rotation.y+=pi*pull
  body.rotation.x=.14+.22*pull
  feet.forEach(f=>f.position.z=0)
 }
 const forecast=forecastProgress()
 target.visible=(forecast===null||forecast>=1)&&phase!=='gather'&&!defeat&&!moving&&!superMode&&(!strike||strike.hit&&!strike.final);at(target,viewAngle(aim()),R,.14);target.rotation.y=time*2;target.scale.setScalar(1+.075*sin(time*9))
 // Keep the landing marker stationary while easing out of the close-up.
 const focus=defeat?1.8*smooth(defeat.t/.67):strike?smooth(strike.t/.68)*(1-smooth((strike.t-1.05)/1.72)):0
 const anchor=defeat?viewAngle(defeat.angle+.22):strike?viewAngle(strike.origin+.14+.9*smooth((strike.t-.8)/.55)):0
 cam.zoom=1+.46*focus;cam.updateProjectionMatrix()
 const offset=R*(1-1/cam.zoom)
 // Leave headroom below the HUD on the far side of the track.
 const headroom=strike?2.65*unit((-sin(runner)-.42)/.58)*smooth(strike.t/.39)*(1-smooth((strike.t-1.98)/1.19)):0
 cam.position.z=31+offset*sin(anchor)-headroom+(defeat?2.3*sin(anchor)*smooth(defeat.t/.52):0)
 cam.position.x=ignition?.13*sin(109*u)*sin(pi*u):offset*cos(anchor)+shake*sin(time*98)+(elapsed>0?.15*(1-unit(elapsed/.32))*sin(82*elapsed):0);cam.updateMatrixWorld();render.render(scene,cam)
 ctx.clearRect(0,0,W,H);homeFX();echoLandings();forecastFX(forecast)
 if(phase==='gather')pickupFX()
 if(defeat)caughtFX()
 for(const m of placed()){
  const [x,y]=point(m.a,.13)
  const radius=.62*cam.zoom*H/(cam.top-cam.bottom)
  ctx.beginPath();ctx.ellipse(x,y,radius,.72*radius,0,0,tau);ctx.strokeStyle='#abfffa';ctx.lineWidth=2.5;ctx.stroke()
 }
 if(strike){
  const [x,y]=point(strike.origin+.14,1.48)
  const k=unit(elapsed/.8),size=H/(cam.top-cam.bottom)*cam.zoom
  ctx.save()
  const shade=ctx.createRadialGradient(x,y,size*1.5,x,y,size*7)
  shade.addColorStop(0,'#10284a00');shade.addColorStop(1,'rgba(8,19,43,'+focus*.41+')')
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
  if(elapsed>=0&&k<1){
   ctx.translate(x,y);ctx.scale(size,size);ctx.globalAlpha=1-k*k
   ctx.lineWidth=.105*(1-k);ctx.strokeStyle='#fff8ba'
   ctx.beginPath();ctx.ellipse(0,0,.56+3.4*k,.3+1.88*k,0,0,tau);ctx.stroke()
   for(let n=0;n<18;n++){
    ctx.rotate(tau/18);ctx.fillStyle=n%2?'#ffbd2c':'#ffffcb'
    const d=.5+2.4*k
    ctx.beginPath();ctx.moveTo(d,0);ctx.lineTo(d+.31,-.095);ctx.lineTo(d+.66+.34*(n%3),0);ctx.lineTo(d+.31,.095);ctx.fill()
   }
  }
  ctx.restore()
 }
 if(ignition||rush)aura(...point(hero,jump+.85),u)
 if(strike?.hit&&!strike.final){
  const v=unit((strike.t-lift)/(finish-lift))
  for(let i=1;i<15;i++){let w=v+(1-v)*i/15;ctx.beginPath();ctx.arc(...point(strike.origin+.14+.9*w,.22+reboundHeight(w)),2.8,0,tau);ctx.fillStyle="#fff9c2";ctx.fill()}
 }else if(air>0&&!strike&&!moving&&!ignition){
 let a=point(hero,jump+.72);trail.push(a);if(trail.length>8)trail.shift()
 for(let i=0;i<trail.length;i++){ctx.beginPath();ctx.arc(...trail[i],(i+1)*.75,0,tau);ctx.fillStyle=superMode||rush?'#ffb92988':'#fff89466';ctx.fill()}
 if(!superMode)for(let i=1;i<13;i++){let u=i/13;ctx.beginPath();ctx.arc(...point(hero+(landing-hero)*u,.25+1.64*sin(pi*(1-air/duration*(1-u)))),2.6,0,tau);ctx.fillStyle='#fffadb';ctx.fill()}
 }else trail.length=0
 function marker(a,y,s,c,radius=R){let [x,b]=point(a,y,radius);label(s,x,b-11,c,13);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-6,b-6);ctx.lineTo(x+6,b-6);ctx.lineTo(x,b+1);ctx.fill()}
 if(entrance>=.88&&!strike&&!defeat&&!focusClock&&phase!=='gather')marker(hero,jump+2.06*zoom,ignition?'爆气！':rush?'RUSH':'YOU','#fff36f',r);if(entrance>=1.4&&!strike&&!defeat&&demon.visible){
  marker(boss,2.26,boostStacks?'连吃 ×'+boostStacks:'BOSS','#ff7278')
  if(tauntLeft>0){
   const [x,y]=point(boss,2.26),size=H<500?13:16
   label(taunt,Math.max(65,Math.min(W-65,x)),y<95?y+Math.min(120,H*.24):y-33,'#ffdc71',size)
  }
 }
 if(!ignition&&!focusClock)for(let e of effects){let [x,y]=point(e.a,.55);ctx.globalAlpha=Math.min(1,(.68-e.t)*3);for(let i=0;i<9;i++){
 let a=i*2.4,b=e.t*92;ctx.fillStyle=e.c;ctx.fillRect(x+b*cos(a),y+b*sin(a)+b*e.t*.5,5,5)}
 if(e.s)label(e.s,x,y-e.t*99,e.c,20);ctx.globalAlpha=1}
 updateScores()
 $('speed').textContent='×'+(velocity()/startSpeed).toFixed(2);$('base').textContent='基础 ×'+(base/startSpeed).toFixed(2)
 $('combo').innerHTML=combo>1?'<b>'+combo+'</b>COMBO':'';$('combo').style.scale=1+Math.max(0,flash)
 $('toast').style.opacity=Math.min(1,Math.max(0,notice*4));$('bossName').textContent=superMode?'狂热爆发':demon.visible?'×'+(enemy/startSpeed).toFixed(2):'魔王已击破'
 $('count').textContent=superMode?frenzy.toFixed(1)+' s':hits+' / '+needed
 let html=Array.from({length:needed},(_,i)=>'<i class="'+(i<hits?'on':'')+'"></i>').join('');if($('hits').innerHTML!==html)$('hits').innerHTML=html
 const ready=charge===cost
 $('openBoard').hidden=phase!=='ready'
 $('stock').hidden=phase==='ready'
 $('startRun').hidden=phase!=='ready'
 $('tip').hidden=phase==='ready'
 $('tip').classList.toggle('hot',phase==='run'&&(ready||rush||!!ignition))
 $('tip').textContent=strike?(!strike.hit?'追上魔王！':strike.final?'落地后开启 7 秒狂热':pool.some(m=>m.on&&Math.abs(diff(m.a,landing))<.17)?'准备接跳':'点金环接跳'):phase==='ready'?'点跑道放怪 · 连踩 5 次点家园爆气':superMode?'自动踩头 · 持续加速':moving?'旧圈转化为补给岛':phase==='clear'?'手动放怪，攒满积分':ignition?'准备连点家园':rush?'连点家园加速':ready?'能量已满 · 点击家园爆气':'点击金色落点 · 连踩 5 次蓄能'
 if(rush&&stage>0)$('tip').textContent=jumpsLeft?'连点家园 · 剩余 '+jumpsLeft+' / '+rushLimit+' 跳':'最后一跳 · 点击金环手动接跳'
 if(strike)$('tip').textContent+=' · '+(finish-strike.t).toFixed(1)+'s'
 $('modes').style.visibility=defeat?'hidden':'visible'
 if(defeat)$('tip').textContent='被魔王追上了！'
 else if(phase==='run'&&!rush&&!ignition&&!ready)$('tip').textContent='点金环 · 手动连踩 '+charge+'/5'
 if(phase==='gather')$('tip').textContent=entrance<entranceDuration?'准备就位…':stockCount===placementLimit?'收集完毕 · 出发！':'收集史莱姆  '+stockCount+' / '+placementLimit
 const left=['ready','gather'].includes(phase)?stockCount:placementLimit-placed().length
 $('left').textContent=left+'/'+placementLimit
 $('stock').classList.toggle('empty',!left&&phase==='run')
 const blocked=emptyTime>0&&!left&&!defeat&&!rescueLeft
 $('tip').classList.toggle('warn',blocked)
 if(lesson&&phase==='run'){
  $('tip').textContent=focusClock?'点金环接跳':'先看兔子自动连跳两次'
  if(focusClock)guideFX()
 }
 if(blocked)$('tip').textContent='没怪了！等空出名额'
 if(rescueLeft){
  rescueFX()
  $('tip').textContent='快点家园爆气！'
 }

}
const boardKey='skyloop-runs-v1'
let runs=[],runnerName='小兔',temporary=false
function applyRuns(list){
 runs=list.filter(r=>r&&typeof r.name==='string'&&[r.total,r.level,r.chain].every(Number.isSafeInteger)).slice(0,10)
}
try{
 const saved=JSON.parse(localStorage.getItem(boardKey)||'{}')
 if(Array.isArray(saved.runs))applyRuns(saved.runs)
}catch{temporary=true}
toySync.init(({platformBoard,status})=>{
 // Toy 上传也需要自己提供排行榜入口：平台支持提交时，不再隐藏榜单按钮。
 const hint=$('rankSyncStatus')
 const messages={queued:'等待同步至平台排行榜…',syncing:'正在提交平台排行榜…',
  success:'成绩已提交至平台排行榜',unchanged:'本局未超过已确认最高分，平台保留最高成绩',
  retry:'平台繁忙，稍后自动重试…',failed:'平台榜单提交未成功，下局结算再试'}
 hint.textContent=messages[status]||''
 hint.hidden=!platformBoard||!hint.textContent
})
function saveBoard(){
 try{localStorage.setItem(boardKey,JSON.stringify({name:runnerName,runs}));temporary=false}
 catch{temporary=true}
}
function compareScores(a,b){return b.total-a.total||b.level-a.level||b.chain-a.chain}
function recordRun(){
 lastEntry={name:runnerName,total:banked+score,level:stage+1,chain:bestChain}
 runs.push(lastEntry)
 runs.sort(compareScores)
 runs.length=Math.min(10,runs.length)
 saveBoard()
 toySync.recordRun(lastEntry) // Toy 环境:仅局末上报平台榜单，307044 自动退避
}
function renderBoard(){
 const list=$('runList')
 list.replaceChildren()
 runs.forEach((run,i)=>{
  const row=list.insertRow()
  if(run===lastEntry)row.className='current'
  for(const value of [i+1,run.name,run.level,run.chain,run.total.toLocaleString()])row.insertCell().textContent=value
 })
 $('noRuns').hidden=!!runs.length
 $('boardNote').textContent=temporary?'无法保存，仅本次打开有效':toySync.note()
}
let rankRequest=0,showingPlatform=false
const rankMessages={
 unsupported:'当前环境暂不支持平台榜单，请在正式 Toy 页面打开。',
 login:'请登录 B站后再查看。',
 denied:'未同意授权，暂不能查询。',
 busy:'平台请求繁忙，请稍后手动刷新。',
 error:'暂时无法获取平台榜单，请稍后刷新。'
}
function showRankStatus(text){
 const status=$('toyRankStatus');status.textContent=text;status.hidden=!text
}
function paintToyRank(snapshot){
 const {list,mine}=snapshot
 const rows=$('toyRankList');rows.replaceChildren()
 if(list.status==='ok'){
  for(const item of list.value){
   const row=rows.insertRow()
   for(const value of [item.rank,item.nickname,item.score.toLocaleString('zh-CN')])row.insertCell().textContent=value
  }
  showRankStatus(list.value.length?'':(mine.status==='ok'&&mine.value.ranked?'榜单可能尚未同步，请稍后刷新。':'暂无平台入榜成绩。'))
 }else showRankStatus(rankMessages[list.status]||rankMessages.error)
 const personal=$('toyMyRank')
 if(mine.status==='ok')personal.textContent=mine.value.ranked?
  '我的排名：第 '+mine.value.rank.toLocaleString('zh-CN')+' 名 · 最高分 '+mine.value.score.toLocaleString('zh-CN'):
  '我的排名：暂未上榜'
 else personal.textContent=mine.status==='login'?'登录 B站后查看我的排名':('我的排名：'+(rankMessages[mine.status]||rankMessages.error))
 const time=new Date(snapshot.fetchedAt).toLocaleTimeString('zh-CN',{hour12:false})
 const awaiting=['queued','syncing','retry'].includes(toySync.status)
 $('toyRankNote').textContent='B站平台数据 · 最近读取 '+time+'。'+(awaiting||snapshot.stale?'本局成绩可能仍在同步，':'')+'榜单存在数秒延迟，可稍后手动刷新。'
}
async function renderToyRank(refresh=false){
 const id=++rankRequest,button=$('refreshRank')
 button.disabled=true
 if(!refresh){
  $('toyRankList').replaceChildren();$('toyMyRank').textContent='正在查询我的排名…'
  showRankStatus('正在读取平台榜单…')
 }else showRankStatus('正在刷新平台榜单…')
 try{
  const snapshot=await toySync.loadLeaderboard(refresh)
  if(id!==rankRequest||!$('board').open||!showingPlatform)return
  paintToyRank(snapshot)
 }catch(error){
  if(id!==rankRequest||!$('board').open||!showingPlatform)return
  showRankStatus(rankMessages.error)
  $('toyMyRank').textContent='我的排名：暂时无法查询'
 }finally{if(id===rankRequest)button.disabled=false}
}
function openRankBoard(){
 // Toy 上传包有明确标记；也兼容实际 SDK 确认支持上报的宿主。
 showingPlatform=document.documentElement.hasAttribute('data-toy-package')||toySync.platformBoard
 $('toyRankPane').hidden=!showingPlatform
 $('localRankPane').hidden=showingPlatform
 $('boardTitle').textContent=showingPlatform?'🏆 B站排行榜':'🏆 本机排行榜'
 if(!$('board').open)$('board').showModal()
 if(showingPlatform)renderToyRank()
 else renderBoard()
}
for(const trigger of document.querySelectorAll('[data-board]'))trigger.onclick=openRankBoard
$('refreshRank').onclick=()=>renderToyRank(true)
$('closeBoard').onclick=()=>$('board').close()
$('board').addEventListener('close',()=>{rankRequest++;showingPlatform=false})
function begin(){
 if(phase==='lost'){$('loss').close();reset()}
 if(phase==='ready')phase='gather'
 sound()
}
$('retry').onclick=begin
$('loss').oncancel=e=>e.preventDefault()
function toggle(){
 if(phase==='lost')return
 paused=!paused
 if(paused){$('menu').showModal();ac?.suspend()}
 else{$('menu').close();sound();updateMusic()}
}
$('pause').onclick=toggle;$('resume').onclick=toggle;$('menu').oncancel=e=>{e.preventDefault();toggle()};$('reset').onclick=()=>{reset();toggle()}
$('audio').onclick=()=>{sound();muted=!muted;soundtrack?.mute(muted);icon();tone(550)}
function icon(){$('audio').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9H6L13 3V21L6 15H2Z"/><path stroke="white" stroke-width="2" fill="none" d="'+(muted?'M16 9L23 16M23 9L16 16':'M16 8Q20 12 16 16M19 5Q26 12 19 19')+'"/></svg>'}
$('startRun').onclick=skill
$('fx').style.pointerEvents='auto'
function pointer(e){
 if(focusClock){
  const [x,y]=point(landing,.14)
  return Math.hypot(x-e.clientX,(y-e.clientY)/.82)<=Math.max(32,1.35*H/(cam.top-cam.bottom))?landing:undefined
 }
 if(e.pointerType==='touch'&&target.visible){
  const [x,y]=point(aim())
  if(Math.hypot(x-e.clientX,y-e.clientY)<22)return aim()
 }
 let ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/W*2-1,y:1-e.clientY/H*2},cam)
 let v=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.12),new T.Vector3())
 if(v&&Math.abs(Math.hypot(v.x,v.z)-8)<1.65)return trackAngle(Math.atan2(v.z,v.x))
}
function inHome(e){
 const [x,y]=point(0,0,0),r=H/(cam.top-cam.bottom)
 return Math.hypot(e.clientX-x,(e.clientY-y)/.76)<6.32*r
}
// Native cursors stay responsive even when the 3D scene drops frames.
function diskCursor(shape,x,y,fallback){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
 <g stroke="#422e46" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${shape}</g></svg>`
 return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fallback}`
}
const trackCursor=diskCursor(`
 <path fill="#fff9e9" d="M10 13C2 1 10 -4 14 10L18 10C22 -4 30 1 22 13Z"/>
 <path stroke="#ff8fa4" d="M9 5L11 10M23 5L21 10"/>
 <circle cx="16" cy="20" r="8" fill="none" stroke-width="6"/>
 <circle cx="16" cy="20" r="8" fill="none" stroke="#ffdf45" stroke-width="3"/>
 <circle cx="16" cy="20" r="1.5" fill="white"/>`,16,20,'crosshair')
function carrotCursor(color){
 return diskCursor(`
  <path fill="#8de875" d="M19 20Q17 8 23 12L24 17Q31 11 30 18L26 22Q35 26 26 28L19 25Z"/>
  <path fill="${color}" d="M2 2Q31 10 21 21Q11 30 2 2Z"/>
  <path stroke="#fff5cf" d="M8 7L13 9M13 18L16 15"/>`,2,2,'pointer')
}
const islandCursor=carrotCursor('#ff914d'),skillCursor=carrotCursor('#ffdf45')
$('fx').onpointermove=e=>{
 if(e.pointerType!=='mouse')return
 const ready=phase==='ready'||charge===cost||rush
 $('fx').style.cursor=pointer(e)!=null?trackCursor:inHome(e)?(ready?skillCursor:islandCursor):'default'
}
$('fx').onpointerdown=e=>{let a=pointer(e);if(a!=null)place(a);else if(inHome(e))skill()}
onkeydown=e=>{if($("board").open)return;if(!paused&&!defeat&&['KeyE','KeyA'].includes(e.code)){chooseMode(e.code.slice(3));return}if(phase==='lost'){if(e.code==='Space'){e.preventDefault();if(!e.repeat)begin()}return}if(e.code==='Space'&&!paused){e.preventDefault();if(!e.repeat)skill()}if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();if(!e.repeat)toggle()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&active&&phase!=='ready')toggle()})
let last=performance.now()
function frame(now){
 let dt=Math.min(.09,(now-last)/1000);last=now
 if(!paused&&phase!=='lost'){for(let left=dt;left>0;left-=1/120)step(Math.min(left,1/120));updateMusic();draw(dt)}
 requestAnimationFrame(frame)
}
onresize=resize;resize();reset();phase='ready';icon()
for(const b of $('modes').children)b.onclick=()=>chooseMode(b.dataset.mode)
chooseMode(mode,false);requestAnimationFrame(frame)
