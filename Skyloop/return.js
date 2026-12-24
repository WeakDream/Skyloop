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
 let state,round,hp,crystals,cleansed,energy,stamina,held,owner,guardBreak
 let swing,heavy,power,boost,freeze,noticeText,noticeLeft,attacking,bound,speedUp
 let hitTime,windowLeft,moveTime,rabbitStep,refill,burstTime
 const remaining=()=>sectors-cleansed.size
 function message(s,d=.72){noticeText=s;noticeLeft=d}
 function cancel(){owner=null;held=0;windowLeft=0}
 function startRound(){
  stage=4-round;hero=2.17;boss=hero-3.8;centerView()
  hp=3;crystals=3;energy=0;stamina=1;cleansed=new Set()
  cancel();guardBreak=swing=power=boost=freeze=noticeLeft=attacking=speedUp=hitTime=moveTime=rabbitStep=burstTime=0
  heavy=false;bound=null;refill=1.4;state='run';phase='duel'
  for(const [i,m] of mobs.entries()){
   m.on=i<8;m.a=hero+[.6,.89,1.61,2.24,2.55,3.38,4.18,5.41][i]
  }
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
 function slash(counter=false){
  swing=.32;heavy=counter||power>0
  tone(heavy?140:230,.14,'triangle')
  let count=0
  for(const m of mobs){
   const ahead=diff(m.a,hero)
   if(!m.on||ahead<-.105||ahead>(heavy?1.22:.55))continue
   m.on=false;count++;cleanse(m.a,heavy?3:1)
  }
  if(count){
   energy=Math.min(5,energy+count);stamina=Math.min(1,stamina+.16*count)
   boost=.6;freeze=.045;cleanse(hero,1)
   soundtrack?.stomp(Math.min(energy+count,10))
   if(count>1)message('一剑 '+count+' 斩！')
  }
  if(heavy)cleanse(hero,2)
  if(counter){purify();if(bound)bound.dist=.62}
 }
 const holdTime=.22,counterTime=.72
 const key=$('combatKey'),arc=$('chargeArc')
 const actionLabels={sword:'轻点挥剑，按住格挡',windup:'蓄力中，松手挥剑',guard:'格挡中，松手收剑',counter:'松手反击',broken:'破防恢复中',ready:'觉醒中，连点挥剑',swing:'挥剑中'}
 function updateKey(){
  key.hidden=state!=='run'
  if(key.hidden)return
  let action=power?'ready':'sword',fraction=power?power/5:0
  if(guardBreak){action='broken';fraction=1-guardBreak}
  else if(windowLeft){action='counter';fraction=windowLeft/counterTime}
  else if(owner!==null){
   action=held<holdTime?'windup':'guard'
   fraction=held<holdTime?held/holdTime:stamina
  }else if(swing>.14){action='swing';fraction=(.32-swing)/.18}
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
   energy=0;power=5;burstTime=.6;message('大地觉醒！');soundtrack?.cue('rush');return
  }
  if(guardBreak||swing>.14)return
  owner=e?e.pointerId:'key';held=0
  if(e)e.currentTarget.setPointerCapture(e.pointerId)
 }
 function release(id){
  if(owner!==id)return
  const counter=windowLeft>0,cut=held<holdTime
  cancel()
  if(state==='run'&&!paused&&!guardBreak&&(counter||cut))slash(counter)
 }
 function rebound(dist,height){
  bound={t:0,start:boss,dist,height};attacking=0;speedUp=0
 }
 function impact(){
  const defended=owner!==null&&!guardBreak
  const perfect=defended&&held<=.2
  rebound(perfect?.64:defended?1.17:2.05,perfect?3.8:2.25)
  if(defended){
   cleanse(hero,perfect?4:2);freeze=.08
   if(perfect||energy===5){
    if(!perfect)energy=0
    windowLeft=counterTime;burstTime=.5;message(perfect?'完美格挡！松手反击':'松手反击！')
    tone(1175,.27)
   }else{
    stamina=Math.max(0,stamina-.24);message('格挡！');tone(440,.15)
   }
  }else{
   hp--;energy=Math.max(0,energy-2);hitTime=.55;freeze=.085
   message('受击！');tone(100,.3,'sawtooth')
  }
 }
 function step(dt){
  if(state!=='run'&&state!=='move')return
  if(freeze>0){freeze=Math.max(0,freeze-dt);return}
  if(windowLeft>0){windowLeft=Math.max(0,windowLeft-dt);dt*=.25}
  time+=dt
  if(state==='move'){
   moveTime+=dt
   if(moveTime>=2.4){
    if(round===4){state='won';phase='won';moveTime=0}
    else{round++;startRound();message('向内圈进发')}
   }
   return
  }
  noticeLeft-=dt;hitTime=Math.max(0,hitTime-dt);burstTime=Math.max(0,burstTime-dt)
  swing=Math.max(0,swing-dt);power=Math.max(0,power-dt);boost=Math.max(0,boost-dt)
  guardBreak=Math.max(0,guardBreak-dt);speedUp=Math.max(0,speedUp-dt)
  if(owner!==null){
   held+=dt
   if(!windowLeft)stamina=Math.max(0,stamina-dt*.255)
   if(stamina<=0){cancel();guardBreak=1;message('破防！')}
  }else stamina=Math.min(1,stamina+dt*.33)
  const speed=power?2.26:(owner!==null&&held>=holdTime?.41:.64)+(boost?.31:0)
  hero+=speed*dt
  if(mode==='E')turn=hero-1.19
  if(bound){
   bound.t+=dt
   const f=unit(bound.t/.78)
   boss=bound.start+(hero+bound.dist-bound.start)*smooth(f)
   if(f>=1){
    boss-=tau;bound=null;rabbitStep=0
    if(hp<=0){state='lost';phase='down';cancel();return}
   }
  }else if(!crystals){
   boss=hero+.9;rabbitStep+=dt*1.6
  }else if(attacking){
   attacking=Math.max(0,attacking-dt)
   boss=hero-.83*attacking/.95
   if(!attacking)impact()
  }else{
   const rabbitSpeed=1.25+.082*round+(speedUp?.32:0)
   const prev=boss
   boss+=rabbitSpeed*dt;rabbitStep+=dt*(speedUp?2.8:1.95)
   for(const m of mobs)if(m.on&&wrap(m.a-prev)<rabbitSpeed*dt){
    m.on=false;speedUp=1.1;rabbitStep=0
   }
   if(hero-boss<=.83){attacking=.95;tone(330,.17,'triangle');tone(495,.19,'triangle',.3)}
   else if(hero-boss>=tau){
    boss=hero;purify();rebound(1.4,2.5)
    power=0
   }
  }
  refill-=dt
  if(refill<=0){
   refill=.51
   const m=mobs.find(o=>!o.on)
   if(m)for(let i=0;i<8;i++){
    const a=hero+.83+rnd()*4.35
    if(!mobs.some(o=>o.on&&Math.abs(diff(o.a,a))<.25)){m.a=a;m.on=true;break}
   }
  }
  if(!crystals&&!remaining()&&!bound){
   state='move';cancel();moveTime=0;power=0;soundtrack?.cue('move')
  }
 }
 function music(){
  if(!soundtrack||paused||document.hidden)return
  soundtrack.schedule({mode:state==='run'?(power?'rush':'run'):state==='move'?'move':'ready',combo:energy,danger:attacking?1:0})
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
  const guarding=owner!==null
  const cut=1-swing/.32
  const stride=guarding||state!=='run'?0:sin(time*18)
  const rr=R*(1-.31*sin(f*pi)**2)
  at(ox,viewAngle(hero),rr,.15+Math.abs(stride)*.14+sin(pi*f)*2.6)
  ox.rotation.y=heading(viewAngle(hero))
  hooves.forEach((foot,i)=>{
   const swingStep=stride*(i?1:-1)
   foot.position.z=.25+.32*swingStep
   foot.position.y=.11+.14*Math.max(0,swingStep)
  })
  calf.rotation.x=guarding?-.16:.08+stride*.065
  calf.rotation.z=guardBreak?.38:stride*.055
  calf.rotation.y=swing?.9*sin(pi*cut):0
  grip.rotation.order='YXZ'
  grip.rotation.y=swing?-1.52+3.24*smooth(cut):guarding?0:-.54
  grip.rotation.x=swing?1.34:guarding?.06:.92+stride*.055
  grip.rotation.z=guarding?-.24:0
  grip.position.y=guarding?1.12:.97
  grip.position.z=guarding?1.05:.94
  grip.scale.setScalar(power?1.38:1)
  const airborne=bound?bound.height*sin(pi*unit(bound.t/.78)):attacking?3.2*sin(pi*attacking/.95):.91*Math.abs(sin(pi*rabbitStep))
  at(rabbit,viewAngle(boss),R,.17+airborne)
  rabbit.rotation.y=heading(viewAngle(boss))
  rabbit.rotation.x=attacking?-.45:bound?.38:.08*sin(rabbitStep*tau)
  rabbit.scale.setScalar(crystals?1.36:1)
  infected.visible=crystals>0
  for(const [mat,original] of curseMaterials){
   mat.color.copy(original)
   if(!crystals)mat.color.lerp(restoredFur,.78)
  }
  for(const m of mobs){
   m.g.visible=m.on&&!moving
   if(!m.g.visible)continue
   at(m.g,viewAngle(m.a),R,.12)
   m.g.scale.y=1+.14*sin(time*5+m.a)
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
  oval(x,y,u,guardBreak?'#ff6c75':'#78efff',3,stamina)
  if(crystals){
   if(speedUp>0&&!bound&&!attacking){
    ctx.save()
    for(let i=1;i<=9;i++){
     const [tx,ty]=point(boss-i*.04,.6+airborne*.72)
     ctx.globalAlpha=(10-i)/14
     ctx.fillStyle=i%2?'#f087ff':'#5a209b'
     ctx.beginPath();ctx.arc(tx,ty,(10-i)*.65,0,tau);ctx.fill()
    }
    ctx.restore()
   }
   oval(bx,by,u*.79,'#470c6888',5)
   const [ax,ay]=point(boss,airborne+2.9)
   label('◆'.repeat(crystals),ax,ay,'#ff99ff',12)
  }
  if(state==='run'&&!attacking){
   for(const m of mobs)if(m.on&&diff(m.a,hero)>-.1&&diff(m.a,hero)<(power?1.22:.55)){
    const [mx,my]=point(m.a,.15)
    oval(mx,my,.71*u,'#fff49c',2)
   }
  }
  if(guarding){
   ctx.shadowBlur=12;ctx.shadowColor='#5acfff'
   oval(x,y-u,1.26*u,windowLeft?'#ffe665':'#89f6ff',3,1,1)
  }
  if(attacking){
   const danger=attacking<.2
   const col=danger?'#ffe77e':'#ff577f'
   oval(x,y,u*(1.15+attacking*1.95),col,3)
   label(danger?'格挡！':'小兔扑击',x,y-3.45*u,col,16)
  }
  ctx.shadowBlur=0
  if(swing){
   const length=heavy?1.22:.55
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
  if(noticeLeft>0&&!attacking&&state==='run')label(noticeText,W/2,H*.33,'#fff198',19)
  if(moving||state==='won'||state==='lost'){
   ctx.fillStyle='#19224555';ctx.fillRect(0,0,W,H)
   label(moving?chapters[stage]+' · 净化完成':state==='won'?'风车又转起来了':'小牛倒下了',W/2,H*.38,'#fff5ba',23)
  }
  ctx.restore()
  $('region').textContent=chapters[stage]
  $('purity').textContent=Math.round(100*(1-taint))+'%'
  $('cleanTrack').firstElementChild.style.width=(1-taint)*100+'%'
  $('guardTrack').firstElementChild.style.width=stamina*100+'%'
  $('life').textContent='♥'.repeat(hp)+'♡'.repeat(3-hp)
  $('curse').textContent='◆'.repeat(crystals)+'◇'.repeat(3-crystals)
  $('might').textContent=power?power.toFixed(1)+'s':energy+'/5'
  updateKey()
  const button=$('goBattle')
  button.hidden=state==='run'||moving
  button.textContent=state==='ready'?'拔剑出发':state==='won'?'重温归途':'再战一次'
  $('tip').className='tip'+(attacking?' warn':windowLeft||power?' hot':'')
  $('tip').textContent=state==='won'?'你和小兔一起回到了风车岛':state==='lost'?'下次试试按住格挡':moving?'驱散污染 · 返回家园':windowLeft?'现在松手反击！':attacking?'按住格挡 · 落地前按可反击':guardBreak?'破防 · 等待恢复':guarding?(held<holdTime?'蓄力中 · 松手挥剑':'防御中 · 松手收剑'):power?'大地觉醒 · 连点挥剑':!crystals?'斩击史莱姆，净化剩余路段':energy===5?'点击家园觉醒 · 或留剑势反击':'轻点挥剑 · 按住格挡'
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
