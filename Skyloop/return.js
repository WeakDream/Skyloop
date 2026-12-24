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
  ball(arm,0x482c31,0,j*.18,0,.21,.16,.18)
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
 const mark=target.clone(),anvil=group(root),hammer=group(ox,0,1.18,.84)
 root.add(mark)
 cyl(anvil,wood,0,.29,0,.55,.63,.58,8)
 box(anvil,0x293751,0,.65,0,1.34,.18,.84)
 box(anvil,0x445976,0,.92,0,.72,.45,.62)
 box(anvil,0x27334b,0,1.18,0,1.72,.28,.84)
 box(anvil,0xbbe3f9,0,1.34,0,1.74,.08,.85)
 cyl(anvil,0x617995,-1.08,1.17,0,.04,.24,.62,6).rotation.z=pi/2
 const billet=box(anvil,0xff9a24,0,1.45,0,1.55,.16,.4)
 cyl(hammer,wood,0,.71,0,.088,.105,1.69,8)
 box(hammer,0x27334b,0,1.55,0,.86,.63,.68)
 box(hammer,0xffb931,0,1.55,0,.92,.22,.73)
 box(hammer,0xd9f4ff,0,1.55,.35,.83,.56,.11)
 batch(hammer)
 const key=$('combatKey'),arc=$('chargeArc')
 const pattern=[3,4,5,5.5,7,7.5,8]
 const pulses=[0,1,2,...pattern]
 const goalCuts=4,impactTime=1.85
 const remaining=()=>sectors-cleansed.size
 let round,state,modeTime,moveTime,hp,crystals,cleansed,beat,nextBeat,quality,cuts
 let swing,hitTime,flashTime,feedback,feedbackTime,hop,lift,blocked,fromBoss,owner
 const forgeAngle=()=>hero+.32
 const reach=()=>.55+quality*.035
 const windowSize=()=>.42+quality*.025
 const tier=()=>quality>=9?'金焰剑':quality>=5?'精钢剑':'铁剑'
 function message(t,d=.52){feedback=t;feedbackTime=d}
 function cancel(){owner=null}
 function enter(next){
  state=next;modeTime=0;swing=lift=feedbackTime=0
  for(const m of mobs)m.on=false
 }
 function forge(){
  enter('forge');quality=cuts=nextBeat=0;beat=.65-round*.035
  boss=hero+2.5
  pattern.forEach((tick,i)=>{
   const due=tick*beat
   Object.assign(mobs[i],{due,on:true,hit:false,a:forgeAngle()+due,stack:i===3,shield:i>=4})
  })
 }
 function startRound(){
  stage=chapterEnd-1-round;hero=2.17;centerView()
  hp=crystals=3;cleansed=new Set()
  hitTime=moveTime=flashTime=0;blocked=false
  zoom=1;projection();cam.zoom=1;cam.position.set(0,36,31)
  phase='duel';forge()
 }
 function restart(){round=0;startRound();state='ready';phase='ready';draw()}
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
  if(['ready','lost','won'].includes(state)){round=0;startRound()}
 }
 function nearest(){
  let best=null
  for(const m of mobs)if(m.on&&(!best||Math.abs(m.due-modeTime)<Math.abs(best.due-modeTime)))best=m
  return best
 }
 function press(e){
  if(paused||owner!==null||e&&e.button!==0)return
  if(phase!=='duel'){start();return}
  if(swing>.055||lift>0)return
  owner=e?e.pointerId:'key'
  if(e)e.currentTarget.setPointerCapture(e.pointerId)
  if(state==='forge'){
   swing=.28
   const m=nearest(),delta=m?modeTime-m.due:Infinity
   if(Math.abs(delta)>.19){tone(135,.09);message(delta<0?'早了':'晚了',.27);return}
   const perfect=Math.abs(delta)<=.086
   m.on=false;m.hit=true;quality+=perfect?2:1;flashTime=.32
   message(perfect?'完美！ +2':'锻打 +1',.38)
   soundtrack?.clang(perfect)
  }else if(state==='chase'){
   swing=.32;tone(168,.13,'triangle')
   const m=mobs.find(m=>m.on&&m.a-hero>=-.14&&m.a-hero<=reach())
   if(m){
    m.on=false;cuts++;flashTime=.24
    soundtrack?.stomp(cuts+2);message(cuts+' 连斩',.36)
    if(cuts===goalCuts){fromBoss=boss;enter('guard');soundtrack?.cue('strike')}
   }
  }else if(state==='guard'){
   lift=windowSize();tone(432,.12,'triangle')
   if(impactTime-modeTime>lift){lift=Math.min(.29,impactTime-modeTime-.01);message('早了，等金圈',.28)}
  }
 }
 function release(id){if(owner===id)cancel()}
 function pad(a){
  const m=mobs.find(m=>!m.on)
  if(m)Object.assign(m,{a,on:true,stack:false,shield:false})
 }
 function chase(){
  enter('chase');hop=0;boss=hero+2.5
  pad(hero+1.25);message(tier()+' · 出炉！',.72)
  soundtrack?.cue('move')
 }
 function impact(){
  blocked=lift>0
  enter('rebound')
  if(blocked){
   crystals--;flashTime=.48;soundtrack?.clang(true)
   const end=Math.round(sectors*(3-crystals)/3)
   while(cleansed.size<end)cleansed.add((Math.round(2.17/stepAngle)+cleansed.size)%sectors)
   message(crystals?'挡住了！回炉再铸':'净化完成！',1)
  }else{
   hp--;hitTime=.42;tone(98,.38,'sawtooth');message('踩击命中 · 回炉再铸',1)
  }
 }
 function step(dt){
  if(phase!=='duel')return
  time+=dt;modeTime+=dt
  swing=Math.max(0,swing-dt);lift=Math.max(0,lift-dt)
  hitTime=Math.max(0,hitTime-dt);flashTime=Math.max(0,flashTime-dt);feedbackTime-=dt
  if(state==='forge'){
   for(const m of mobs)if(m.on){
    m.a=forgeAngle()+Math.max(0,m.due-modeTime)
    if(modeTime>m.due+.19){m.on=false;message('漏拍',.23)}
   }
   if(modeTime>pattern[pattern.length-1]*beat+.46)chase()
  }else if(state==='chase'){
   const speed=1.36+.075*round
   hero+=speed*dt;boss=hero+2.5;hop+=speed*dt/1.25
   if(mode==='E')turn=hero-1.19
   if(hop>=1){hop--;pad(boss-1.25)}
   for(const m of mobs)if(m.on&&m.a<hero-.14){m.on=false;message('下一只',.25)}
  }else if(state==='guard'){
   boss=fromBoss+(hero-fromBoss)*smooth(unit(modeTime/impactTime))
   if(modeTime>=impactTime)impact()
  }else if(state==='rebound'){
   boss=hero+2.5*smooth(unit(modeTime/1.12))
   if(modeTime>=1.12){
    if(!hp){state='lost';phase='down'}
    else if(!crystals){enter('move');soundtrack?.cue('move')}
    else forge()
   }
  }else if(state==='move'){
   moveTime=modeTime
   if(moveTime>=2.4){
    if(round===chapterEnd-1){state='won';phase='won';moveTime=0}
    else{round++;startRound()}
   }
  }
 }
 function music(){
  if(!soundtrack||paused||document.hidden)return
  if(state==='forge'){
   // Schedule only the upcoming beat so pause and restart remain responsive.
   while(nextBeat<pulses.length&&pulses[nextBeat]*beat-modeTime<=.105){
    const tick=pulses[nextBeat++]
    soundtrack.forgeBeat(tick,Math.max(0,tick*beat-modeTime))
   }
  }else soundtrack.schedule({mode:state==='chase'?'run':state==='guard'?'rush':'ready',combo:cuts,danger:state==='guard'?1:0})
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
  const forging=state==='forge'||state==='ready',running=state==='chase',defending=state==='guard'
  const left=impactTime-modeTime,hot=defending&&left<=windowSize()
  const strike=forging?swing/.28:swing/.32
  const stride=running?sin(time*20):0,rr=R*(1-.31*sin(f*pi)**2)
  at(ox,viewAngle(hero),rr,.15+Math.abs(stride)*.14+sin(pi*f)*2.6)
  ox.rotation.y=heading(viewAngle(hero))
  hooves.forEach((foot,i)=>foot.position.z=.25+.31*stride*(i?1:-1))
  calf.rotation.x=.08+strike*.18+stride*.065
  calf.rotation.y=running?.82*sin(pi*strike):0
  hammer.visible=anvil.visible=forging;grip.visible=!forging
  hammer.rotation.x=.23+1.23*smooth(unit(strike*1.55))
  at(anvil,viewAngle(forgeAngle()),R,.12)
  anvil.rotation.y=heading(viewAngle(forgeAngle()))
  billet.scale.x=.28+.72*quality/14
  billet.material.color.setHex(quality>=9?0xffed69:0xff8c24)
  grip.rotation.order='YXZ'
  grip.rotation.y=lift?1.57:running&&swing?1.75-3.42*strike:-.62
  grip.rotation.x=lift?pi/2:running&&swing?1.38:.71+stride*.04
  grip.position.set(lift?-1.42:0,lift?2.48:.98,lift?.26:.94)
  grip.scale.setScalar(.84+quality*.038)
  const air=defending?5.3*sin(pi*unit(modeTime/impactTime))+(lift?2.78:1.85)*unit(modeTime/impactTime):state==='rebound'?3.6*sin(pi*unit(modeTime/1.12))+(blocked?2.78:1.85)*(1-unit(modeTime/1.12)):running?1.88*sin(pi*hop):.28*Math.abs(sin(time*4))
  at(rabbit,viewAngle(boss),R,.17+air)
  rabbit.rotation.y=heading(viewAngle(boss))+(running?0:pi)
  rabbit.rotation.x=defending?.42:0
  mark.visible=forging||running
  if(mark.visible){
   at(mark,viewAngle(forging?forgeAngle():hero+reach()*.47),R,.17)
   mark.rotation.y=time*2;mark.scale.setScalar(forging?1.32:1.13)
  }
  rabbit.scale.setScalar(crystals?1.36:1)
  infected.visible=crystals>0
  for(const [mat,original] of curseMaterials){
   mat.color.copy(original)
   if(!crystals)mat.color.lerp(restoredFur,.78)
  }
  const next=forging?nearest():null
  const upcoming=next?next.due-modeTime:99
  const visible=[]
  for(const [i,m] of mobs.entries()){
   m.g.visible=m.on&&(forging||running)
   if(!m.g.visible)continue
   let a=m.a,h=.16
   if(forging){
    const first=m.stack?mobs[2]:m.shield?mobs.find(o=>o.on&&o.shield):m
    if(m.shield&&m!==first){m.g.visible=false;continue}
    if(m.shield||m.stack)a=(m.stack?mobs[2]:mobs[4]).a
    if(m.stack&&!first.on)h+=.94*unit((m.due-modeTime)/(beat*.5))
    if(m.stack&&first.on)h+=.94
    const dist=Math.abs(a-forgeAngle())
    h+=1.47*smooth(unit(1-dist/.46))
   }
   const roll=forging?-Math.max(0,a-forgeAngle()-.24)*6:0
   h+=.41*(1-cos(roll))
   at(m.g,viewAngle(a),R,h)
   m.g.rotation.set(roll,heading(viewAngle(a))+pi,0,'YXZ')
   m.g.scale.setScalar(m.shield?1.34:1.06)
   visible.push([m,a,h])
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
  if(forging){
   const [ax,ay]=point(forgeAngle(),1.71)
   const onBeat=Math.abs(upcoming)<=.19
   oval(ax,ay,u*(.9+unit(upcoming/beat)*.92),onBeat?'#ffef57':'#ffb956',onBeat?5:2)
   for(const [m,a,h] of visible){
    const [mx,my]=point(a,h+.49)
    if(m.shield){
     oval(mx,my,u*.91,'#72eeff',3,1,1)
     label('盾 ×'+mobs.filter(o=>o.on&&o.shield).length,mx,my-u*1.13,'#82faff',13)
    }else if(m.stack&&mobs[2].on)label('双击',mx,my-u*.98,'#fff5a0',13)
   }
   const dots=pattern.length,space=Math.min(29,W/12)
   for(let i=0;i<dots;i++){
    const m=mobs[i]
    ctx.fillStyle=m===next?'#fff59a':m.on?'#d4fcff':m.hit?'#ffbd34':'#7b8596'
    ctx.beginPath();ctx.arc(W/2+(pattern[i]-5.5)*space,H*.46,m===next?7:4,0,tau);ctx.fill()
    ctx.strokeStyle='#293151';ctx.lineWidth=2;ctx.stroke()
   }
  }
  if(running){
   for(const [m,a] of visible)if(a-hero<=reach()){
    const [mx,my]=point(a,.17)
    oval(mx,my,u*.82,'#ffed65',3)
   }
  }
  if(defending){
   oval(x,y,u*(1.1+left*1.6),hot?'#ffe357':'#ff7170',4)
   if(lift)oval(x,y-2*u,1.35*u,'#c4fcff',4)
   label(hot?'举剑！':'小兔踩击',W/2,H*.45,hot?'#ffef76':'#ffe1db',24)
  }
  if(flashTime>0){
   const [sx,sy]=point(forging?forgeAngle():hero,forging?1.84:1.2)
   ctx.save();ctx.globalAlpha=unit(flashTime*4)
   for(let i=0;i<16;i++){
    const a=i*tau/16,r=u*(.48-flashTime)*(3+i%3)
    ctx.strokeStyle=i%2?'#ffb032':'#ffffb6';ctx.lineWidth=3
    ctx.beginPath();ctx.moveTo(sx+r*cos(a),sy+r*sin(a))
    ctx.lineTo(sx+(r+.4*u)*cos(a),sy+(r+.4*u)*sin(a));ctx.stroke()
   }
   ctx.restore()
  }
  if(running&&swing){
   ctx.beginPath()
   for(let i=0;i<=14;i++){
    const v=i/14,[a,b]=point(hero+reach()*v,.94,R+1.3*sin(pi*v))
    if(!i)ctx.moveTo(a,b);else ctx.lineTo(a,b)
   }
   ctx.strokeStyle=quality>=9?'#ffb834':'#76eaff';ctx.lineWidth=9*strike;ctx.stroke()
   ctx.strokeStyle='white';ctx.lineWidth=4*strike;ctx.stroke()
  }
  if(feedbackTime>0)label(feedback,W/2,H*.39,'#ffed8d',20)
  if(moving||state==='won'||state==='lost'){
   ctx.fillStyle='#19224555';ctx.fillRect(0,0,W,H)
   label(moving?chapters[stage]+' · 净化完成':state==='won'?'风车又转起来了':'小牛倒下了',W/2,H*.38,'#fff5ba',23)
  }
  ctx.restore()
  $('region').textContent=chapters[stage]
  $('purity').textContent=Math.round(100*(1-taint))+'%'
  $('cleanTrack').firstElementChild.style.width=(1-taint)*100+'%'
  $('life').textContent='♥'.repeat(hp)+'♡'.repeat(3-hp)
  $('curse').textContent='◆'.repeat(crystals)+'◇'.repeat(3-crystals)
  $('might').textContent=forging?'锻造 '+quality+'/14':running?'追击 '+cuts+'/'+goalCuts:tier()
  $('guardTrack').firstElementChild.style.width=100*(forging?quality/14:running?cuts/goalCuts:defending?unit(1-left/impactTime):1)+'%'
  key.hidden=phase!=='duel'||!(forging||running||defending)
  const hotKey=hot||forging&&Math.abs(upcoming)<=.19||running&&visible.some(([,a])=>a-hero<=reach())
  key.dataset.action=forging?'hammer':running?'sword':'block'
  key.classList.toggle('lit',!!hotKey)
  key.setAttribute('aria-label',forging?'落锤':running?'挥剑':'举剑格挡')
  arc.setAttribute('stroke-dashoffset',100*unit(forging?upcoming/beat:running?swing/.32:left/impactTime))
  const button=$('goBattle')
  button.hidden=phase==='duel'
  button.textContent=state==='ready'?'开炉打铁':state==='won'?'重温归途':'再战一次'
  $('tip').className='tip'+(hotKey?' hot':'')
  $('tip').textContent=state==='ready'?'金圈收紧时，按拍落锤':forging?(next?.shield?'破盾 · 连敲三拍':next===mobs[2]||next?.stack?'叠怪 · 连敲两拍':next?'史莱姆到砧上时点锤':'淬火出炉'):running?'追击 · 亮金圈时挥刀':defending?(hot?'现在点按举剑！':'等红圈变金再点按'):state==='lost'?'举剑可以挡住踩击':state==='won'?'你和小兔回到了风车岛':moving?'前往内圈':'重新铸剑'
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
