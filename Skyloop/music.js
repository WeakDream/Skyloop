// 风车岛的一百圈 · D major, 128 BPM. The audio clock owns the beat, not the frame rate.
function windmillScore(c){
 const eighth=60/128/2
 const main=c.createGain(),music=c.createGain(),fx=c.createGain(),echo=c.createDelay()
 const wet=c.createGain(),limiter=c.createDynamicsCompressor()
 echo.delayTime.value=eighth*1.5;wet.gain.value=.14
 echo.connect(wet);wet.connect(music)
 music.connect(main);fx.connect(main);main.connect(limiter);limiter.connect(c.destination)
 limiter.threshold.value=-13;limiter.ratio.value=4;limiter.attack.value=.005;limiter.release.value=.16
 const noise=c.createBuffer(1,Math.ceil(c.sampleRate*.25),c.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const hz=n=>440*2**((n-69)/12)
 function voice(t,f,d,v,w='sine',attack=.006,bus=music,end=0,send=false){
  const osc=c.createOscillator(),amp=c.createGain()
  osc.type=w;osc.frequency.setValueAtTime(f,t)
  if(end)osc.frequency.exponentialRampToValueAtTime(end,t+d*.82)
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v,t+attack)
  amp.gain.exponentialRampToValueAtTime(.0001,t+d)
  osc.connect(amp);amp.connect(bus);if(send)amp.connect(echo)
  osc.start(t);osc.stop(t+d+.004)
 }
 function drum(t,f,v,d=.075){
  const src=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain()
  src.buffer=noise;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=.65
  src.connect(bp);bp.connect(g);g.connect(music)
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  src.start(t);src.stop(t+d)
 }
 function bell(t,n,v=.108,d=.52){
  const f=hz(n)
  voice(t,f,d,v,'sine',.006,music,0,true)
  voice(t,f*2,.13,v*.29)
  voice(t,f*4.01,.065,v*.13)
 }
 function strum(t,notes,v){
  notes.forEach((n,i)=>voice(t+i*.012,hz(n),.27,v,'triangle',.005))
 }
 function kick(t,v){voice(t,158,.24,v,'sine',.004,music,44)}
 // Each bar has its own bass and an inversion to keep the picked strings close.
 const chords=[
  [38,62,66,69],[33,61,64,69],[35,62,66,71],[30,61,66,69],
  [31,59,62,67],[38,57,62,66],[40,59,64,67],[33,61,64,69]
 ]
 const phrases=[
  ['13530650','25032002','35650103','20503200','45640654','31503001','24320604','50205000'],
  ['13508350','20750200','35608653','50203000','46860654','35031003','24654032','10501000'],
  ['80650531','70250502','60865306','50230500','48640806','53850503','42640204','52705000'],
  ['13530568','75020205','65306806','53230500','46806504','35013001','24320507','80531000']
 ]
 const scale=[0,62,64,66,67,69,71,73,74]
 let index=0,next=0,mode='',transitionAt=0,lastTap=-1
 function play(t,i,s){
  const bar=Math.floor(i/8)%32,j=i%8,phrase=Math.floor(bar/8)
  const chord=chords[bar%8],root=chord[0],notes=chord.slice(1)
  const n=scale[Number(phrases[phrase][bar%8][j])]
  const danger=s.danger||0,run=s.combo||0,hot=mode==='rush',party=mode==='super'
  if(mode==='guide'||mode==='strike'){
   if(!(j%2))bell(t,[74,78,81,86][j/2],.045,1.15)
   if(!j)strum(t,[50,57,66],.026)
   return
  }
  if(mode==='move'||mode==='gather'||mode==='ignite'||mode==='caught'||mode==='lost'||mode==='ready')return
  const drive=party||hot||run>=5
  // Soft reed harmony holds through the gaps in the plucked melody.
  if(!j){
   for(const n of notes){
    voice(t,hz(n-12),1.96,.034,'sine',.19)
    voice(t,hz(n)*1.0015,1.56,.012,'sine',.23)
   }
  }
  const melody=.102*(1-.5*danger)*(hot?.77:1)
  if(n){
   bell(t,n+(party?12:0),melody,j%2?.51:.82)
   if((phrase===2||party||j===0)&&j%2===0)voice(t,hz(n+12),.68,.033,'sine',.053)
  }
  if(j===1||j===5||j===7&&bar%2===0)strum(t,notes,.032)
  if(j===0||j===4||((drive||run>=3)&&j===6)){
   const b=root+(j===4?7:j===6?12:0)
   voice(t,hz(b),.68,run>=3?.16:.125,'triangle',.012)
  }
  if(j===0||j===4||drive&&j%2===0)kick(t,drive?.17:.115)
  if(j===2||j===6)drum(t,1900,drive?.115:.048,.124)
  if(j%2&&run>=1)drum(t,7200,.05)
  if(drive)drum(t+eighth*.53,8500,.026,.045)
  if(hot||party){
   for(let k=0;k<2;k++)bell(t+k*eighth/2,notes[(j*2+k)%3]+12,.041,.23)
   if(j===0||j===3||j===6)strum(t,notes.map(x=>x+12),.026)
  }
  if(danger>.02){
   if(j===0||j===3||j===4||j===7)voice(t,hz(root+12),.33,danger*.115,'triangle',.036)
   if(j===0||j===4||danger>.72&&j===2){
    kick(t,danger*.18);kick(t+.135,danger*.115)
   }
  }
 }
 function cue(name,t=c.currentTime){
  if(name==='ignite'){
   voice(t,146.83,.84,.085,'triangle',.32,music,587.33)
   ;[62,66,69,74].forEach((n,i)=>bell(t+.22+i*.145,n,.12))
  }
  if(name==='rush'){kick(t,.23);strum(t,[62,66,69,74],.052)}
  if(name==='strike')voice(t,294,.75,.065,'sine',.1,music,1175)
  if(name==='hit'){kick(t,.26);drum(t,650,.18,.22);bell(t+.1,81,.08,1.3)}
  if(name==='caught'){
   voice(t,490,.77,.098,'triangle',.01,music,82)
   ;[69,66,64,62,50].forEach((n,i)=>voice(t+.74+i*.19,hz(n),.44,.078,'triangle',.035))
  }
  if(name==='move'||name==='super'){
   const step=name==='move'?.285:.115
   ;[62,66,69,74,78,81,86].forEach((n,i)=>bell(t+i*step,n,.105,.84))
  }
  if(name==='tap'&&t-lastTap>.095){lastTap=t;drum(t,3500,.094,.073);bell(t,[74,78,81,86][index%4],.048,.2)}
 }
 function schedule(s,now=c.currentTime){
  if(mode!==s.mode){
   mode=s.mode;transitionAt=now
   next=now+.014;index=0;cue(mode,next)
  }
  if(next<now-.03)next=now+.005
  const beat=mode==='super'?7/32:eighth
  while(next<now+.115){
   const delay=index%2&&!['rush','super'].includes(mode)?.019:0
   play(next+delay,index,s)
   next=transitionAt+.014+(++index)*beat
   if(next<now-.05){transitionAt=now-index*beat;next=now+.014}
  }
 }
 return {schedule,cue,fx,
  forgeBeat(i,delay){
   const t=c.currentTime+delay
   if(Number.isInteger(i)){
    kick(t,.17)
    voice(t,hz([38,45,43,45][i%4]),.35,.1,'triangle')
   }
   drum(t,i<3?1450:3200,.12,.095)
   bell(t,i<3?69:76,.066,.22)
  },
  clang(perfect){
   const t=c.currentTime
   for(const ratio of [1,2.36,3.71])voice(t,(perfect?784:587)*ratio,.46,.068/ratio,'sine',.002,fx)
   voice(t,185,.115,.13,'triangle',.002,fx,73)
  },
  volume(v){music.gain.setTargetAtTime(v,c.currentTime,.03)},
  mute(off){main.gain.setTargetAtTime(off?0:1,c.currentTime,.012)},
  stomp(k,t=c.currentTime){
   const steps=[62,64,66,69,71,74,76,78,81,83]
   const n=steps[k<=10?k-1:5+(k-11)%5]
   voice(t,hz(n),.35,.113,'sine',.003,fx)
   voice(t,hz(n)*2,.12,.035,'sine',.003,fx)
   if(k%5===0)voice(t+.06,hz(n-7),.3,.064,'triangle',.005,fx)
  }
 }
}
