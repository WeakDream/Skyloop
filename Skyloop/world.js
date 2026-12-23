const $=id=>document.getElementById(id), T=THREE,pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin,R=8
const render=new T.WebGLRenderer({canvas:$('game'),antialias:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-15,15,10,-10,.1,140)
cam.position.set(0,36,31);cam.lookAt(0,0,0);cam.updateMatrixWorld()
scene.background=new T.Color(0x45cedd)
scene.add(new T.HemisphereLight(0xfffaff,0xc3ceff,1.75))
const sun=new T.DirectionalLight(0xfff3ce,2.05);sun.position.set(-7,14,6);scene.add(sun)
let seed=872,rnd=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)]
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const mats={},geos={}
function mesh(p,geo,c,x,y,z){let m=new T.Mesh(geo,mats[c]??=new T.MeshLambertMaterial({color:c,flatShading:true}));p.add(m);m.position.set(x,y,z);return m}
function box(p,c,x,y,z,w,h,d){let m=mesh(p,geos.b??=new T.BoxGeometry(),c,x,y,z);m.scale.set(w,h,d);return m}
function cyl(p,c,x,y,z,r,b,h,n=12){let k=[r,b,h,n];return mesh(p,geos[k]??=new T.CylinderGeometry(r,b,h,n),c,x,y,z)}
function ball(p,c,x,y,z,w,h=w,d=w){let m=mesh(p,geos.s??=new T.SphereGeometry(1,12,9),c,x,y,z);m.scale.set(w,h,d);return m}
function disk(p,c,x,y,z,r,d=r){let m=cyl(p,c,x,y,z,1,1,.016,32);m.scale.set(r,1,d);return m}
function ring(p,c,r,w,y){let m=mesh(p,new T.RingGeometry(r-w/2,r+w/2,128),c,0,y,0);m.rotation.x=-pi/2;return m}
function at(m,a,r=R,y=0){m.position.set(r*cos(a),y,r*sin(a));return m}
function batch(g){
 g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert(),pos=[],col=[]
 g.traverse(m=>{if(!m.isMesh)return
 let geo=m.geometry,idx=geo.index,v=geo.attributes.position,c=m.material.color,mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),u=new T.Vector3()
 for(let i=0;i<(idx?idx.count:v.count);i++){u.fromBufferAttribute(v,idx?idx.getX(i):i).applyMatrix4(mat);pos.push(u.x,u.y,u.z);col.push(c.r,c.g,c.b)}})
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();g.clear();g.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
}
const sea=group(scene),waves=group(scene)
cyl(sea,0x22bace,0,-1.46,0,60,60,.1,80)
for(let i=0;i<520;i++){
 let x=rnd()*54-27,z=rnd()*36-18
 box(waves,pick([0x74dedf,0x3ac7db,0x98e8e5]),x,-1.36,z,.16+rnd()*.85,.018,.035+rnd()*.08)
}
for(let i=0;i<38;i++){
 let a=i*2.4,r=11.2+rnd()*11,g=group(sea,r*cos(a),-1.39,r*sin(a)),s=.25+rnd()*.78
 disk(g,0x8ce8e3,0,.02,0,s*1.35,s*.95)
 for(let j=0;j<3;j++)cyl(g,pick([0x47738b,0x708e9a,0x597e93]),(j-1)*s*.53,.07,0,s*.32,s*.56,s*(j===1?1.4:.72),6)
}
batch(sea);batch(waves)
const white=0xfff9e9,red=0xe84628,ink=0x241e38,wood=0x9f5331
function tree(g,x,z,s,t){
 let p=group(g,x,0,z);p.scale.setScalar(s)
 disk(p,0x539847,.19,.04,-.13,.56,.37);cyl(p,wood,0,.35,0,.11,.15,.7,6)
 let colors=[[0x087956,0x1aa565,0x53c853],[0xbc4633,0xeb7026,0xffb62e],[0x177880,0x4fb3a0,0xd1fafa]][t]
 for(let i=0;i<3;i++)cyl(p,colors[i],0,.73+.41*i,0,.03,.61-.105*i,.94,8)
}
function house(g,x,z,s,ang){
 let p=group(g,x,0,z);p.rotation.y=ang;p.scale.setScalar(s)
 disk(p,0x609547,.2,.042,-.15,1.13,.8)
 box(p,0xffdfa2,0,.5,0,1.45,1,1.22)
 for(let j of [-1,1])box(p,red,j*.42,1.28,0,1.14,.16,1.6).rotation.z=-j*.66
 box(p,0xffdfa2,0,1.12,0,.86,.31,1.21);box(p,0xffdfa2,0,1.33,0,.39,.21,1.2)
 box(p,wood,0,.34,.63,.43,.7,.05);box(p,0x633b34,.43,1.53,-.27,.21,.74,.23)
 for(let j of [-1,1])box(p,0x34778e,j*.48,.56,.63,.24,.28,.04)
}
const homeScale=.52
function island(l,old){
 let p=group(scene),g=group(p),t=l%3,grass=[0x8fd742,0xc7ce46,0x84dfc2][t]
 for(let [r,y,c] of [[11,-1.31,0x40dace],[10.55,-1.25,0xb5ffee],[10.23,-1.17,0xffda83],[9.99,-.96,0x9b5838],[9.96,-.62,0xc87b42],[10,-.48,0x669631],[10,-.395,0x15bfce],[5.58,-.225,0xba793d],[5.52,-.17,grass]])
 cyl(g,c,0,y,0,r,r,.31,80)
 // Recessed water channel with two distinct banks.
 for(const [r,w,y,c] of [[8.33,3.34,-.014,grass],[6.69,.19,-.07,0xbc7333],[6.6,.14,-.14,0x84542f],[6.49,.14,-.223,0x137fa4],[5.61,.22,-.221,0xaafff2],[5.78,.12,-.222,0x52e5e4],[5.54,.13,-.042,0xffdb88]])
  ring(g,c,r,w,y)
 for(let i=0;i<64;i++){
  const a=i*2.4,r=6.11+.24*sin(i*7)
  at(box(g,i%3?0x8deee8:0xe0fffc,0,0,0,.045,.014,.13+.16*(1+cos(i))),a,r,-.203).rotation.y=-a
 }
 ring(g,0xae763d,8,2.47,.008);ring(g,0xffe59b,8,2.36,.018);ring(g,0xb88b5b,8,1.99,.029)
 const track=group(p),tiles=group(track);p.userData.track=track
 for(let i=0;i<80;i++){
 let a=i*tau/80,m=at(box(tiles,pick([0xf6cf8c,0xffdf9e,0xfad596,0xffda92]),0,0,0,1.93,.065,.62),a,8,.046);m.rotation.y=-a
 if(i%5===0)for(let j of [-1,1]){let b=at(box(tiles,0xfff9db,0,0,0,.39,.022,.13),a,8+j*.13,.087);b.rotation.y=-a+j*.68}
 }
 batch(tiles)
 for(let i=0;i<105;i++){
 let a=i*2.4,r=i%2?9.52:5.12,x=r*cos(a),z=r*sin(a)
 if(i%2===0&&old)continue
 if(i%6===0&&z<4)tree(g,x,z,.48+rnd()*.53,t)
 else if(i%3===0)ball(g,pick([0x44a436,0x67bd33,0x248e50]),x,.09,z,.2+rnd()*.24,.29,.28)
 else for(let j=0;j<3;j++)ball(g,pick([white,0xffb315,0xff7852]),x+rnd()*.28,.093,z+rnd()*.23,.078)
 }
 let rotor
 if(!old){
 for(let i=0;i<145;i++){
 let a=i*2.41,r=Math.sqrt(rnd())*4.85
 disk(g,pick([0x9ddd46,0x83ce3f,0xa7e451]),r*cos(a),.002+rnd()*.02,r*sin(a),.17+rnd()*.48,.23)
 }
 for(let i=0;i<28;i++){let a=i*2.4,r=3.95+rnd()*1.03;tree(g,r*cos(a),r*sin(a),.58+rnd()*.68,t)}
 for(let i=0;i<16;i++)disk(g,0xf1c677,-.7+sin(i*.35)*.54,.038,i*.34,.59,.4)
 house(g,2.34,.86,1.18,-.48);house(g,-3.13,.25,.9,.62)
 let mill=group(g,-.68,0,-.85);mill.rotation.y=-.22
 disk(mill,0x5e9e3d,.5,.05,-.33,1.75,1.25)
 cyl(mill,white,0,1.53,0,.81,1.14,3.06,14)
 cyl(mill,red,0,3.62,0,0,1.19,1.56,14)
 cyl(mill,wood,0,2.93,0,1,1,.18)
 box(mill,wood,0,.53,1.07,.6,1.08,.1)
 for(let j of [-1,1])box(mill,0x2c6381,j*.53,1.61,.82,.24,.44,.09)
 rotor=group(p,-.94,2.77,.32);rotor.rotation.y=-.22
 for(let i=0;i<4;i++){let blade=group(rotor);blade.rotation.z=i*pi/2;box(blade,wood,0,1,0,.095,2.16,.11);box(blade,white,.245,1.38,0,.41,1.32,.076);box(blade,red,.245,1.94,.01,.42,.17,.08)}
 ball(rotor,0xffb72c,0,0,.12,.235);batch(rotor)
 }else{old.scale.setScalar(homeScale);old.position.y=.07;p.add(old)
 for(let i=0;i<6;i++){let a=i*tau/6;house(g,5.21*cos(a),5.21*sin(a),.31,-a)}}
 batch(g);p.userData.rotor=rotor;return p
}
function slime(){
 let g=group(scene);ball(g,0x9751ee,0,.39,0,.53,.49,.49)
 for(let j of [-1,1]){ball(g,ink,j*.19,.48,.434,.061,.111,.044);ball(g,0xff89d0,j*.33,.36,.365,.08,.043,.04)}
 ball(g,0xe9cfff,-.14,.78,.245,.11,.057,.072);batch(g);return g
}
const bunny=group(scene),body=group(bunny),feet=[],scarf=group(body,0,.66,-.31)
ball(body,0x368ada,0,.48,0,.37,.4,.35);ball(body,white,0,.97,.04,.54,.51,.49)
for(let j of [-1,1]){
 let ear=group(body,j*.23,1.32,0);ear.rotation.z=-j*.19;ear.rotation.x=-.32
 ball(ear,white,0,.28,0,.144,.47,.14);ball(ear,0xff937e,0,.3,.107,.077,.34,.045)
 ball(body,ink,j*.245,1,.454,.059,.081,.05);ball(body,white,j*.355,.5,0,.137,.22,.15)
 feet.push(ball(bunny,white,j*.19,.17,0,.18,.16,.24))
}
ball(body,0xe96663,0,.9,.536,.072,.052,.04);cyl(body,red,0,.666,0,.42,.43,.16)
box(scarf,red,0,.01,-.58,.31,.09,1.22);box(scarf,0xffce36,0,.01,-1.05,.32,.098,.12)
const demon=group(scene)
ball(demon,0x392453,0,.74,0,.84,.78,.73)
for(let j of [-1,1]){
 let horn=group(demon,j*.57,1.27,0);horn.rotation.z=-j*.63
 cyl(horn,0xff9e2e,0,.12,0,.14,.264,.5,8);cyl(horn,0xffdf72,0,.55,0,0,.14,.39,8).rotation.z=j*.42
 box(demon,0xff353f,j*.31,.9,.665,.39,.165,.108).rotation.z=j*.36
 cyl(demon,white,j*.19,.51,.694,.086,0,.25,6)
 ball(demon,0x5f3881,j*.73,.48,.1,.3,.35,.39)
}
batch(demon)
const plume=group(demon,0,.63,-.46)
for(let j=-1;j<=1;j++){
 const flame=group(plume,j*.25,0,0)
 flame.rotation.y=-j*.19
 const len=j?.74:1.16
 cyl(flame,0xff4822,0,0,-len*.5,0,.22,len,7).rotation.x=-pi/2
 cyl(flame,0xffc837,0,.11,-len*.35,0,.15,len*.7,7).rotation.x=-pi/2
}
batch(plume)
function shadow(r){let m=disk(scene,0x956c49,0,0,0,r,r*.78);m.material=new T.MeshBasicMaterial({color:0x673524,transparent:true,opacity:.32});return m}
const bs=shadow(.84),hs=shadow(.55),target=group(scene)
ring(target,0xff9715,.69,.19,0);ring(target,0xfffbba,.7,.075,.025)
for(let i=0;i<4;i++)at(box(target,white,0,0,0,.15,.06,.15),i*pi/2,.91)

