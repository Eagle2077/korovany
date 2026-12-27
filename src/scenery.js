import * as T from 'three'
import {Sculpt,PI,group} from './models.js'
import {trees,towns,sites,region,road,dist,random,clamp} from './lands.js'
const gold=0xe4a947,oak=0x6d3921,wood=0xa06534,stone=0x7d837e,iron=0x333345,windowLit=0xffcf60
const dye=[0x1a8762,0x264dcc,0xb22232,0xe68e32]
function building(s){
  const {type,zone}=s
  const a=new Sculpt(),tint=dye[zone]
  const red=zone===2,elf=zone===0
  const wall=red?0x494354:0xeee0bf,shade=red?0x302d3e:0xafa89b,roof=red?0x672639:0x24458b
  function pennant(x,y,z){
    a.tube(wood,x,y+1.33,z,.051,.071,2.74)
    a.ball(gold,x,y+2.72,z,.144)
    a.box(tint,x+.657,y+2,z,1.343,1.113,.055)
    a.box(gold,x+.629,y+2,z,.397,.397,.068,0,0,PI/4)
    a.box(gold,x+.66,y+1.503,z,1.34,.061,.061)
  }
  function tower(x,z,h,r){
    a.tube(shade,x,.596,z,r,r+.367,1.2,10)
    a.tube(wall,x,h*.5,z,r,r,h,10)
    for(const j of [.28,.79,.944])a.tube(shade,x,h*j,z,r+.094,r+.119,.24,10)
    a.tube(shade,x,h-.45,z,r+.326,r,.695,10)
    a.tube(wall,x,h,z,r+.313,r+.313,.432,10)
    for(let j=0;j<10;j++){
      const t=j*PI/5
      a.box(wall,x+Math.sin(t)*r,h+.506,z+Math.cos(t)*r,.593,.794,.526,0,t)
      if(j%2===0){
        a.box(iron,x+Math.sin(t)*r,h*.634,z+Math.cos(t)*r,.391,1.132,.091,0,t)
        a.box(windowLit,x+Math.sin(t)*(r+.05),h*.634,z+Math.cos(t)*(r+.05),.133,.839,.091,0,t)
      }
    }
    a.tube(roof,x,h+r*1.12+.28,z,.15,r*1.08,r*2.37,10)
    a.tube(gold,x,h+r*2.22,z,.105,.345,.797,10)
    pennant(x,h+r*2.29,z)
  }
  if(type==='keep'){
    a.box(wall,0,5,0,10,10,8)
    tower(0,-1.8,16,3.15)
    for(const k of [-1,1]){
      tower(k*4.9,.46,12,2.14)
      a.box(tint,k*3.1,6.88,4.061,1.331,5.38,.103)
      a.box(gold,k*3.1,7.277,4.142,.671,.671,.116,0,0,PI/4)
    }
    a.box(shade,0,2.82,4,4.849,5.646,.744)
    a.box(oak,0,2.44,4.47,3.764,4.883,.323)
    for(let i=-3;i<=3;i++)a.box(wood,i*.48,2.5,4.647,.074,4.848,.101)
    for(const h of [1,3.58])a.box(iron,0,h,4.659,3.759,.241,.149)
    a.box(gold,0,6.963,4.362,1.425,1.425,.094,0,0,.785)
    for(let i=-4;i<=4;i++)a.box(wall,i*1.1,10.478,3.764,.668,1.067,.46)
  }else if(type==='wall'){
    a.box(wall,0,2,0,1.1,4,9)
    for(let j=-3;j<=3;j++)a.box(wall,0,4.33,j*1.33,1.13,.753,.79)
  }else if(type==='tower')tower(0,0,8.3,2.34)
  else if(type==='flag'){
    a.tube(iron,0,1.426,0,.077,.116,2.85)
    pennant(0,2.56,0)
  }else if(type==='house'){
    a.box(oak,0,1.764,0,5.4,3.468,4.63)
    for(let j=0;j<11;j++){
      const c=j%2?0x92512e:wood
      a.box(elf?c:0xeace95,0,j*.31+.174,0,5.658,.287,4.806)
    }
    for(const k of [-1,1]){
      for(const l of [-1,1])a.box(oak,k*2.478,1.78,l*2.344,.321,3.56,.32)
      const c=elf?0x19595a:0xa84929
      a.box(c,k*1.625,4.434,0,4.792,.383,6,0,0,-k*.789)
      for(let j=0;j<6;j++)a.box(j%2?c:elf?0x1f7267:0xc56436,k*(.353+j*.542),5.97-j*.55,0,1.055,.195,6.165,0,0,-k*.789)
      a.box(oak,k*1.64,4.554,3.08,5.21,.254,.318,0,0,-k*.79)
      a.box(oak,k*1.756,1.719,2.484,1.103,1.31,.236)
      for(const j of [-1,1])for(const l of [-1,1])a.box(windowLit,k*1.756+.2*j,1.719+l*.233,2.61,.33,.391,.058)
    }
    for(let j=0;j<8;j++)a.box(wood,0,3.46+j*.283,0,4.851-j*.568,.276,4.762)
    a.box(oak,0,1.264,2.52,1.558,2.577,.24)
    a.box(wood,0,1.167,2.646,1.2,2.352,.1)
    a.ball(gold,.43,1.2,2.739,.12)
    a.box(oak,0,4.193,2.482,1.053,1.053,.214,0,0,.785)
    a.box(windowLit,0,4.193,2.599,.7,.7,.1,0,0,.785)
    a.box(oak,0,6.21,0,.335,.319,6.792)
    a.box(stone,1.96,4.65,-1.2,.75,3.59,.937)
    a.box(iron,1.96,6.45,-1.2,1.012,.326,1.166)
  }else if(type==='mill'){
    a.tube(wall,0,4.1,0,1.735,2.56,8.2,10)
    a.tube(0x92432e,0,9.4,0,0,2.4,3.25)
    for(let i=0;i<4;i++){
      const b=i*PI*.5+.77
      a.box(oak,Math.sin(b)*2.75,6+Math.cos(b)*2.75,2.68,.22,5.5,.14,0,0,-b)
      a.box(0xf4d39a,Math.sin(b)*3.4,6+Math.cos(b)*3.4,2.57,1.05,3.55,.12,0,0,-b)
    }
    a.ball(oak,0,6,2.8,.5)
  }else if(type==='shop'){
    for(const k of [-1,1])for(const l of [-1,1])a.box(oak,k*1.702,1.396,l*1.037,.139,2.915,.176)
    for(let i=-3;i<=3;i++){
      const c=i%2?0xffe5aa:0xb43836
      a.box(c,i*.64,2.93,0,.649,.156,3.317,.14)
      a.box(c,i*.64,2.482,1.64,.643,.498,.125)
    }
    a.box(wood,0,.527,1.115,3.651,1.052,1)
    for(let j=-2;j<=2;j++)a.box(oak,j*.833,.516,1.647,.076,1.067,.087)
    for(let i=-2;i<=2;i++){
      a.box(oak,i*.652,1.118,1.109,.58,.21,.76)
      for(let j=-1;j<=1;j++)a.ball([0xd55720,0x84b642,0xf4af2b][(i+2)%3],i*.65,1.295,1.09+j*.227,.159)
    }
    a.ball(tint,0,1.253,0,.427,.536,.32)
    for(const k of [-1,1]){
      a.box(iron,.164*k,.505,0,.217,.98,.262)
      a.box(oak,.164*k,.125,.066,.244,.25,.425)
      a.box(0x402b24,.123*k,1.865,.25,.046,.061,.036)
    }
    a.ball(0xe7aa73,0,1.847,0,.307,.341,.284,0,0,0,1)
    a.tube(oak,0,2.076,0,.21,.418,.255)
  }else if(type==='lamp'){
    a.tube(oak,0,1.31,0,.072,.116,2.62,6)
    a.tube(gold,0,2.357,0,.18,.173,.152)
    a.box(windowLit,0,2.673,0,.344,.457,.344)
    a.tube(iron,0,3.015,0,0,.444,.38,4,0,PI/4)
  }else if(type==='sign'){
    a.box(oak,0,1.099,0,.19,2.18,.181)
    for(const k of [-1,1]){
      a.box(wood,k*.281,1.549+k*.236,0,1.782,.397,.163)
      a.box(wood,k*1.18,1.549+k*.236,0,.289,.289,.162,0,0,PI/4)
      a.box(gold,k*.866,1.549+k*.236,.093,.17,.17,.031,0,0,PI/4)
    }
  }else if(type==='oak'){
    a.tube(oak,0,5,0,.69,1.82,10)
    for(let i=0;i<9;i++){
      const t=i*PI*2/9
      a.tube(oak,2.3*Math.sin(t),7,2.3*Math.cos(t),.316,.69,7.1,7,.86,t)
      a.ball(i%2?0x74952e:0x41833b,4.218*Math.sin(t),9+i%4,4.218*Math.cos(t),4.413,4.125,4.541,0,t,0,1)
      a.tube(gold,4.25*Math.sin(t),6,4.25*Math.cos(t),.021,.018,3,5)
      a.ball(windowLit,4.25*Math.sin(t),4.52,4.25*Math.cos(t),.164,.361,.164)
    }
    a.ball(0x799e30,0,13,0,5,4.8,5,0,0,0,1)
    for(let i=0;i<4;i++)a.tube(gold,0,2.56+i*.278,0,1.58,1.58,.065,12)
  }
  return a.put()
}
function treeModel(k){
  const a=new Sculpt()
  a.tube(0x523d2e,0,2.61,0,.132,.355,5.23,7)
  a.tube(0x443127,0,.455,0,.288,.548,.912,7)
  if(k===1){
    for(let j=0;j<6;j++){
      const b=j*PI/3
      a.tube(0x593d25,.63*Math.sin(b),3.385,.63*Math.cos(b),.084,.18,2.53,6,.711,b)
      a.ball([0x38702c,0x58872c,0x7e9c2f][j%3],1.323*Math.sin(b),4.67+j%3*.687,1.323*Math.cos(b),1.731,1.796,1.747,0,b,0,1)
    }
    a.ball(0x89ab3a,0,6.997,0,2.18,1.836,2.045,0,0,0,1)
  }else{
    const c=k?[0x273b43,0x324c4c,0x3a5d55,0x527366]:[0x12483a,0x146044,0x277749,0x458944]
    for(let j=0;j<4;j++)a.tube(c[j],0,4.67+j*1.178,0,0,2.26-j*.385,3.46,9,0,j*.278)
  }
  return a.put()
}
export function forest(scene,renderer){
  const temp=new T.Scene(),cam=new T.OrthographicCamera(-3.35,3.35,10,0,.2,29)
  cam.position.z=12
  const sun=new T.DirectionalLight(0xffe6b1,2.12)
  sun.position.set(6,12,3)
  temp.add(sun,new T.HemisphereLight(0xfff8ed,0xacc1d2,1.78))
  const gen=[0,1,2].map(k=>{
    const mesh=treeModel(k)
    const target=new T.WebGLRenderTarget(128,192)
    renderer.setRenderTarget(target)
    temp.add(mesh);renderer.setClearColor(0,0);renderer.render(temp,cam)
    renderer.setRenderTarget(null);temp.remove(mesh)
    const pack=trees.filter(t=>t.variant===k)
    const near=new T.InstancedMesh(mesh.geometry,mesh.material,pack.length)
    near.castShadow=near.receiveShadow=true
    const far=new T.InstancedMesh(new T.PlaneGeometry(6.7,10).translate(0,5,0),
      new T.MeshBasicMaterial({map:target.texture,alphaTest:.48,side:T.DoubleSide}),pack.length)
    near.frustumCulled=false;far.frustumCulled=false
    scene.add(near,far)
    return {near,far,pack}
  })
  const dummy=new T.Object3D()
  let x=1e3,z=1e3,yaw=1e3
  return p=>{
    if(Math.hypot(x-p.x,z-p.z)<.32&&Math.abs(yaw-p.aim)<.035)return
    x=p.x;z=p.z;yaw=p.aim
    for(const {near,far,pack} of gen){
      near.count=far.count=0
      for(const t of pack){
        const d=dist(p,t)
        if(d>96)continue
        // Omit trees between the player and the chase camera, including overhanging crowns.
        if(d<13){
          const dx=t.x-p.x,dz=t.z-p.z
          const back=dz*Math.cos(yaw)-dx*Math.sin(yaw)
          const across=dx*Math.cos(yaw)+dz*Math.sin(yaw)
          const radius=t.s*(t.variant===1?3.16:2.21)
          if(back> -1.9&&back<8.8+radius&&Math.abs(across)<radius+.42)continue
        }
        const bucket=d<27?near:far
        dummy.position.set(t.x,0,t.z);dummy.scale.setScalar(t.s)
        dummy.rotation.y=d<27?t.x:Math.atan2(p.x-t.x,p.z-t.z)
        dummy.updateMatrix()
        bucket.setMatrixAt(bucket.count++,dummy.matrix)
      }
      near.instanceMatrix.needsUpdate=far.instanceMatrix.needsUpdate=true
    }
  }
}
export function scenery(scene){
  const rng=random(533)
  const plane=new T.PlaneGeometry(192,192,236,236)
  plane.rotateX(-PI/2)
  const colors=[]
  const v=plane.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i)+rng()*.59,z=v.getZ(i)+rng()*.59
    const r=region({x,z}),d=road(x,z)
    const field=[0x709038,0x91a446,0x736459,0xadb14b][r]
    const patch=Math.sin(x*.63)*Math.sin(z*.56)+Math.cos(z*.208+x*.28)
    const color=new T.Color(field).lerp(new T.Color(r===2?0x493f44:0x38713c),.2+patch*.19)
    const plaza=Math.min(...towns.map(t=>dist(t,{x,z})))-3.8
    const mix=clamp(2.78-Math.min(d,plaza)+rng()*.41,0,1)
    color.lerp(new T.Color(r===2?0x977663:r===1?0xb59971:0xc79555),mix)
    color.multiplyScalar(.83+rng()*.265)
    colors.push(color.r,color.g,color.b)
    v.setXYZ(i,x,-.025-rng()*.047,z)
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  plane.computeVertexNormals()
  const floor=new T.Mesh(plane,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
  floor.receiveShadow=true;scene.add(floor)
  for(const s of sites){
    const m=building(s)
    m.position.set(s.x,0,s.z)
    if(s.s)m.scale.setScalar(s.s)
    if(s.type==='shop'||s.type==='house')m.rotation.y=Math.atan2(towns[s.zone].x-s.x,towns[s.zone].z-s.z+2)
    scene.add(m)
  }
  const hills=new Sculpt()
  for(let j=0;j<95;j++){
    const ang=j*2.3999,r=86+rng()*32,h=13+rng()*29+(j%4===1?16:0)
    const x=Math.cos(ang)*r,z=Math.sin(ang)*r
    const w=9+rng()*18
    hills.tube(j%3===0?0x485976:0x55627b,x,h*.36,z,0,w,h*1.27,7,0,j)
    if(h>28)hills.tube(0xdbe2ed,x,h*.866,z,0,w*.218,h*.265,7,0,j)
  }
  hills.put(scene,false)
  const a=new Sculpt()
  for(let i=0;i<56;i++){
    const t=rng()*2*PI,h=35+rng()*33
    for(let j=0;j<3;j++)a.ball(0xfff7eb,Math.sin(t)*124+j*8,h+rng()*3,Math.cos(t)*124,13,3+rng()*4,12)
  }
  const clouds=a.put(scene,false)
  clouds.material=new T.MeshBasicMaterial({color:0xfff5d9,fog:false})
  // Clumps of wild grass, flowers and small stones along the trails.
  for(let k=0;k<6;k++){
    const x=rng()-.5,z=rng()-.5
    a.tube(k%2?0x85a53a:0xa1b537,x,.16,z,0,.057,.518*rng()+.187,4,0,0,x)
  }
  const grass=a.put()
  a.ball(0x918476,0,0,0,.327,.173,.27)
  const rock=a.put()
  for(const k of [-1,0,1]){
    a.tube(0x38613d,k*.23,.145,k*.041,.02,.023,.36,4)
    a.ball(k?0xffde65:0xfff8cb,k*.23,.36,k*.041,.083,.093,.079)
  }
  const flowers=a.put()
  const fake=new T.Object3D()
  for(const [m,n] of [[grass,5800],[rock,2800],[flowers,1200]]){
    const bins=new Map()
    for(let i=0;i<n;i++){
      const x=rng()*144-72,z=rng()*144-72
      fake.position.set(x,.006,z)
      const s=road(x,z)<2.24?(m===rock?.387:0):region({x,z})===2?(m===rock?3:.18):1
      fake.scale.setScalar(s*(.51+rng()*.86))
      fake.rotation.y=rng()*6.28
      fake.updateMatrix()
      if(s===0)continue
      const key=Math.floor(x/24)+Math.floor(z/24)*10
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(fake.matrix.clone())
    }
    for(const matrices of bins.values()){
      const inst=new T.InstancedMesh(m.geometry,m.material,matrices.length)
      inst.receiveShadow=true
      matrices.forEach((matrix,i)=>inst.setMatrixAt(i,matrix))
      scene.add(inst)
    }
  }
}

