import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const PI=Math.PI
export const group=(par,x=0,y=0,z=0)=>{
  const obj=new T.Group()
  obj.position.set(x,y,z)
  par?.add(obj)
  return obj
}
const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const shapes=new Map()
function geom(key,fn){
  if(!shapes.has(key)){
    let g=fn()
    if(g.index)g=g.toNonIndexed()
    g.deleteAttribute('uv')
    g.computeVertexNormals()
    shapes.set(key,g)
  }
  return shapes.get(key)
}
// Batch each rigid part once. All primitives share the same vertex-colour material.
export class Sculpt{
  geo=[]
  add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const copy=g.clone()
    copy.scale(w,h,d)
    if(rx||ry||rz)copy.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
    copy.translate(x,y,z)
    const arr=new Float32Array(copy.attributes.position.count*3)
    const col=new T.Color(c)
    for(let i=0;i<arr.length;i+=3)col.toArray(arr,i)
    copy.setAttribute('color',new T.BufferAttribute(arr,3))
    this.geo.push(copy)
    return this
  }
  box(c,x,y,z,w,h,d,...rot){
    return this.add(geom('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,...rot)
  }
  ball(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,fine=0){
    return this.add(geom('ball'+fine,()=>new T.IcosahedronGeometry(1,fine)),c,x,y,z,w,h,d,rx,ry,rz)
  }
  tube(c,x,y,z,top,bot,h,n=8,...rot){
    return this.add(geom([top,bot,n].join(),()=>new T.CylinderGeometry(top,bot,1,n,1)),c,x,y,z,1,h,1,...rot)
  }
  bake(){
    const g=mergeGeometries(this.geo)
    this.geo.length=0
    return g
  }
  put(parent,cast=true){
    const m=new T.Mesh(this.bake(),material)
    m.castShadow=cast;m.receiveShadow=true;parent?.add(m)
    return m
  }
}
const brass=0xe6ad4c,light=0xffdd88,hide=0x523024,leather=0x80432a,iron=0x344059,steel=0xacbdce,ink=0x181b2a
const cloth=[0x197750,0x214da4,0x9e1c2a,0xbf7131]
const shade=[0x104735,0x142b67,0x59182b,0x753821]
const metal=[0x485144,0xa4b2c3,0x393344,0x65504a]
const skin=0xf1ac75
// The face and mail use UV coordinates from the supplied 1096 x 682 sprite sheet.
let reference
function originalSurface(){
  if(!reference){
    const source=document.getElementById('gnum-skin').getAttribute('href')
    const map=new T.TextureLoader().load(source)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false;map.minFilter=T.LinearFilter
    reference=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  }
  return reference
}
function patch(parent,verts,uv){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv.flatMap(([x,y])=>[x/1096,1-y/682]),2))
  g.setIndex([0,1,2,0,2,3])
  parent.add(new T.Mesh(g,originalSurface()))
}
function dwarfHead(head,a){
  const hair=0x643708
  // Flat planes and the original broad hairline, eyebrows and tiny irises.
  a.tube(hair,0,.122,.093,.408,.535,.681,7)
  a.tube(hair,0,.548,.098,.259,.428,.235,7)
  a.box(hair,0,.459,-.134,.656,.185,.416)
  patch(head,[[.299,.431,-.384],[0,.431,-.419],[0,-.083,-.496],[.338,-.076,-.433]],
    [[627,74],[660,82],[661,169],[628,164]])
  patch(head,[[0,.431,-.419],[-.299,.431,-.384],[-.338,-.076,-.433],[0,-.083,-.496]],
    [[660,82],[721,85],[738,177],[661,169]])
  for(const k of [-1,1])a.box(hair,k*.354,.111,-.165,.111,.67,.446,0,0,k*.161)
  const nose=new T.BufferGeometry()
  nose.setAttribute('position',new T.Float32BufferAttribute([
    .048,.229,-.431, -.048,.229,-.431, -.076,.059,-.697, .076,.059,-.697,
    .077,-.036,-.697, -.077,-.036,-.697, -.093,-.043,-.412, .093,-.043,-.412
  ],3))
  nose.setIndex([0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,0,4,7,1,6,5,1,5,2,4,5,7,5,6,7])
  const facets=nose.toNonIndexed()
  facets.computeVertexNormals()
  a.add(facets,0xd1ad77,0,0,0,1,1,1)
  for(const k of [-1,1])a.box(0x532f0e,.164*k,-.032,-.476,.372,.129,.141,.29,0,k*.293)
  // Sectional polygon mesh. The lower beard projects far out from the chest.
  const rings=[[.006,-.308,.351,.227],[-.178,-.444,.357,.264],[-.532,-.824,.304,.261],[-.768,-.906,.246,.206]]
  const points=[]
  for(const [y,z,x,d] of rings)points.push([[x*.67,y,z-d],[-x*.67,y,z-d],[-x,y,z],[-x*.72,y,z+d],[x*.72,y,z+d],[x,y,z]])
  for(let i=0;i<3;i++)for(let j=0;j<6;j++){
    const k=(j+1)%6
    const x=576+(j%3)*9,y=240+i*23
    patch(head,[points[i][j],points[i][k],points[i+1][k],points[i+1][j]],[[x,y],[657,y],[637,y+38],[x-5,y+32]])
  }
  a.box(0x5b3206,0,-.758,-.913,.381,.04,.367)
}
export function character(side,boss=false,gnum=false){
  const elf=side===0,blue=side===1,evil=side===2
  const coat=gnum?steel:cloth[side],dark=gnum?iron:shade[side],armor=gnum?0x8d9aab:metal[side]
  const root=group(),body=group(root,0,.93),head=group(body,0,.88),cape=group(body,0,.61,.21)
  const a=new Sculpt()
  if(!gnum){
  a.tube(armor,0,.39,0,.385,.256,.62,8)
  a.tube(dark,0,.015,0,.25,.385,.41,8)
  a.tube(brass,0,-.18,0,.38,.39,.043,8)
  a.tube(hide,0,.14,0,.317,.302,.135,8)
  a.box(brass,0,.14,-.303,.19,.119,.05)
  a.box(hide,0,.14,-.334,.098,.059,.02)
  a.box(leather,-.286,.088,.106,.2,.22,.24)
  a.box(brass,-.3,.099,.235,.05,.055,.02)
  a.box(dark,0,.4,-.315,.28,.43,.07)
  a.box(brass,0,.45,-.357,.144,.144,.024,0,0,PI/4)
  a.box(coat,0,.45,-.374,.078,.078,.022,0,0,PI/4)
  a.tube(dark,0,.729,0,.28,.44,.14,9)
  a.tube(coat,0,.788,0,.29,.39,.145,9)
  a.ball(brass,-.243,.677,-.269,.096,.09,.052)
  for(const k of [-1,1]){
    a.ball(armor,k*.403,.641,0,.264,.211,.318,0,0,k*.17,1)
    a.tube(brass,k*.415,.59,0,.247,.258,.047,8,0,0,k*.15)
    if(evil)a.tube(iron,k*.49,.84,0,0,.113,.32,5,0,0,-k*.49)
  }
  }else{
    root.scale.set(1.17,.79,1.05)
    head.scale.set(.838,1.21,.93)
    a.tube(0x858689,0,.427,0,.54,.458,.791,8)
    a.tube(0x53565d,0,.053,0,.465,.451,.187,8)
    a.tube(0x8d8d8d,0,-.108,0,.455,.43,.173,8)
    a.tube(0x78797a,0,.791,0,.418,.574,.187,8)
    patch(body,[[.36,.81,-.428],[-.36,.81,-.428],[-.34,.154,-.39],[.34,.154,-.39]],[[929,166],[1080,199],[1068,287],[905,239]])
    for(const k of [-1,1]){
      a.box(0x735533,0,.489,k*.424,.081,1.119,.058,0,0,.944)
      a.box(0x737478,k*.21,-.16,0,.36,.251,.487)
      a.box(0x838489,k*.431,.658,0,.331,.31,.589,0,0,-k*.26)
    }
  }
  a.put(body)
  if(gnum)dwarfHead(head,a)
  else if(elf){
    a.ball(0x145238,0,.148,.038,.435,.488,.411,0,.15,0,1)
    a.ball(coat,0,.21,0,.412,.467,.39,0,-.13,0,1)
    a.ball(ink,0,.129,-.15,.362,.396,.29,0,0,0,1)
    a.ball(skin,0,.077,-.196,.301,.322,.28,0,0,0,1)
    for(const k of [-1,1]){
      a.tube(skin,.351*k,.151,-.174,0,.105,.347,5,0,0,-k*1.06)
      a.box(ink,k*.104,.106,-.451,.056,.068,.027)
      a.box(0x9a431c,k*.127,.184,-.452,.128,.032,.025,0,0,k*.11)
    }
    a.tube(coat,0,.391,-.071,.162,.412,.22,8,.2)
    for(let i=0;i<7;i++)a.ball(0xbb521f,.22+Math.sin(i*1.8)*.04,.29-i*.128,-.35,.13-i*.006,.185,.11)
    a.ball(brass,.23,-.37,-.35,.095)
  }else{
    a.tube(armor,0,.116,0,.342,.305,.59,10)
    a.ball(armor,0,.398,0,.37,.27,.36,0,0,0,1)
    a.tube(ink,0,.172,0,.354,.347,.119,10)
    a.tube(evil?0xd86639:brass,0,.25,0,.368,.36,.052,10)
    a.tube(iron,0,-.116,0,.325,.35,.083,10)
    a.box(brass,0,.21,-.356,.06,.437,.042)
    a.box(brass,0,.275,.347,.069,.387,.032)
    for(const k of [-1,1]){
      a.box(evil?0xff531c:ink,k*.146,.174,-.313,.18,.046,.031,0,-k*.34,k*.14)
      a.ball(brass,k*.322,.126,.055,.069,.074,.07)
      for(let j=0;j<3;j++)a.box(ink,k*(.073+j*.054),-.014,-.311+j*.019,.023,.109,.03)
      if(evil){
        a.tube(ink,k*.388,.467,0,.138,.181,.4,6,0,0,-k*.92)
        a.tube(0x5c4444,k*.54,.758,.012,.023,.138,.52,6,0,0,k*.22)
        a.tube(brass,k*.527,.586,0,.145,.15,.05,6)
      }
    }
    if(blue){
      a.tube(brass,0,.633,0,.119,.112,.143)
      for(let i=0;i<6;i++)a.ball(i%2?coat:0x3369c2,0,.78+.065*Math.sin(i*.78)-.011*i*i,.112*i,.112,.175,.166)
    }
  }
  if(boss)for(let i=0;i<8;i++){
    const t=i*PI/4
    a.tube(light,Math.sin(t)*.32,.426,Math.cos(t)*.32,0,.125,.36,5)
  }
  a.put(head)
  // Layered fabric and the embroidered faction motif on the back.
  a.box(dark,0,-.5,.072,.774,1.16,.067,-.11)
  a.box(coat,0,-.459,.117,.732,1.077,.066,-.11)
  for(const k of [-1,1]){
    a.box(brass,k*.335,-.476,.17,.02,1.01,.02,-.11)
    a.box(dark,k*.398,-.48,.04,.115,1.08,.089,-.12,0,k*.076)
    a.box(brass,k*.098,-.451,.18,.043,.277,.03,-.105,0,-k*.72)
    a.box(brass,k*.098,-.646,.201,.043,.275,.03,-.105,0,k*.72)
  }
  a.box(brass,0,-.545,.192,.056,.46,.02,-.11)
  a.box(light,0,-.533,.207,.102,.102,.03,-.11,0,PI/4)
  a.box(brass,0,-.974,.229,.7,.026,.02)
  if(elf){
    a.tube(hide,.286,-.184,.212,.115,.104,.8,7,0,0,-.16)
    a.tube(brass,.345,.158,.212,.121,.121,.055)
    for(let i=-1;i<=1;i++){
      a.box(0xeece97,.398+i*.075,.338,.212,.024,.425,.024,0,0,-.19-i*.1)
      a.box(0xe7e5ba,.425+i*.09,.482,.212,.05,.149,.047,0,0,-.19-i*.1)
    }
  }
  a.put(cape)
  cape.visible=!gnum
  const arms=[],legs=[],foot=[]
  for(const k of [-1,1]){
    const arm=group(body,k*(gnum?.518:.438),.56,0)
    if(gnum){
      a.box(0x848487,0,-.192,-.042,.259,.744,.358,.102)
      a.box(0xbaa997,0,-.598,-.118,.202,.172,.235,.102)
      patch(arm,[[.132,.17,-.178],[-.132,.17,-.178],[-.132,-.552,-.267],[.132,-.552,-.267]],[[943,161],[923,252],[1082,293],[1081,212]])
    }else{
    a.tube(dark,0,-.202,0,.145,.12,.309)
    a.tube(armor,0,-.424,-.066,.149,.118,.3,7,.34)
    a.tube(brass,0,-.509,-.098,.129,.128,.041,7,.34)
    a.ball(hide,0,-.604,-.135,.141,.159,.155)
    }
    a.put(arm)
    arms.push(arm)
    const leg=group(body,k*(gnum?.206:.179),0,0)
    if(gnum){
      a.box(0x56575b,0,-.431,0,.351,.498,.372)
      a.box(0x747579,0,-.389,0,.373,.239,.413)
      a.box(0x999a9b,0,-.697,-.032,.311,.277,.332)
      a.box(0x969697,0,-.82,-.114,.334,.201,.522,.104)
    }else{
    a.tube(ink,0,-.25,0,.159,.141,.383)
    a.tube(gnum?steel:hide,0,-.614,0,.151,.114,.426)
    a.box(gnum?steel:hide,0,-.823,-.07,.251,.194,.41)
    a.tube(armor,0,-.503,0,.164,.148,.224)
    a.tube(brass,0,-.43,0,.166,.167,.037)
    }
    a.put(leg)
    legs.push(leg)
  }
  const weapon=group(arms[1],0,-.602,-.14)
  a.box(hide,0,0,0,.064,.067,.604)
  a.box(brass,0,0,.302,.111,.103,.097)
  if(gnum){
    a.box(leather,0,0,-.564,.098,.094,1.143)
    a.box(iron,0,0,-1.031,.373,.654,.442)
    for(const k of [-1,1]){
      a.box(steel,0,k*.356,-1.031,.426,.122,.481)
      a.box(brass,k*.191,0,-1.031,.046,.228,.228,.785)
    }
  }else if(evil){
    a.box(hide,0,0,-.71,.086,.082,1.27)
    a.box(brass,0,0,-1.245,.137,.132,.29)
    for(const k of [-1,1]){
      a.box(iron,0,k*.245,-1.123,.138,.385,.36,k*.185)
      a.box(steel,0,k*.465,-1.068,.122,.202,.566,k*.22)
      a.box(0xef6934,0,k*.331,-1.124,.156,.036,.362,k*.21)
    }
  }else{
    a.box(brass,0,0,-.27,.104,.568,.105)
    a.box(0xe3efff,0,0,-.833,.063,.14,1.102)
    a.box(steel,0,-.033,-.833,.075,.076,1.093)
    a.tube(0xd8e0f5,0,0,-1.435,0,.083,.158,4,-PI/2)
  }
  a.put(weapon)
  const bow=group(arms[1],0,-.598,-.133)
  for(const k of [-1,1]){
    a.box(leather,0,k*.327,.061,.071,.67,.075,k*.22)
    a.box(brass,0,k*.788,.249,.057,.456,.066,k*.649)
    a.box(light,0,k*.486,.344,.011,.967,.012)
  }
  a.put(bow)
  const chair=group(root)
  a.box(hide,0,.65,.32,.89,.9,.12)
  a.box(iron,0,.49,0,.98,.125,.64)
  for(const k of [-1,1]){
    a.tube(iron,k*.54,.462,0,.456,.456,.118,12,0,0,PI/2)
    a.tube(brass,k*.54,.462,0,.315,.315,.135,12,0,0,PI/2)
  }
  a.put(chair)
  const prostheses=[group(arms[0]),group(head),group(legs[0])]
  a.tube(brass,0,-.355,-.052,.156,.128,.45,8,.14).put(prostheses[0])
  a.ball(0x3ddcf1,-.105,gnum?.219:.117,gnum?-.61:elf?-.47:-.35,.064).put(prostheses[1])
  a.tube(brass,0,-.634,0,.159,.14,.336).put(prostheses[2])
  return {root,body,head,cape,arms,legs,weapon,bow,chair,prostheses}
}
export function pose(m,u,t,player=false){
  const {body,head,arms,legs,cape,weapon,bow,chair}=m
  const dead=Math.min(1,u.dead*2.2),step=Math.sin(u.walk)*(u.run?.68:0)
  const crawl=u.injury?.[2]===1&&!u.chair
  m.root.position.set(u.x,u.y||0,u.z)
  m.root.rotation.y=-u.yaw
  body.rotation.z=dead*1.59
  body.rotation.x=crawl?-1.31:u.run?-.145:-.034
  body.position.y=(crawl?.39:u.chair?.69:.93)+.047*Math.abs(step)+Math.sin(t*2.7+u.id)*.014-.58*dead
  head.rotation.x=crawl?.95:u.hit>0?.19:-.03
  head.rotation.y=Math.sin(t*1.4+u.id)*.058
  cape.rotation.x=-.105-(u.run?.36:0)+Math.sin(t*3.55)*.045
  const phase=u.swing?1-u.swing/(player?(u.bow?.42:.45):.59):0
  const wind=Math.sin(phase*PI)
  arms[0].rotation.x=u.guard?1.53:step*.87+.13
  arms[0].rotation.z=-.13
  const slash=wind*Math.sin(phase*PI*2)
  arms[1].rotation.set(.31-step*.63+wind*.98+slash*.76,.12+slash*.43,.21+wind*.44)
  weapon.rotation.set(.13-wind*1.42,-.34-slash*1.96,0)
  weapon.visible=!u.bow;bow.visible=!!u.bow
  if(u.bow){
    arms[1].rotation.set(1.24+wind*.24,-.31,.1)
    bow.rotation.set(-1.3,0,-.31)
    arms[0].rotation.x=1.24-wind
  }
  if(u.guard)arms[1].rotation.x=1.59
  for(let k=0;k<2;k++)legs[k].rotation.x=u.chair?1.27:(k?step:-step)+(u.y>.1?(k?.96:-.42):0)
  arms[0].visible=u.injury?.[0]!==1
  legs[0].visible=u.injury?.[2]!==1
  chair.visible=!!u.chair
  m.prostheses.forEach((p,i)=>p.visible=u.injury?.[i]===2)
}
export function wagon(){
  const root=group(),a=new Sculpt()
  for(let i=0;i<6;i++)a.box(i%2?hide:leather,0,.725+i*.107,0,1.76,.1,2.51)
  for(const k of [-1,1]){
    for(let i=-1;i<=1;i++)a.box(0xb77939,.895*k,1.04,i*1.13,.085,.857,.118)
    for(const z of [-.844,.844]){
      const x=k*.973
      a.tube(hide,x,.606,z,.603,.603,.12,12,0,0,PI/2)
      a.tube(0xbd8245,x,.606,z,.486,.486,.135,12,0,0,PI/2)
      a.tube(brass,x,.606,z,.151,.151,.227,10,0,0,PI/2)
      for(let j=0;j<4;j++)a.box(hide,x+k*.08,.606,z,.04,1.019,.059,j*PI/4)
    }
    a.box(hide,k*.56,.858,-2.25,.083,.083,2.6)
  }
  // Harness and horse
  a.ball(0x935332,0,1.04,-2.87,.52,.598,1.14,0,0,0,1)
  a.box(leather,0,1.478,-3.55,.52,1.048,.592,-.532)
  a.box(hide,0,1.827,-4.006,.46,.488,.866,-.304)
  a.box(0x302331,0,1.973,-3.64,.369,.31,.459)
  a.box(0xdac095,0,1.65,-4.314,.48,.227,.21,-.3)
  a.box(0x812832,0,1.323,-2.766,1.023,.666,.631)
  for(const k of [-1,1]){
    a.tube(hide,k*.148,2.134,-3.824,0,.115,.321,4)
    a.ball(ink,k*.23,1.943,-4.12,.052)
  }
  a.put(root)
  const legs=[]
  for(let i=0;i<4;i++){
    const leg=group(root,i%2?.253:-.253,.909,i<2?-3.428:-2.36)
    a.tube(leather,0,-.348,0,.138,.083,.816,6)
    a.box(ink,0,-.802,0,.178,.202,.254)
    a.put(leg);legs.push(leg)
  }
  const cargo=group(root)
  for(let i=0;i<7;i++){
    const z=(i-3)*.383
    a.tube(i%2?0xd6b068:0xffe4a5,0,1.612,z,.916,.916,.398,12,PI/2)
  }
  a.box(0x652e25,0,1.337,1.35,1.218,.635,.159)
  a.box(brass,0,1.34,1.45,.24,.24,.073,0,0,.785)
  a.put(cargo)
  return {root,cargo,legs}
}
