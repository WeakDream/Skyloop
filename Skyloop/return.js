const journey=(()=>{
 const root=group(scene)
 root.visible=false
 const ox=group(root),calf=world.userData.calf.clone()
 ox.add(calf);calf.rotation.y=0
 ox.scale.setScalar(1.13)
 const hooves=[-1,1].map(side=>ball(ox,0x3c2330,side*.31,.11,.28,.19,.16,.27))
 const grip=group(ox,0,1,1.05)
 for(const j of [-1,1]){
  const arm=group(ox,j*.38,.89,.71)
  ball(arm,0x733c2c,0,0,.07,.19,.18,.38)
  ball(grip,0x482c31,0,j*.18,0,.21,.16,.18)
 }
 cyl(grip,wood,0,0,0,.09,.09,1,8)
 box(grip,0xf9ad33,0,.45,0,1.05,.17,.25)
 box(grip,0x445278,0,1.52,0,.52,2.04,.17)
 box(grip,0xdaffff,0,1.54,0,.39,2.06,.2)
 box(grip,0x299ac7,0,1.54,0,.11,2.08,.22)
 cyl(grip,white,0,2.78,0,0,.36,.52,4).rotation.y=pi/4
 ball(grip,0xffbf38,0,-.5,0,.14)
 batch(grip)
 const rabbit=bunny.clone(),infected=group(rabbit)
 root.add(rabbit)
 const purple=new T.Color(0x9220c9)
 rabbit.traverse(m=>{
  if(!m.isMesh)return
  m.material=m.material.clone()
  m.material.color.lerp(purple,.57)
  if(m.position.z===.454){m.material.color.setHex(0xff153a);m.material.emissive.setHex(0xfc1134);m.scale.multiplyScalar(1.65)}
 })
 for(let i=0;i<5;i++){
  const gem=group(infected,(i-2)*.21,1.3,-.19)
  gem.rotation.z=(2-i)*.25
  cyl(gem,i%2?0x6820ae:0xb02bff,0,.17,0,0,.21,.76,5)
 }
 for(const j of [-1,1])box(infected,0xf02e64,j*.25,1.07,.48,.28,.073,.12).rotation.z=j*.34
 box(infected,0x6619a0,0,.67,-1.03,.38,.12,1.74)
 batch(infected)
 const curseMaterials=[],restoredFur=new T.Color(0xffefe4)
 rabbit.traverse(m=>{
  if(m.isMesh&&!curseMaterials.some(entry=>entry[0]===m.material))
   curseMaterials.push([m.material,m.material.color.clone()])
 })
 const sectors=32,stepAngle=tau/sectors
 const road=Array.from({length:sectors},(_,i)=>{
  const geo=new T.RingGeometry(6.96,9.04,10,1,-stepAngle/2+.004,stepAngle-.008)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,opacity:.66,depthWrite:false}))
  root.add(m);m.rotation.x=-pi/2;m.position.y=.098
  return m
 })
 const mobs=Array.from({length:12},()=>{
  const g=slime();root.add(g)
  return {g,a:0,on:false}
 })
 const mark=target.clone()
 root.add(mark)
 const head=calf.children[world.userData.calf.children.indexOf(world.userData.head)]
 const holdTime=.13,dashTime=1.12,recovery=.78,flight=.46
 let state,round,hp,crystals,cleansed,energy,held,owner
 let swing,heavy,power,freeze,noticeText,noticeLeft,attacking,bound
 let hitTime,moveTime,burstTime,dash,slow,cool,chain,queued,lean,paceNow
 let hop,comboJumps,aimAt,leapFrom
 const remaining=()=>sectors-cleansed.size
 function message(s,d=.72){noticeText=s;noticeLeft=d}
 function cancel(){owner=null;held=dash=slow=queued=0}
 function spawnMob(a){
  const m=mobs.find(o=>!o.on)
  if(m)Object.assign(m,{a,on:true,fly:0,age:0,squash:0})
  return m
 }
 function planJump(){
  const duration=.86-.025*round
  hop={t:0,duration,from:boss,to:boss+duration*(1.29+round*.065+Math.min(3,comboJumps)*.095),placed:false}
 }
 function startRound(){
  stage=chapterEnd-1-round;hero=2.17;boss=hero-3.8;centerView()
  hp=3;crystals=3;energy=0;cleansed=new Set()
  cancel();cool=chain=lean=swing=power=freeze=noticeLeft=attacking=hitTime=moveTime=burstTime=comboJumps=0
  heavy=false;bound=null;state='run';phase='duel';paceNow=.72
  for(const m of mobs)m.on=false
  for(const a of [.69,1.65,2.62])spawnMob(hero+a).age=1
  planJump()
  zoom=1;projection();cam.zoom=1;cam.position.set(0,36,31)
 }
 function restart(){startRound();state='ready';phase='ready';draw()}
 function change(second){
  if(second===returnMode)return
  cancel();returnMode=second
  document.body.classList.toggle('duel',second)
  $('outward').setAttribute('aria-pressed',String(!second))
  $('returning').setAttribute('aria-pressed',String(second))
  root.visible=second;world.userData.workshop.visible=!second
  reset();phase='ready'
  $('fx').style.cursor=second?'pointer':'default'
  if(second){
   pool.forEach(remove);round=0;restart()
   for(const o of [bunny,demon,target,hs,bs,...pickups.flatMap(p=>[p.model,p.shade])])o.visible=false
   $('tip').hidden=false;$('modes').style.visibility='visible'
  }else{
   for(const layer of world.userData.districts)layer.position.y=0
   bunny.visible=hs.visible=true;scene.background.setHex(0x45cedd)
   world.userData.track.children[0].children[0].material.color.setHex(0xffffff)
  }
  centerView();window.onresize();chooseMode(mode,false)
 }
 function start(){
  if(paused)return
  sound()
  if(state==='ready'||state==='lost'||state==='won'){
   round=0;startRound();message('斩碎污染 · 带小兔回家',1.3)
  }
 }
 function cleanse(a,width){
  const mid=Math.round(wrap(a)/stepAngle)
  for(let k=-width;k<=width;k++)cleansed.add((mid+k+sectors)%sectors)
 }
 function purify(){
  if(!crystals)return
  crystals--;freeze=.14;burstTime=.55;cleanse(hero,4)
  tone(880,.25);tone(1318,.32,'triangle',.08)
  message(crystals?'击碎结晶！':'小兔已净化',1)
 }
 const canHitBoss=()=>crystals>0&&(!bound||bound.vulnerable&&bound.t>.47)&&(!attacking||attacking<.28)
 const inReach=(a,reach)=>diff(a,hero)>=-.16&&diff(a,hero)<=reach
 function bounceAhead(dist,height,vulnerable=false){
  bound={t:0,start:boss,dist,height,vulnerable};attacking=0;hop=null;comboJumps=0
 }
 function slash(){
  heavy=!!(dash||power)
  const reach=heavy?1.04:.56
  swing=.29;dash=slow=held=queued=0
  tone(heavy?140:230,.14,'triangle')
  let count=0
  for(const m of mobs){
   if(!m.on||!inReach(m.a,reach))continue
   m.on=false;count++;cleanse(m.a,heavy?3:1)
  }
  if(count){
   energy=Math.min(5,energy+count)
   soundtrack?.stomp(energy)
   freeze=.034;cleanse(hero,2)
  }
  const bossHit=canHitBoss()&&inReach(boss,reach)
  if(bossHit){
   purify();bounceAhead(2.05,3.3)
  }
  if(count||bossHit){
   cool=0;chain++
   if(!bossHit)message((chain>1?chain+' 连斩':'命中')+' · 再冲！',.55)
  }else{
   chain=0
   if(heavy&&!power)cool=recovery
  }
 }
 const key=$('combatKey'),arc=$('chargeArc')
 const actionLabels={sword:'按住拖刀冲刺',windup:'准备冲刺',dash:'冲刺中，松手挥砍',hit:'松手斩击',cool:'冲刺恢复中',ready:'可继续冲刺',swing:'挥剑中'}
 function updateKey(){
  key.hidden=state!=='run'
  if(key.hidden)return
  let action=chain||power?'ready':'sword',fraction=chain?1:0
  if(dash){action=slow?'hit':'dash';fraction=dash/dashTime}
  else if(swing>.14){action='swing';fraction=(.29-swing)/.15}
  else if(cool){action='cool';fraction=1-cool/recovery}
  else if(owner!==null){action='windup';fraction=held/(chain?.075:holdTime)}
  if(key.dataset.action!==action){
   key.dataset.action=action
   key.setAttribute('aria-label',actionLabels[action])
  }
  arc.setAttribute('stroke-dashoffset',100*(1-unit(fraction)))
 }
 function press(e){
  if(paused||owner!==null||e&&e.button!==0)return
  if(state!=='run'){start();return}
  if(energy===5&&!power&&e&&e.currentTarget!==key&&inHome(e)){
   energy=0;power=5;cool=0;burstTime=.6;message('大地觉醒！');soundtrack?.cue('rush');return
  }
  owner=e?e.pointerId:'key';held=queued=0
  if(e)e.currentTarget.setPointerCapture(e.pointerId)
 }
 function release(id){
  if(owner!==id)return
  owner=null
  if(state==='run'&&!paused){
   if(swing>.14)queued=true
   else slash()
  }
  held=0
 }
 function step(dt){
  if(state!=='run'&&state!=='move')return
  if(freeze>0){freeze=Math.max(0,freeze-dt);return}
  time+=dt
  if(state==='move'){
   moveTime+=dt
   if(moveTime>=2.4){
    if(round===chapterEnd-1){state='won';phase='won';moveTime=0}
    else{round++;startRound();message('向内圈进发')}
   }
   return
  }
  noticeLeft-=dt;hitTime=Math.max(0,hitTime-dt);burstTime=Math.max(0,burstTime-dt)
  swing=Math.max(0,swing-dt);power=Math.max(0,power-dt)
  cool=Math.max(0,cool-dt);slow=Math.max(0,slow-dt)
  if(queued&&swing<=.14)slash()
  if(owner!==null&&!dash){
   held+=dt
   if(held>=(chain?.075:holdTime)&&!cool&&swing<=(chain?.19:.14)){
    dash=dashTime;swing=0;tone(310,.09,'triangle')
   }
  }
  lean+=((dash?1:0)-lean)*(1-Math.exp(-18*dt))
  const speed=slow?.67:dash?(power?3.4:2.73):power?2.18:.72
  paceNow+=(speed-paceNow)*(1-Math.exp(-dt*(slow?35:14)))
  hero+=paceNow*dt
  if(mode==='E')turn=hero-1.19
  if(dash||power||!crystals)cleanse(hero,0)
  for(const m of mobs){
   if(!m.on)continue
   m.age+=dt;m.squash=Math.max(0,m.squash-dt)
   if(m.fly){
    m.fly=Math.max(0,m.fly-dt)
    m.a=m.from+.68*(1-(m.fly/flight)**2)
   }else if(dash&&inReach(m.a,.23)&&diff(m.a,hero)>-.04){
    m.from=m.a;m.fly=flight;slow=.43;paceNow=.79
    tone(105,.11,'triangle')
   }
  }
  // Auto-finish at the end of a charge. A new press spends the earned dash.
  if(dash){
   if(dash<=dt){owner=null;slash()}
   else dash-=dt
  }
  if(bound){
   bound.t+=dt
   const f=unit(bound.t/.78)
   boss=bound.start+(hero+bound.dist-bound.start)*smooth(f)
   if(f>=1){
    boss=hero+bound.dist-tau;bound=null
    if(hp<=0){state='lost';phase='down';cancel();return}
    if(crystals)planJump()
   }
  }else if(!crystals){
   boss=hero+.9
  }else if(attacking){
   attacking=Math.max(0,attacking-dt)
   boss=leapFrom+(aimAt-leapFrom)*(1-attacking/.8)
   if(!attacking){
    if(hero-boss<.32&&!dash&&!power){
     hp--;hitTime=.42;chain=0;tone(100,.23,'sawtooth');message('受击！')
    }else message('闪过扑击！')
    bounceAhead(.76,2.45,true)
   }
  }else if(hero-boss>=tau-.15){
   purify();bounceAhead(1.82,2.9)
  }else{
   hop.t+=dt
   const f=unit(hop.t/hop.duration)
   boss=hop.from+(hop.to-hop.from)*f
   if(!hop.placed&&f>=.42){
    hop.placed=true
    if(!mobs.some(m=>m.on&&Math.abs(diff(m.a,hop.to))<.22))spawnMob(hop.to)
   }
   if(f>=1){
    const pad=mobs.find(m=>m.on&&!m.fly&&Math.abs(diff(m.a,boss))<.22)
    if(pad){
     comboJumps++
     if(comboJumps%2===1)pad.squash=.35
     else pad.on=false
     tone(410+Math.min(5,comboJumps)*55,.08,'triangle')
    }else comboJumps=0
    if(hero-boss<=1.02){
     attacking=.8;leapFrom=boss;aimAt=hero+.68;hop=null;tone(330,.17,'triangle')
    }else planJump()
   }
  }
  if(!crystals&&!remaining()&&!bound){
   state='move';cancel();moveTime=0;power=0;soundtrack?.cue('move')
  }
 }
 function music(){
  if(!soundtrack||paused||document.hidden)return
  soundtrack.schedule({mode:state==='run'?((power||dash)?'rush':'run'):state==='move'?'move':'ready',combo:energy,danger:attacking?1:0})
 }
 function draw(){
  const moving=state==='move',f=unit(moveTime/2.4)
  const retreat=smooth((f-.22)/.7),advance=moving&&stage>0
  const d=world.userData
  animateHome(world,stage,0,time)
  if(advance){
   for(const [i,layer] of d.districts.entries()){
    if(i===stage){
     layer.position.y=-4*smooth(f/.53)
    }else if(i<stage)layer.scale.multiplyScalar(1+retreat*(1/districtScale-1))
   }
  }else for(const layer of d.districts)layer.position.y=0
  zoom=1-.13*sin(pi*f)**2
  projection()
  cam.position.x=hitTime?.16*sin(time*95)*hitTime:0
  cam.updateMatrixWorld()
  const taint=remaining()/sectors
  scene.background.setRGB(.057+.06*taint,.615-.33*taint,.705-.21*taint)
  d.track.children[0].children[0].material.color.setRGB(1-.19*taint,1-.34*taint,1)
  for(const [i,m] of road.entries()){
   m.rotation.order='YXZ';m.rotation.y=-viewAngle(i*stepAngle)
   m.material.color.setHex(cleansed.has(i)?0x48ebbb:i%2?0x722ba0:0x8742c0)
   m.material.opacity=cleansed.has(i)?.45:.71
  }
  const cut=1-swing/.29
  const stride=state!=='run'?0:sin(time*23)
  const rr=R*(1-.31*sin(f*pi)**2)
  at(ox,viewAngle(hero),rr,.15+Math.abs(stride)*.14+sin(pi*f)*2.6)
  ox.rotation.y=heading(viewAngle(hero))
  hooves.forEach((foot,i)=>{
   const swingStep=stride*(i?1:-1)
   foot.position.z=.25+.32*swingStep
   foot.position.y=.11+.14*Math.max(0,swingStep)
  })
  calf.rotation.x=.08+lean*.36+stride*.04
  head.rotation.x=.87*lean
  calf.rotation.z=stride*.055
  calf.rotation.y=swing?.74*sin(pi*cut):0
  grip.rotation.order='YXZ'
  grip.rotation.y=swing?-2.72+4.15*smooth(Math.min(1,cut*1.5)):-.54-2.18*lean
  grip.rotation.x=swing?1.38:.92+.89*lean+stride*.04
  grip.position.set(-.79*lean,.97-.16*lean,.94-.7*lean)
  grip.scale.setScalar(power?1.38:1)
  const jump=hop?unit(hop.t/hop.duration):0
  const airborne=bound?bound.height*sin(pi*unit(bound.t/.78)):attacking?3.2*sin(pi*attacking/.8):crystals?2.05*sin(pi*jump):.64*Math.abs(sin(time*6))
  mark.visible=!!hop&&state==='run'
  if(mark.visible){
   at(mark,viewAngle(hop.to),R,.16)
   mark.rotation.y=time*2;mark.scale.setScalar(1+.09*sin(time*9))
  }
  at(rabbit,viewAngle(boss),R,.17+airborne)
  rabbit.rotation.y=heading(viewAngle(boss))
  rabbit.rotation.x=attacking?-.45:bound?.38:.24*cos(jump*pi)
  rabbit.scale.setScalar(crystals?1.36:1)
  infected.visible=crystals>0
  for(const [mat,original] of curseMaterials){
   mat.color.copy(original)
   if(!crystals)mat.color.lerp(restoredFur,.78)
  }
  for(const m of mobs){
   m.g.visible=m.on&&!moving
   if(!m.g.visible)continue
   const loft=sin(pi*m.fly/flight)
   at(m.g,viewAngle(m.a),R,.12+1.7*loft)
   m.g.rotation.x=loft*1.2
   m.g.scale.setScalar(.18+.82*smooth(unit(m.age/.14)))
   m.g.scale.y*=1+.14*sin(time*5+m.a)-.24*loft-.73*(m.squash/.35)**2
  }
  waves.position.x=sin(time*.57)*.45
  render.render(scene,cam)
  ctx.clearRect(0,0,W,H);ctx.save()
  const u=H/(cam.top-cam.bottom),[x,y]=point(hero,.14,rr),[bx,by]=point(boss,.14)
  function oval(a,b,r,color,width=2,portion=1,height=.74){
   ctx.beginPath();ctx.ellipse(a,b,r,r*height,0,-pi/2,-pi/2+tau*portion)
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  ctx.lineCap='round'
  if(dash){
   if(slow){
    const f=1-slow/.43
    const [cx,cy]=point(hero+.22,.79)
    ctx.save();ctx.globalAlpha=1-f
    ctx.strokeStyle='#fff696';ctx.lineWidth=3
    for(let i=0;i<8;i++){
     const a=i*pi/4,r=u*(.18+f*1.3)
     ctx.beginPath();ctx.moveTo(cx+r*cos(a),cy+r*sin(a))
     ctx.lineTo(cx+(r+.36*u)*cos(a),cy+(r+.36*u)*sin(a));ctx.stroke()
    }
    ctx.restore()
   }
   for(const side of [-1,1]){
    ctx.beginPath()
    for(let i=0;i<12;i++){
     const [a,b]=point(hero-i*.039,.34,R+side*(.56+i*.024))
     if(!i)ctx.moveTo(a,b);else ctx.lineTo(a,b)
    }
    ctx.strokeStyle=slow?'#ffe083':'#9bfbff';ctx.lineWidth=3;ctx.stroke()
   }
  }
  if(crystals){
   if(mark.visible){
    const [mx,my]=point(hop.to,1.48)
    label(hop.placed?'踩！':'放怪 ↓',mx,my,'#fff299',13)
    if(comboJumps)label(comboJumps+' 连跳',bx,by+1.45*u,'#fff299',12)
   }
   oval(bx,by,u*.79,'#470c6888',5)
   const [ax,ay]=point(boss,airborne+2.9)
   label('◆'.repeat(crystals),ax,ay,'#ff99ff',12)
  }
  if(state==='run'){
   const reach=dash||power?1.04:.56
   for(const m of mobs)if(m.on&&inReach(m.a,reach)){
    const [mx,my]=point(m.a,.15)
    oval(mx,my,.73*u,'#fff49c',2)
   }
   if(canHitBoss()&&inReach(boss,reach))oval(bx,by,u*1.12,'#ffe071',3)
  }
  if(attacking){
   const [tx,ty]=point(aimAt,.14)
   oval(tx,ty,u*(1.15+attacking*1.95),'#ff577f',3)
   label('冲刺躲避！',tx,ty-2*u,'#ffdf84',15)
  }
  ctx.shadowBlur=0
  if(swing){
   const length=heavy?1.04:.56
   for(let i=0;i<15;i++){
    const v=(i+1)/15,a=hero+length*v
    const [sx,sy]=point(a,.86+sin(pi*v)*.49,R+(cut-.5)*2.7*v)
    if(!i){ctx.beginPath();ctx.moveTo(x,y-u)}
    ctx.lineTo(sx,sy)
   }
   ctx.globalAlpha=1-cut
   ctx.lineWidth=heavy?15:9;ctx.strokeStyle=heavy?'#ffaa31':'#50caff';ctx.stroke()
   ctx.lineWidth=4;ctx.strokeStyle='#fffbd0';ctx.stroke();ctx.globalAlpha=1
  }
  if(burstTime){
   ctx.globalAlpha=Math.min(1,burstTime*3)
   oval(x,y,u*(1+(.6-burstTime)*9),'#ffe761',4)
   for(let i=0;i<16;i++){
    const a=i*tau/16,r=u*(.6-burstTime)*7
    ctx.beginPath();ctx.moveTo(x+cos(a)*r,y+sin(a)*r)
    ctx.lineTo(x+cos(a)*(r+u*.6),y+sin(a)*(r+u*.6));ctx.stroke()
   }
   ctx.globalAlpha=1
  }
  if(state==='run'&&(energy===5||power)){
   const [cx,cy]=point(0,0,0)
   oval(cx,cy,u*6,'#ffe771',4,power?power/5:1)
   if(!power)label('点击觉醒',cx,cy+u*2.55,'#ffed8e',16)
  }
  if(noticeLeft>0&&!attacking&&!slow&&state==='run')label(noticeText,W/2,H*.33,'#fff198',19)
  if(moving||state==='won'||state==='lost'){
   ctx.fillStyle='#19224555';ctx.fillRect(0,0,W,H)
   label(moving?chapters[stage]+' · 净化完成':state==='won'?'风车又转起来了':'小牛倒下了',W/2,H*.38,'#fff5ba',23)
  }
  ctx.restore()
  $('region').textContent=chapters[stage]
  $('purity').textContent=Math.round(100*(1-taint))+'%'
  $('cleanTrack').firstElementChild.style.width=(1-taint)*100+'%'
  $('guardTrack').firstElementChild.style.width=(cool?1-cool/recovery:dash?dash/dashTime:1)*100+'%'
  $('life').textContent='♥'.repeat(hp)+'♡'.repeat(3-hp)
  $('curse').textContent='◆'.repeat(crystals)+'◇'.repeat(3-crystals)
  $('might').textContent=power?power.toFixed(1)+'s':energy+'/5'
  updateKey()
  const button=$('goBattle')
  button.hidden=state==='run'||moving
  button.textContent=state==='ready'?'拔剑出发':state==='won'?'重温归途':'再战一次'
  $('tip').className='tip'+(attacking?' warn':slow||chain||power?' hot':'')
  $('tip').textContent=state==='won'?'你和小兔一起回到了风车岛':state==='lost'?'小兔扑击时，按住冲刺':moving?'驱散污染 · 返回家园':slow?'撞飞！松手追斩':attacking?'按住冲刺躲避':dash?'松手向前挥砍':cool?'冲刺恢复中 · 可提前按住':chain?'命中！按住继续冲刺':!crystals?'冲刺净化剩余路段':energy===5?'点击家园觉醒':'按住拖刀冲刺 · 松手挥砍'
 }
 $('outward').onclick=()=>change(false)
 $('returning').onclick=()=>change(true)
 $('goBattle').onclick=start
 key.onpointerdown=e=>{e.preventDefault();press(e)}
 key.oncontextmenu=e=>e.preventDefault()
 for(const surface of [key,$('fx')]){
  surface.addEventListener('pointerup',e=>release(e.pointerId))
  for(const type of ['pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{
   if(owner===e.pointerId)cancel()
  })
 }
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&returnMode)release('key')})
 window.addEventListener('blur',cancel)
 return {press,cancel,draw,step,music,restart(){round=0;restart()}}
})()
