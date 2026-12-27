import * as T from 'three'
import {forest,scenery} from './scenery.js'
import {character,pose,wagon,PI,group} from './models.js'
import {dist,near,random,clamp} from './lands.js'

export class View{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
    r.shadowMap.enabled=true
    r.shadowMap.type=T.PCFSoftShadowMap
    const scene=this.scene=new T.Scene()
    const cam=this.cam=new T.PerspectiveCamera(57,1,.07,300)
    scene.background=new T.Color(0x85c9e2)
    scene.fog=new T.FogExp2(0xffecc4,.0175)
    const sky=new T.Mesh(new T.SphereGeometry(220,32,16),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 v;
      void main(){vec3 d=normalize(v);float h=clamp(d.y*1.75,0.,1.);
        vec3 c=mix(vec3(1.,.823,.552),vec3(.088,.406,.745),pow(h,.63));
        float k=max(dot(d,normalize(vec3(-.7,.5,-.66))),0.);
        gl_FragColor=vec4(c+vec3(1.,.77,.35)*(pow(k,13.)*.77+pow(k,760.)),1.);
        #include <colorspace_fragment>
      }`
    }))
    scene.add(sky);this.sky=sky
    const light=this.sun=new T.DirectionalLight(0xffe2ac,2.25)
    light.castShadow=true
    Object.assign(light.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:95})
    light.shadow.mapSize.set(1536,1536)
    light.shadow.bias=-.00019;light.shadow.normalBias=.031
    scene.add(light,light.target,new T.HemisphereLight(0xfffaff,0xbbb1cb,1.66))
    this.trees=forest(scene,r)
    scenery(scene)
    const cv=document.createElement('canvas');cv.width=cv.height=128
    const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#171121aa');g.addColorStop(.58,'#1b121756');g.addColorStop(1,'#1b121700')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
    const shade=this.shade=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}))
    const cart=this.cart=wagon();scene.add(cart.root)
    this.models=new Map()
    this.pitch=.16
    this.particles=[]
    this.particleMesh=new T.Mesh(new T.IcosahedronGeometry(.056),new T.MeshBasicMaterial({color:0xffd96c}))
    const rng=random(512)
    const pos=[]
    for(let i=0;i<300;i++)pos.push(rng()*52-26,rng()*12,rng()*52-26)
    const motes=this.motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)),new T.PointsMaterial({color:0xffeda5,size:.036,transparent:true,opacity:.8}))
    scene.add(motes)
    this.bolt=new T.Mesh(new T.BoxGeometry(.048,.046,1.31),new T.MeshBasicMaterial({color:0xffeda2}))
    this.bolts=[]
    this.resize()
  }
  resize(){
    this.cam.aspect=innerWidth/innerHeight
    this.cam.updateProjectionMatrix()
    this.r.setPixelRatio(Math.min(devicePixelRatio,1.6,1800/innerWidth))
    this.r.setSize(innerWidth,innerHeight,false)
  }
  reset(){
    for(const {root,shade} of this.models.values()){
      this.scene.remove(root,shade)
      root.traverse(n=>n.geometry?.dispose())
    }
    this.models.clear()
    this.pitch=.16
    this.distance=8.15
    this.front=false
  }
  project(pos,h){
    const v=new T.Vector3(pos.x,h,pos.z).project(this.cam)
    return v.z<1&&v.z>0&&Math.abs(v.x)<1?[(v.x+1)*innerWidth*.5,(1-v.y)*innerHeight*.5]:null
  }
  render(game,dt){
    const {p,s}=game,{scene,cam,sun}=this,t=s.time
    const aim=p.aim+(this.front?PI-.56:0)
    this.trees({x:p.x,z:p.z,aim})
    const sin=Math.sin(aim),cos=Math.cos(aim)
    let zoom=this.distance??8.15
    for(let i=.3;i<zoom;i+=.22){
      const x=p.x-sin*i,z=p.z+cos*i
      if(near(x,z).some(o=>o.type&&Math.hypot(x-o.x,z-o.z)<o.r+.68)){
        zoom=Math.max(.42,i-.4);break
      }
    }
    this.zoom=zoom
    const y=p.y*.75+(this.front?(p.gnum?.85:1.14):1.57+zoom*.134)
    const back=zoom*Math.cos(this.pitch)
    cam.position.set(p.x-sin*back,Math.max(.39,y+zoom*Math.sin(this.pitch)),p.z+cos*back)
    cam.lookAt(p.x+sin*.2,y+.14,p.z-cos*.2)
    cam.updateMatrixWorld()
    this.sky.position.copy(cam.position)
    this.motes.position.set(p.x,Math.sin(t*.51)*.79,p.z)
    this.motes.rotation.y=t*.016
    sun.position.set(Math.round(p.x)-24,37,Math.round(p.z)+17)
    sun.target.position.set(Math.round(p.x),0,Math.round(p.z))
    const show=new Set()
    const visible=[p,...game.units,...(game.friends||[])]
    for(const u of visible){
      if(dist(u,p)>55)continue
      show.add(u.id)
      let m=this.models.get(u.id)
      const side=u.hero??u.side
      if(!m||m.side!==side){
        m=character(side,u.rank==='chief'||u.rank==='leader',u.gnum)
        m.side=side;m.shade=this.shade.clone()
        this.models.set(u.id,m)
        scene.add(m.root,m.shade)
      }
      m.root.visible=u!==p||zoom>1.56
      m.shade.visible=true
      m.shade.position.set(u.x,.013,u.z)
      pose(m,u,t,u===p||u.hero!==undefined)
    }
    for(const [id,m] of this.models)if(!show.has(id)){
      m.root.visible=m.shade.visible=false
      if(!visible.some(u=>u.id===id)){
        scene.remove(m.root,m.shade)
        m.root.traverse(n=>n.geometry?.dispose())
        this.models.delete(id)
      }
    }
    const cart=this.cart,c=s.cart
    cart.root.position.set(c.x,0,c.z)
    cart.root.rotation.y=-c.yaw
    cart.cargo.visible=!c.looted
    cart.legs.forEach((leg,i)=>leg.rotation.x=c.stop?0:Math.sin(t*8)*.38*(i%3?1:-1))
    while(this.bolts.length<game.arrows.length){
      const m=this.bolt.clone();this.bolts.push(m);scene.add(m)
    }
    this.bolts.forEach((m,i)=>{
      const b=game.arrows[i]
      m.visible=!!b
      if(b){m.position.set(b.x,b.y,b.z);m.rotation.y=-b.yaw}
    })
    for(const hit of game.sparks.splice(0)){
      for(let j=0;j<11;j++){
        const m=this.particleMesh.clone()
        m.position.set(hit.x,hit.y,hit.z)
        this.particles.push({m,v:new T.Vector3(Math.random()*7-3.5,Math.random()*6,Math.random()*7-3.5),life:.39})
        scene.add(m)
      }
    }
    this.particles=this.particles.filter(a=>{
      a.life-=dt;a.v.y-=16*dt
      a.m.position.addScaledVector(a.v,dt);a.m.scale.setScalar(Math.max(.01,a.life*3))
      if(a.life<=0)scene.remove(a.m)
      return a.life>0
    })
    this.r.render(scene,cam)
  }
}
