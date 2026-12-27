import {towns,shops,dist,angle,bearing,move,clear,near,clamp} from './lands.js'

export const commands=['Следовать за мной','Штурмовать дворец','Охранять форт']
const route=[towns[0],towns[2],towns[1],towns[3]]
export const unitName=u=>u.gnum?'Гнум':u.rank==='chief'?'Командир':u.rank==='escort'?'Охрана':u.rank==='spy'?'Шпион':u.rank==='leader'?['Старейшина','Командир','Воевода'][u.side]:['Партизан','Стражник','Налётчик'][u.side]
const body=(side,x,z,hp)=>({side,x,z,hp,max:hp,yaw:0,walk:0,run:0,hit:0,swing:0,cd:0,dead:0})
const offset=(a,x,z)=>({x:a.x+x,z:a.z+z})
export const living=a=>a.hp>0
export class Game{
  constructor(side,notify=()=>{},saved=null){
    this.notify=notify
    this.sparks=[]
    this.arrows=[]
    if(saved){
      this.s=saved
      this.arrows=saved.arrows||[]
      return
    }
    const home=towns[side]
    this.s={
      time:0,side,order:0,stage:0,raids:0,raidTime:side===2?27:64,defended:0,robbed:0,kill:0,
      uid:1,units:[],cart:{x:-19,z:40,yaw:-Math.PI/2,goal:0,looted:false,stop:0,angry:0},
      p:{...body(side,home.x,home.z+7,[108,150,134,164][side]),id:0,y:0,dy:0,gnum:side===3,
        gold:25,bandages:3,damage:0,stam:100,injury:[0,0,0],bleed:0,chair:false,
        injuryCd:0,guard:false,bow:side===0,aim:0}
    }
    for(let i=0;i<3;i++){
      this.spawn(i,i===1?'chief':'leader',offset(towns[i],1.44,-1))
      for(let k=0;k<(i===2?4:3);k++)this.spawn(i,'soldier',offset(towns[i],k%2===0?-3:3,1+Math.floor(k/2)*3))
    }
    if(side===3)this.s.cart.x=37
    this.escort()
  }
  save(){return JSON.stringify({...this.s,arrows:this.arrows})}
  get p(){return this.actor||this.s.p}
  get units(){return this.s.units}
  get home(){return towns[this.s.side]}
  get chief(){return this.units.find(u=>u.rank==='chief')}
  get raiders(){return this.units.filter(u=>living(u)&&u.raid)}
  spawn(side,rank,pos){
    const hp=rank==='chief'||rank==='leader'?124:rank==='escort'?39:rank==='spy'?38:54
    const u={...body(side,pos.x,pos.z,hp),id:this.s.uid++,base:pos,rank,yaw:Math.PI}
    move(u,0,0)
    this.units.push(u)
    return u
  }
  escort(){
    const c=this.s.cart
    for(const k of [-1,1]){
      const u=this.spawn(3,'escort',offset(c,0,k*1.85))
      u.flank=k
      if(this.s.side!==3&&k===1){
        u.gnum=true
        u.hp=u.max=66
      }
    }
  }
  say(msg,event='info'){this.notify(msg,event)}
  goal(){
    const {side,stage,cart,order,units}=this.s
    const raiders=this.raiders
    const nearest=arr=>arr.reduce((a,b)=>dist(this.p,b)<dist(this.p,a)?b:a,arr[0])
    const objective=(name,desc,point,icon='flag')=>({name,desc,point,icon})
    if(side===3){
      if(stage===3)return objective('Свободная игра','Корован в безопасности',cart,'cart')
      if(raiders.length)return objective('Засада на дороге','Защитите груз от налётчиков',nearest(raiders),'hammer')
      return objective('Заказ Гнума',!stage?'Подойдите к коровану и нажмите E':
        dist(cart,this.p)>10?'Догоните корован':'Проведите корован до лесной заставы',cart,'cart')
    }
    if(side===1&&stage===0)return objective('На службе империи','Получите приказ командира',this.chief)
    if(raiders.length&&(side!==2||order!==1||!living(this.chief))&&stage<3)
      return objective(['Защитите деревню','Защитите дворец','Шпионы у форта'][side],'Осталось врагов — '+raiders.length,nearest(raiders),'axe')
    if(stage===3)return objective('Свободная игра',raiders.length?'Враг у ваших ворот':'Следующий корован',nearest(raiders)||cart,raiders.length?'axe':'cart')
    if(side===0){
      if(!stage)return objective('Лёгкая добыча','Остановите корован и заберите груз',cart,'cart')
      return objective('Ответный удар','Победите командира дворца',this.chief,'axe')
    }
    if(side===1){
      if(stage===1)return objective('Приказ командира','Отбейте нападение на дворец',this.home)
      if(stage===2){
        const targets=units.filter(u=>u.side===0&&u.rank==='leader'&&living(u))
        if(!targets.length)return objective('Служба исполнена','Доложите командиру',this.chief)
        return objective('Приказ о вылазке','Победите старейшину эльфов',targets[0],'axe')
      }
    }
    return !stage?objective('Военный совет','Отдайте приказ войскам клавишей Q',towns[1])
      :objective('Конец империи','Сразите командира дворца',this.chief,'axe')
  }
  complete(){
    if(this.s.stage===3)return
    this.s.stage=3
    this.p.gold+=100
    this.say('Цель достигнута!  +100 золотых','win')
  }
  interactable(){
    const p=this.p,c=this.s.cart
    if(dist(c,p)<3.35){
      if(p.gnum&&!this.s.stage)return {id:'convoy',text:'Начать сопровождение'}
      if(!p.gnum&&!c.looted)return {id:'loot',text:'Ограбить корован'}
    }
    if(this.s.side===1&&living(this.chief)&&dist(p,this.chief)<3.3)return {id:'chief',text:'Поговорить с командиром'}
    if(shops.some(shop=>dist(shop,p)<4.35))return {id:'trade',text:'Торговля и лечение'}
  }
  interact(){
    const what=this.interactable()?.id,s=this.s,c=s.cart
    if(what==='convoy'){
      s.stage=1
      this.say('Держитесь рядом с повозкой!','order')
    }else if(what==='loot'){
      if(s.units.some(u=>u.side===3&&living(u))){
        c.angry=20;c.stop=12
        this.say('Сначала одолейте охрану корована','danger')
      }else{
        c.looted=true;c.stop=9;s.robbed++
        this.p.gold+=75;this.p.bandages++
        this.say('Добыча!  +75 золотых и бинт','buy')
        if(s.side===0&&!s.stage){
          s.stage=1
          if(!s.defended&&!this.raiders.length)this.raid()
        }
      }
    }else if(what==='chief'){
      if(!s.stage){s.stage=1;this.raid()}
      else if(s.stage===2&&!this.units.some(u=>living(u)&&u.side===0&&u.rank==='leader'))this.complete()
      else this.say(this.goal().desc)
    }else if(what==='trade')return what
    else this.say('Подойдите к повозке, торговцу или командиру')
  }
  command(index){
    if(this.s.side!==2||!commands[index])return
    this.s.order=index
    if(!this.s.stage)this.s.stage=1
    this.say(commands[index]+'!','order')
  }
  raid(){
    const {side}=this.s
    this.s.raids++
    this.s.raidTime=92
    const sides=[[1,2,1,2],[2,0,2,0],[1,0,1,0],[2,0,2]][side]
    sides.forEach((f,i)=>{
      const axis=i%2===0
      const start=side===3?offset(this.s.cart,-8-i*1.55,i*2-2):
        offset(this.home,axis?(side===1?-1:1)*(16+i):i-2,axis?i-1:(side===0?-1:1)*(17+i))
      const u=this.spawn(f,i===0?'spy':'raider',start)
      u.raid=true
    })
    this.say(['Набег на деревню!','Тревога! Защитите дворец','Шпионы атакуют форт!','Засада! Враги на дороге!'][side],'danger')
  }
  goods(){
    const p=this.p
    return [
      ['Бинт','Остановить кровь в бою и вернуть 38 здоровья',9,()=>p.bandages++],
      ['Помощь лекаря','Восстановить здоровье и остановить кровь',12,()=>{p.hp=p.max;p.bleed=0},p.hp===p.max&&!p.bleed],
      ['Заточка оружия','Урон всех атак +6',40,()=>p.damage+=6,p.damage>=24],
      ['Кольчуга','Максимум здоровья +25',55,()=>{p.hp+=25;p.max+=25;p.mail=true},p.mail],
      ['Коляска','Передвигаться без ноги',15,()=>p.chair=true,p.injury[2]!==1||p.chair],
      ...['Протез руки','Зачарованный глаз','Протез ноги'].map((n,i)=>[n,['Вернуть силу удара','Вернуть полный обзор','Снова бегать и прыгать'][i],32,()=>{
        p.injury[i]=2
        if(i===2)p.chair=false
        if(![p.injury[0],p.injury[2]].includes(1))p.bleed=0
      },p.injury[i]!==1])
    ]
  }
  buy(index){
    const [name,,cost,apply,disabled]=this.goods()[index]
    if(disabled||this.p.gold<cost)return false
    this.p.gold-=cost;apply();this.say(name,'buy')
    return true
  }
  heal(){
    const p=this.p
    if(!p.bandages)return this.say('Бинты закончились','danger')
    if(!p.bleed&&p.hp>=p.max)return this.say('Здоровье в норме')
    p.bandages--;p.bleed=0;p.hp=Math.min(p.max,p.hp+38)
    this.say('Рана перевязана','heal')
  }
  wound(i){
    const p=this.p
    if(p.injury[i])return
    p.injury[i]=1;p.injuryCd=22
    if(i!==1)p.bleed=1
    this.say(['Потеря руки! Удар ослаблен','Потеря глаза! Нужен протез','Потеря ноги! Вы можете ползти'][i],'danger')
  }
  damage(target,amount,attacker){
    if(!living(target)||attacker.side===target.side)return
    const p=this.p,s=this.s
    if(target===p&&p.guard&&p.stam>6&&Math.abs(angle(bearing(p,attacker)-p.aim))<1.6){
      p.stam-=7;this.say('','block')
      this.sparks.push({...p,y:p.y+1.35,kind:'block'})
      return
    }
    target.hp=Math.max(0,target.hp-amount)
    target.hit=.28
    this.sparks.push({...target,y:(target.y||0)+1.3,amount,kind:target===p?'hurt':'hit'})
    if(!p.gnum&&(target.side===3||attacker.side===3)){s.cart.stop=12;s.cart.angry=20}
    if(target===p){
      this.say('','hurt')
      if(living(p)&&p.hp<p.max*.63&&p.injuryCd<=0){
        const start=(attacker.id+Math.floor(s.time))%3
        for(let k=0;k<3;k++){
          const i=(start+k)%3
          if(!p.injury[i]){this.wound(i);break}
        }
      }
    }else if(Math.min(dist(p,target),dist(p,attacker))<14)this.say('','hit')
    if(!living(target)){
      target.dead=.01
      if(attacker===p){
        s.kill++;p.gold+=7
        this.say('+7 золотых','coin')
      }
    }
  }
  attack(){
    const p=this.p
    if(p.cd>0||p.guard||!living(p))return
    const bow=p.bow,reach=bow?28:3.45
    p.cd=bow?.72:p.gnum?.77:(p.hero??p.side)===2?.68:.5
    p.swing=bow?.42:.45
    const targets=this.units.filter(u=>living(u)&&u.side!==p.side&&dist(p,u)<reach
      &&Math.abs(angle(bearing(p,u)-p.aim))<(bow?.4:1.5)&&clear(p,u,0))
    const score=u=>dist(p,u)*.08+Math.abs(angle(bearing(p,u)-p.aim))*4
    targets.sort((a,b)=>score(a)-score(b))
    p.yaw=targets.length?bearing(p,targets[0]):p.aim
    p.lock=.34
    this.say('',bow?'bow':'swing')
    if(bow){
      const t=targets[0]
      this.arrows.push({x:p.x,z:p.z,y:1.52+p.y,yaw:p.yaw,life:.9,target:t?.id,owner:p.id})
    }else p.pending=.22
  }
  advance(u,dt){
    u.hit=Math.max(0,u.hit-dt);u.swing=Math.max(0,u.swing-dt);u.cd-=dt
    if(!living(u)){u.dead+=dt;return}
    u.run=0
  }
  tickHero(dt,keys){
    const p=this.p
    this.advance(p,dt)
    p.injuryCd-=dt;p.lock=(p.lock||0)-dt
    if(p.bleed)p.hp=Math.max(0,p.hp-2*dt)
    const cripple=p.injury[2]===1
    const {forward=0,right=0}=keys
    const walk=forward||right
    p.guard=!!keys.block&&p.stam>1&&!p.swing
    const sprint=walk&&keys.sprint&&p.stam>1&&!cripple&&!p.guard
    p.stam=clamp(p.stam+(sprint?-14:p.guard?-2.8:13)*dt,0,100)
    if(keys.jump&&p.y===0&&!cripple&&p.stam>10){
      p.dy=7.9;p.stam-=10;this.say('','jump')
    }
    p.dy-=21*dt;p.y=Math.max(0,p.y+p.dy*dt)
    if(!p.y)p.dy=0
    if(walk){
      const speed=cripple?(p.chair?4.3:1.5):p.guard?2.8:sprint?9.3:5.6
      const a=p.aim+Math.atan2(right,forward)
      move(p,Math.sin(a)*speed*dt,-Math.cos(a)*speed*dt)
      p.run=speed;p.walk+=speed*dt*2.3
      if(p.lock<=0)p.yaw+=angle((p.guard?p.aim:a)-p.yaw)*Math.min(1,dt*18)
    }else if(p.lock<=0)p.yaw+=angle(p.aim-p.yaw)*Math.min(1,dt*16)
    if(keys.attack)this.attack()
    const force=p.injury[0]===1?.55:1
    if(p.pending>0&&(p.pending-=dt)<=0){
      for(const u of this.units){
        if(u.side!==p.side&&living(u)&&dist(u,p)<3.65&&Math.abs(angle(bearing(p,u)-p.yaw))<1.67&&clear(u,p,0))
          this.damage(u,Math.round(([26,32,42,52][p.hero??p.side]+p.damage)*force),p)
      }
    }
  }
  tickArrows(dt,players){
    for(const a of this.arrows){
      const p=players.find(p=>p.id===(a.owner??0))
      if(!p){a.life=0;continue}
      const force=p.injury[0]===1?.55:1
      a.life-=dt
      const t=this.units.find(u=>u.id===a.target&&living(u))
      if(t){
        a.yaw=bearing(a,t)
        a.y+=(1.18-a.y)*Math.min(1,dt*35/(dist(a,t)||.1))
      }
      a.x+=Math.sin(a.yaw)*dt*35;a.z-=Math.cos(a.yaw)*dt*35
      if(near(a.x,a.z).some(o=>dist(o,a)<o.r))a.life=0
      const hit=this.units.find(u=>u.side!==p.side&&living(u)&&dist(u,a)<.85)
      if(hit&&a.life>0){this.damage(hit,Math.round((35+p.damage)*force),p);a.life=0}
    }
    this.arrows=this.arrows.filter(a=>a.life>0)
  }
  tick(dt,keys={}){
    if(!living(this.p))return
    const s=this.s,p=this.p
    s.time+=dt
    this.tickHero(dt,keys)
    this.tickArrows(dt,[p])
    this.updateCart(dt)
    const hadRaid=this.raiders.length
    const alive=[p,...this.units.filter(living)]
    for(const u of this.units){
      this.advance(u,dt)
      if(living(u))this.ai(u,dt,alive)
    }
    if((hadRaid||s.raids>s.defended)&&this.raiders.length===0){
      s.defended++;p.gold+=30
      if(s.side===1&&s.stage===1)s.stage=2
      this.say('Набег отбит!  +30 золотых','buy')
    }
    if(!p.gnum&&(s.side!==1||s.stage>0)){
      s.raidTime-=dt
      if(s.raidTime<=0&&!this.raiders.length)this.raid()
    }
    if(!living(this.chief)&&s.side===1&&s.stage!==3){
      this.chief.rank='fallen'
      this.spawn(1,'chief',offset(this.home,0,-3))
      this.say('На смену павшему пришёл новый командир','order')
    }
    if(!living(this.chief)&&s.side!==1&&!p.gnum&&s.stage>0&&!this.raiders.length&&(s.side!==0||s.defended))this.complete()
    s.units=s.units.filter(u=>u.dead<38||u.rank==='chief'||u.rank==='leader')
  }
  updateCart(dt){
    const c=this.s.cart
    c.angry=Math.max(0,c.angry-dt)
    c.stop=Math.max(0,c.stop-dt)
    if(this.p.gnum&&this.s.stage!==3){
      if(!this.s.stage||dist(c,this.p)>10||this.raiders.length){c.stop=.1;return}
      if(c.x<18&&this.s.raids===0||c.x< -6&&this.s.raids===1){this.raid();return}
      if(c.x<= -24){this.complete();return}
    }else if(!this.p.gnum&&!c.looted&&dist(c,this.p)<3.3)c.stop=Math.max(.7,c.stop)
    if(c.stop>0)return
    const t=route[c.goal]
    c.yaw=bearing(c,t)
    const speed=c.looted?3.4:1.85
    c.x+=Math.sin(c.yaw)*dt*speed;c.z-=Math.cos(c.yaw)*dt*speed
    if(dist(c,t)<.15){
      c.goal=(c.goal+1)%4
      if(c.looted&&dist(c,this.p)>14){
        c.looted=false;this.escort()
      }
    }
  }
  ai(u,dt,all){
    const s=this.s,p=this.p,c=s.cart
    const escort=u.side===3,ally=u.side===s.side
    const troop=ally&&s.side===2&&u.rank==='soldier'
    const fixed=u.rank==='chief'||u.rank==='leader'
    let target=null,range=escort?9:fixed?7:12
    for(const t of all){
      if(!living(t)||u.side===t.side)continue
      if(!this.team&&(escort?(p.gnum?!t.raid:t!==p||!c.angry):((t.side===3&&!p.gnum)||u.raid&&t.raid)))continue
      if((u.raid&&t.side!==p.side)||(t.raid&&!ally))continue
      const d=dist(u,t)
      if(d<range&&clear(u,t,0)){range=d;target=t}
    }
    if(u.pending>0&&(u.pending-=dt)<=0){
      const t=all.find(e=>e.id===u.victim)
      if(t&&dist(u,t)<2.85&&living(t)&&(!t.y||t.y<1.15)&&clear(u,t,0))
        this.damage(t,t===p?(fixed?16:11):fixed?17:10,u)
    }
    if(u.swing>0)return
    let destination=u.base,speed=troop?6.7:3.35
    if(target){
      u.yaw=bearing(u,target)
      if(range<2.05){
        if(u.cd<=0){
          u.swing=.59;u.pending=.34;u.cd=1.45+(u.id%3)*.13;u.victim=target.id
          if(dist(u,p)<6)this.say('','swing')
        }
        return
      }
    }else if(escort){
      destination=offset(c,Math.cos(c.yaw)*u.flank*1.85,Math.sin(c.yaw)*u.flank*1.85)
      speed=4
    }else if(u.raid)destination=p.gnum||this.team?c:this.home
    else if(troop&&s.order!==2){
      const t=s.order?towns[1]:p
      destination=offset(t,(u.id%2?1:-1)*2.25,1+u.id%4)
    }
    const dest=target||destination
    if(dist(u,dest)<.36)return
    // Route around trunks and walls by looking for an open tangent.
    let a=bearing(u,dest)
    const step=speed*dt
    for(const b of near(u.x,u.z)){
      const d=dist(u,b),delta=angle(bearing(u,b)-a)
      if(d<b.r+1.35&&Math.abs(delta)<1.5&&Math.abs(Math.sin(delta)*d)<b.r+.47){
        a=bearing(u,b)-(delta<0?-1:1)*Math.asin(Math.min(1,(b.r+.49)/d))
      }
    }
    u.yaw=a;u.walk+=step*2.3;u.run=speed
    move(u,Math.sin(a)*step,-Math.cos(a)*step)
    for(const t of all){
      if(t===u)continue
      const d=dist(u,t)
      if(d<1&&d>.001)move(u,(u.x-t.x)*(.99-d)/d*.45,(u.z-t.z)*(.99-d)/d*.45)
    }
  }
}
