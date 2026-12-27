import {Game,living} from './game.js'
import {dist,angle} from './lands.js'

// A room has one simulation. All heroes fight for the caravan (side 3).
// The hero field determines the appearance, weapon and combat statistics.
export const limit=4
export const wavePoints=[29,12,-6,-21]
export const isHero=h=>Number.isInteger(h)&&h>=0&&h<4
export function readControls(raw){
  if(!raw||!Number.isFinite(raw.aim))return {}
  return {aim:angle(raw.aim),forward:[-1,1].includes(raw.forward)?raw.forward:0,
    right:[-1,1].includes(raw.right)?raw.right:0,sprint:raw.sprint===true,
    attack:raw.attack===true,block:raw.block===true}
}
const createHero=(id,hero,c)=>{
  const p=new Game(hero).p
  return {...p,id,hero,side:3,x:c.x+[-1.5,1.5,-3,3][id],z:c.z+5+id%2,gold:0}
}
export class Convoy extends Game{
  constructor(heroes,localId=0,notify=()=>{}){
    super(3,notify)
    this.team=true
    this.localId=localId
    this.s.units=[]
    this.s.uid=10
    const c=this.s.cart
    Object.assign(c,{id:9,x:39.5,max:320,hp:320,side:3,stop:1})
    this.s.players=heroes.map(({id,hero})=>createHero(id,hero,c))
    this.s.p=this.s.players.find(p=>p.id===localId)
    this.s.roundSize=heroes.length
  }
  get players(){return this.s.players}
  get friends(){return this.players.filter(u=>u.id!==this.localId)}
  get ended(){return this.s.stage>=3}
  goal(){
    const {cart,stage,raids}=this.s
    let point=cart,desc='Подойдите к повозке и нажмите E'
    if(stage===1){
      desc=dist(this.p,cart)>10?'Вернитесь к повозке':'Сопровождайте груз до леса'
      if(this.raiders.length){
        point=this.raiders.sort((a,b)=>dist(this.p,a)-dist(this.p,b))[0]
        desc='Волна '+raids+' из 4 · Врагов осталось '+this.raiders.length
      }
    }
    if(!living(this.p))desc='Союзник может поднять вас клавишей E'
    return {point,desc,name:'Охрана корована',icon:'cart'}
  }
  interactable(){
    if(!living(this.p))return
    const down=this.players.find(u=>!living(u)&&dist(u,this.p)<3.5)
    if(down)return {id:'revive',text:'Поднять союзника',down}
    if(!this.s.stage&&dist(this.p,this.s.cart)<3.65)return {id:'go',text:'Отправиться в путь'}
  }
  action(id,code){
    const u=this.players.find(p=>p.id===id)
    if(!u||!living(u)||this.ended)return
    this.actor=u
    if(code==='KeyE'){
      const use=this.interactable()
      if(use?.id==='go')this.s.stage=1
      if(use?.down){
        use.down.hp=Math.round(use.down.max*.55)
        use.down.dead=0
        use.down.safe=2
      }
    }
    if(code==='KeyH')this.heal()
    if(code==='KeyF'&&u.hero===0&&!u.swing)u.bow=!u.bow
    if(code==='Space')u.jumpQueued=true
    if(code==='attack')this.attack()
    this.actor=null
  }
  say(text,sound){
    if(!this.actor||this.actor.id===this.localId)super.say(text,sound)
  }
  damage(target,amount,attacker){
    if(!living(target)||target.side===attacker.side||target.safe>0)return
    if(target.guard&&target.stam>=7&&Math.abs(angle(Math.atan2(attacker.x-target.x,target.z-attacker.z)-target.aim))<1.6){
      target.stam-=7
      return
    }
    target.hp=Math.max(0,target.hp-amount)
    target.hit=.28
    this.sparks.push({x:target.x,z:target.z,y:1.12})
    if(!living(target)){
      target.dead=.01
      if(target.raid){
        this.s.kill++
        if(attacker.hero!==undefined)attacker.gold+=7
      }
    }
    if(target===this.s.p||attacker===this.s.p)super.say('',target===this.s.p?'hurt':'hit')
  }
  ambush(){
    const s=this.s,wave=++s.raids
    const count=wave+this.players.length+1
    for(let i=0;i<count;i++){
      const strong=wave===4&&i===0
      const side=strong?2:(i+wave)%3
      const u=this.spawn(side,strong?'leader':i%3?'raider':'spy',{
        x:s.cart.x+(i%4===3?1:-1)*(9+Math.floor(i/3)*2.2),z:40+(i%3-1)*2.25})
      u.raid=true
      if(strong)u.hp=u.max=215
    }
  }
  tick(dt,controls){
    if(this.ended)return
    const s=this.s,c=s.cart
    s.time+=dt
    for(const p of this.players){
      if(!living(p)){p.dead+=dt;continue}
      this.actor=p
      const keys=controls.get(p.id)||{}
      if(Number.isFinite(keys.aim))p.aim=keys.aim
      p.safe=Math.max(0,(p.safe||0)-dt)
      this.tickHero(dt,{...keys,jump:p.jumpQueued})
      p.jumpQueued=false
    }
    this.actor=null
    this.tickArrows(dt,this.players)
    const all=[...this.players.filter(living),c,...this.units.filter(living)]
    for(const u of this.units){
      this.advance(u,dt)
      if(living(u))this.ai(u,dt,all)
    }
    s.units=s.units.filter(u=>u.dead<10)
    const together=this.players.some(p=>living(p)&&dist(p,c)<=10)
    c.stop=1
    if(!living(c)||!this.players.some(living)){s.stage=4;return}
    if(s.stage!==1||this.raiders.length)return
    if(s.defended<s.raids){
      s.defended=s.raids
      c.hp=Math.min(c.max,c.hp+38)
      for(const p of this.players){
        if(!living(p)){p.hp=Math.ceil(p.max*.5);p.dead=0}
        p.bandages++
      }
    }
    if(!together)return
    if(c.x<=wavePoints[s.raids]){this.ambush();return}
    c.stop=0;c.x-=1.84*dt
    if(c.x<= -29)s.stage=3
  }
  snapshot(){
    const {time,stage,raids,kill,cart,units,players}=this.s
    return {time,stage,raids,kill,cart,units,players,arrows:this.arrows}
  }
  receive(state){
    const me=state.players.find(p=>p.id===this.localId)
    if(!me)return
    const old=this.s.p
    const prior=[...this.units,...this.players]
    for(const u of [...state.units,...state.players]){
      const prev=prior.find(a=>a.id===u.id)
      if(prev?.hp>u.hp){
        this.sparks.push({x:u.x,z:u.z,y:1.17})
        this.say('',me===u?'hurt':'hit')
      }
      if(u===me&&prev&&prev.swing<u.swing)this.say('',u.bow?'bow':'swing')
    }
    me.aim=old.aim
    Object.assign(this.s,state,{p:me})
    this.arrows=state.arrows
  }
}

