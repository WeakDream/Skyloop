// One reusable town. Each tier adds a district, never another copy of the island.
const chapters=['风车岛','麦穗湾','晴风村','守望镇','金穗城']
const chapterEnd=chapters.length
const districtScale=.625
function annexScale(t){return 1-(1-districtScale)*smooth((t-.46)/.49)}
function regionName(n){return chapters[n]||'无尽'}
function buildHome(root){
 const d=root.userData
 d.districts=chapters.map(()=>group(root))
 const [farm,barn,village,wall,palace]=d.districts.map(layer=>group(layer))
 const gold=0xffbb32,cream=0xffedbc,slate=0x42608a
 const flag=(p,x,y,z)=>{
  cyl(p,wood,x,y+.36,z,.026,.026,.78,6)
  box(p,red,x+.23,y+.62,z,.46,.27,.055)
  ball(p,gold,x,y+.78,z,.055)
 }
 for(let i=0;i<112;i++){
  const a=i*2.4,r=Math.sqrt(rnd())*5.12
  disk(farm,pick([0x9ddd46,0x83ce3f,0xa7e451]),r*cos(a),.002+rnd()*.018,r*sin(a),.24+rnd()*.26,.21)
 }
 for(const [x,z,s] of [[-4.55,-1.8,.66],[-4.1,-2.6,.86],[-3.4,-3.3,.58],[-2.7,-3.94,.66],[3.54,-3.24,.75],[4,-2.61,.56],[4.7,1,.55],[-4.94,.56,.62],[3.83,2.57,.44],[-3.88,2.62,.5]])tree(farm,x,z,s,0)
 for(let i=0;i<19;i++)disk(farm,0xf7cd79,-.84+sin(i*.31)*.72,.037,.36+i*.255,.43,.27)
 for(let i=0;i<11;i++)disk(farm,0xf7cd79,-.68+i*.37,.039,.46+.1*cos(i*.6),.34,.26)
 house(farm,2.12,-.47,.93,-.4)
 const mill=group(farm,-1.07,0,-.18);mill.rotation.y=-.18
 cyl(mill,white,0,1.15,0,.61,.83,2.3,14)
 cyl(mill,red,0,2.75,0,0,.96,1.12,14)
 cyl(mill,wood,0,2.16,0,.77,.77,.14)
 box(mill,wood,0,.42,.8,.45,.82,.1)
 for(const j of [-1,1])box(mill,0x316888,j*.4,1.21,.63,.22,.36,.08)
 const rotor=d.rotor=group(d.districts[0],-1.24,2.06,.76)
 rotor.rotation.y=-.18
 for(let i=0;i<4;i++){
  const blade=group(rotor);blade.rotation.z=i*pi/2
  box(blade,wood,0,.86,0,.09,1.82,.1)
  box(blade,white,.19,1.1,0,.36,1.23,.075)
  box(blade,red,.19,1.61,.01,.37,.22,.08)
 }
 ball(rotor,gold,0,0,.12,.19);batch(rotor)
 function wheat(parent,x,z,rot){
  const field=group(parent,x,0,z);field.rotation.y=rot
  box(field,0xc78438,0,.07,0,1.92,.11,1.38)
  for(let i=-2;i<=2;i++){
   box(field,i%2?0xffbd22:0xffdf46,i*.36,.22,0,.3,.31,1.29)
   for(let j=-2;j<=2;j++)box(field,0xffef76,i*.36,.42,j*.24,.13,.16,.085).rotation.z=.32
  }
  for(const i of [-1,0,1])box(field,wood,i*.91,.28,.81,.11,.5,.1)
  box(field,0xffdea1,0,.33,.82,2.08,.13,.12)
 }
 wheat(farm,-2.89,1.74,.28)
 // Every new building is authored at full size on the just-completed lane.
 const lot=(parent,a,r=7.62)=>at(group(parent),a,r,0)
 for(const a of [.38,.78,1.96,2.34,3.9,4.28]){
  const field=lot(barn,a)
  wheat(field,0,0,pi/2-a)
 }
 house(barn,-7.58,-.4,1.06,0)
 cyl(barn,cream,-7.35,.91,-1.97,.54,.6,1.82)
 cyl(barn,red,-7.35,2.14,-1.97,0,.73,.8)
 house(barn,4.56,-5.92,1.17,-.6)
 house(barn,7.52,-.52,.9,-.62)
 const wheel=d.wheel=group(d.districts[1],-7.58,.71,.62)
 for(let i=0;i<10;i++){
  const spoke=group(wheel);spoke.rotation.z=i*tau/10
  box(spoke,wood,0,.3,0,.07,.63,.13)
  box(spoke,0xe49842,0,.6,0,.39,.13,.32)
 }
 ball(wheel,0x623527,0,0,.13,.15);batch(wheel)
 for(const a of [-2.98,-2.57,-1.93,-1.42,-.83,-.36,.05,2.4,2.93])
  house(village,7.55*cos(a),7.55*sin(a),.9+.18*cos(a*5),-.53*cos(a))
 for(const a of [1.95,2.16]){
  const cart=lot(village,a);cart.rotation.y=pi/2-a
  box(cart,wood,0,.42,0,1.53,.44,.84)
  for(let j=-2;j<=2;j++)ball(cart,j%2?gold:red,j*.29,.77,0,.22)
 }
 for(let k=0;k<2;k++){
  const stand=lot(village,.4+k*.31);stand.rotation.y=-.72;stand.scale.setScalar(1.36)
  box(stand,wood,0,.31,0,1.28,.55,.51)
  for(const j of [-1,1])box(stand,wood,j*.59,.78,0,.08,.66,.08)
  for(let j=-2;j<=2;j++){
   box(stand,j%2?white:k?0x039d9f:red,j*.29,1.05,0,.29,.12,.92).rotation.x=.23
   ball(stand,j%2?gold:0xec4422,j*.21,.64,.17,.115)
  }
 }
 function tower(parent,x,z,h,roof){
  cyl(parent,0xe7c888,x,h/2,z,.41,.49,h,8)
  cyl(parent,cream,x,h,z,.51,.47,.23,8)
  cyl(parent,roof,x,h+.48,z,.03,.57,.88,8)
  box(parent,slate,x,h-.27,z+.405,.12,.34,.07)
  ball(parent,gold,x,h+.95,z,.087)
 }
 for(let i=0;i<64;i++){
  if(i%16<2||i%16>14||(i>=9&&i<=22))continue
  const a=i*tau/64,block=lot(wall,a,7.54);block.rotation.y=-a
  box(block,0xcdaa76,0,.43,0,.57,.86,.77)
  box(block,cream,0,.94,0,.66,.22,.36)
 }
 for(let i=0;i<4;i++){
  const angle=i===1?2.06:i*pi/2
  const gate=lot(wall,angle,7.54);gate.rotation.y=pi/2-angle
  for(const j of [-1,1])tower(gate,j*1.16,0,1.42,slate)
  box(gate,wood,0,1.18,0,2.1,.34,.62)
  flag(gate,0,1.31,0)
 }
 for(const a of [.16,.67,2.45,3.04,3.67,5.72]){
  const spire=lot(palace,a)
  spire.scale.setScalar(1.28);tower(spire,0,0,1.55,0x295caf)
  flag(spire,0,2.51,0)
 }
 for(const a of [2.01,4.14,5.28])house(palace,7.55*cos(a),7.55*sin(a),1.18,-.4*cos(a))
 const plaza=group(palace,0,0,-7.37)
 plaza.scale.setScalar(1.23)
 disk(plaza,0xeeca94,0,.065,0,2.12,1.36)
 box(plaza,cream,0,.83,0,2.68,1.6,1.36)
 for(let i=-3;i<=3;i++)box(plaza,0xffde98,i*.39,1.7,.57,.23,.35,.29)
 box(plaza,wood,0,.54,.7,.67,1,.13)
 for(const j of [-1,1]){
  tower(plaza,j*1.38,.42,1.79,0x2963aa)
  box(plaza,red,j*.68,1.13,.7,.27,.7,.065)
 }
 tower(plaza,0,-.35,2.64,0x295caf);flag(plaza,0,3.54,-.35)
 // Leave a cottage on each retired lane. The smith moves out with the tools.
 for(const layer of [farm,barn,village,wall,palace]){
  const scale=layer===farm?1:1/districtScale
  house(layer,2.24*scale,3.79*scale,.78*scale,-.48)
 }
 const workshop=d.workshop=group(root)
 const tools=group(workshop,-1.64,0,-2.44)
 const smith=group(tools,1.64,.07,2.44)
 smith.scale.setScalar(1.22)
 const calf=d.calf=group(smith)
 calf.rotation.y=-.42
 ball(calf,cream,0,.59,0,.56,.53,.69)
 ball(calf,0x834224,.35,.7,-.11,.25,.36,.42)
 for(const x of [-.31,.31])for(const z of [-.35,.32])cyl(calf,0x532b29,x,.21,z,.14,.14,.41,6)
 const head=d.head=group(calf,0,1.36,.25)
 ball(head,0xb96131,0,0,0,.62,.56,.55)
 ball(head,cream,0,.14,.43,.19,.38,.14)
 for(const j of [-1,1]){
  ball(head,0x75381e,j*.6,.14,0,.28,.16,.13)
  cyl(head,white,j*.44,.49,0,.035,.16,.48,7).rotation.z=-j*.45
  ball(head,ink,j*.26,.035,.49,.078,.12,.07)
  ball(head,0x8d423c,j*.15,-.2,.8,.046,.056,.04)
 }
 ball(head,0xffad8e,0,-.23,.56,.42,.24,.26)
 // Leather apron with brass rivets, red kerchief and copper welding goggles.
 box(calf,0x542825,0,.57,.58,.86,.88,.16)
 box(calf,0x9b4723,0,.63,.68,.68,.68,.06)
 box(calf,red,0,1,.55,1.12,.17,.23)
 box(calf,ink,0,.44,.73,.9,.14,.07)
 box(calf,gold,0,.44,.78,.21,.17,.07)
 box(head,0x43202a,0,.34,.36,1.14,.19,.14)
 for(const j of [-1,1]){
  ball(calf,gold,j*.24,.84,.75,.055)
  ball(head,0xf39b25,j*.24,.36,.45,.237,.222,.135)
  ball(head,0x11354e,j*.24,.36,.55,.176,.166,.08)
  ball(head,0x74f8ff,j*.24-.037,.407,.625,.082,.047,.018)
  ball(calf,0x542825,j*.51,.76,.42,.2,.22,.24)
 }
 const anvil=group(tools,.49,0,3.41)
 cyl(anvil,wood,0,.24,0,.43,.52,.49,8)
 box(anvil,ink,0,.5,0,1,.15,.65)
 box(anvil,0x43546a,0,.72,0,.53,.36,.42)
 box(anvil,0x293751,0,.92,0,1.28,.26,.59)
 box(anvil,0xb9def0,0,1.06,0,1.29,.07,.61)
 cyl(anvil,slate,-.83,.93,0,.01,.21,.48,6).rotation.z=pi/2
 box(anvil,0xff5315,.08,1.16,0,.8,.14,.22)
 box(anvil,0xffda27,.08,1.24,0,.65,.05,.18)
 const forge=group(tools,2.71,0,1.25)
 cyl(forge,0x67403a,0,.45,0,.62,.74,.9,8)
 cyl(forge,0x2d3442,0,.86,0,.71,.65,.17,8)
 cyl(forge,0xff5c10,0,.96,0,.56,.56,.09,8)
 for(let i=-1;i<=1;i++)cyl(forge,i?0xff8d0f:0xffea4b,i*.28,1.18,0,0,.23,i?.58:.92,5)
 const hammer=d.hammer=group(tools,1.22,1.11,3.36)
 box(hammer,wood,-.32,0,0,1.1,.12,.12)
 box(hammer,0x26334d,-.78,0,0,.44,.64,.46)
 box(hammer,0xc1e3ee,-.78,-.29,0,.47,.13,.49)
 box(hammer,gold,-.78,.02,0,.46,.13,.47)
 batch(hammer)
 d.sparks=Array.from({length:9},(_,i)=>box(tools,i%2?0xff6315:0xffdf27,0,0,0,.085,.17,.085))
 batch(head);calf.remove(head);batch(calf);calf.add(head)
 for(const [i,layer] of [farm,barn,village,wall,palace].entries()){
  if(i){
   // Fill the former moat and plant the verge. Leave clear radial paths.
   ring(layer,[0,0xaddf55,0x83cd4b,0x9cda58,0x83c747][i],7.13,3.34,.004)
   for(let j=0;j<48;j++){
    const a=j*tau/48
    if(j>=7&&j<=13)continue
    if(j%12===0){
     const path=lot(layer,a,6.32);path.rotation.y=-a
     box(path,0xf3cc83,0,.04,0,1.68,.034,.7)
    }else if(j%3===1)tree(layer,6.16*cos(a),6.16*sin(a),.48+.18*sin(j),i===2?1:0)
    else disk(layer,0xb1e04b,6.3*cos(a),.043,6.3*sin(a),.4,.3)
   }
  }
  batch(layer)
 }
 const turf=d.turf=group(root)
 ring(turf,0xa2da4d,7.47,3.98,.025)
 batch(turf)
}
function animateHome(root,level,progress,clock){
 const d=root.userData,building=level<chapterEnd-1
 const scale=annexScale(progress),rise=smooth((progress-.15)/.26)
 const tier=Math.min(level,chapterEnd-1)
 d.track.children[0].rotation.y=turn
 d.track.scale.x=mode==='A'?1:-1
 d.track.position.y=progress<.4?-.38*smooth((progress-.065)/.12):-1.3*(1-smooth((progress-.57)/.32))
 d.track.visible=progress<.19||progress>.57
 d.turf.visible=progress>.05&&progress<.95
 d.turf.scale.setScalar(scale)
 d.turf.position.y=-.36*(1-smooth((progress-.05)/.12))-.36*smooth((progress-.68)/.25)
 d.districts.forEach((layer,i)=>{
  const fresh=i===tier+1
  layer.visible=i<=tier||fresh&&rise>0
  // The original farm starts inside the lane. Every annex starts on it.
  const depth=tier-i+(i===0?0:1)
  const size=i<=tier?districtScale**depth*(building?scale:1):scale
  layer.scale.setScalar(size)
  if(fresh)layer.scale.y*=Math.max(.001,rise+.17*sin(pi*rise))
 })
 const relocate=building?smooth((progress-.53)/.4):0
 const plot=building?scale*(1+relocate*(1/districtScale-1)):1
 d.workshop.position.set(.48*plot,.06+.44*sin(pi*relocate),4.22*plot)
 d.workshop.scale.setScalar(.84*(building?scale+(1-scale)*relocate:1))
 d.rotor.rotation.z=clock*.72
 d.wheel.rotation.z=-clock*.93
 const beat=clock*.73%1,hit=smooth((beat-.48)/.14)-smooth((beat-.7)/.26)
 d.hammer.rotation.z=-1.42+.93*hit
 d.head.rotation.x=.1+.22*hit
 d.head.rotation.y=.14*sin(clock*1.6)
 const spark=(beat-.585)/.29
 d.sparks.forEach((m,i)=>{
  m.visible=spark>=0&&spark<1
  if(!m.visible)return
  const a=i*2.4
  m.position.set(.5+cos(a)*spark*1.27,1.28+3.9*spark*(1-spark),3.4+sin(a)*spark*.73)
  m.rotation.z=a+spark*5;m.scale.setScalar(.28*(1-spark))
 })
}
