import {Peer} from 'peerjs'
import {isHero,limit,readControls} from './coop.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')
export const validCode=code=>/^[A-HJ-NP-Z2-9]{8}$/.test(code)
const prefix='korovany-2-'
const allowed=['Space','KeyE','KeyH','KeyF','attack']
const validList=list=>Array.isArray(list)&&list.length>0&&list.length<=limit&&
  list.every(row=>isHero(row?.id)&&isHero(row?.hero))&&new Set(list.map(p=>p.id)).size===list.length
// Only accept simulation numbers, booleans and known unit ranks from a host.
function validSnapshot(s,id){
  if(!validList(s?.players)||!s.players.some(p=>p.id===id)||!Array.isArray(s.units)||
     s.units.length>45||!Array.isArray(s.arrows)||s.arrows.length>16||!s.cart||
     !Number.isFinite(s.time)||!Number.isInteger(s.stage)||!Number.isInteger(s.kill)||!Number.isInteger(s.raids))return false
  const entity=u=>u&&[u.id,u.x,u.z,u.hp,u.max,u.side].every(Number.isFinite)&&isHero(u.side)&&u.max>0
  if(!entity(s.cart)||!s.units.every(entity)||!s.players.every(p=>entity(p)&&[p.gold,p.bandages,p.stam,p.aim].every(Number.isFinite)
     &&Array.isArray(p.injury)&&p.injury.length===3&&p.injury.every(Number.isFinite)))return false
  if(!s.arrows.every(a=>a&&[a.x,a.y,a.z,a.yaw].every(Number.isFinite)))return false
  return s.units.every(u=>['spy','leader','raider'].includes(u.rank))
}
export class Room{
  constructor(hero,code,signal){
    this.host=!code
    this.code=code||makeCode()
    this.signal=signal
    this.id=this.host?0:null
    this.roster=this.host?[{id:0,hero}]:[]
    this.peers=new Map()
    this.inputs=new Map()
    this.times=new Map()
    this.hero=hero
    this.last=0
    this.connect()
  }
  connect(){
    const peer=this.peer=new Peer(prefix+(this.host?this.code:'guest-'+makeCode()),{secure:true,debug:0})
    this.timeout=setTimeout(()=>this.fail('Не удалось подключиться. Проверьте код и сеть.'),22000)
    peer.on('open',()=>{
      if(this.closed)return
      if(this.host){
        clearTimeout(this.timeout)
        this.ready=true
        this.signal('lobby')
      }else{
        const conn=peer.connect(prefix+this.code,{reliable:true,serialization:'json'})
        this.server=conn
        conn.on('open',()=>conn.send({t:'join',hero:this.hero}))
        conn.on('data',m=>this.fromHost(m))
        conn.on('close',()=>this.fail('Ведущий закрыл комнату.'))
        conn.on('error',()=>this.fail('Соединение с ведущим потеряно.'))
      }
    })
    peer.on('connection',d=>{
      if(!this.host||this.closed||this.peers.size>=8){d.close();return}
      this.addGuest(d)
    })
    peer.on('error',err=>{
      if(this.closed)return
      if(this.host&&this.ready&&err.type==='webrtc')return
      this.fail(err.type==='peer-unavailable'?'Комната не найдена. Проверьте код.':
        'Нет соединения с сетью игры. Попробуйте ещё раз.')
    })
    peer.on('disconnected',()=>{
      if(!this.closed&&this.ready&&!peer.destroyed){
        this.retry=setTimeout(()=>{if(!this.closed&&peer.disconnected)peer.reconnect()},2200)
      }
    })
  }
  addGuest(conn){
    let id=null,lastAction=0,removed=false
    this.peers.set(conn,null)
    const drop=()=>{
      if(removed||this.closed)return
      removed=true;this.peers.delete(conn)
      if(id===null)return
      this.inputs.delete(id);this.times.delete(id)
      this.roster=this.roster.filter(p=>p.id!==id)
      this.signal('drop',id)
      this.lobby()
    }
    const wait=setTimeout(()=>{if(id===null){conn.close();drop()}},18000)
    conn.on('close',drop);conn.on('error',drop)
    conn.on('data',m=>{
      if(removed||!m||typeof m!=='object'||this.closed)return
      if(id===null){
        if(m.t!=='join'||!isHero(m.hero))return
        clearTimeout(wait)
        if(this.started||this.roster.length>=limit){
          conn.send({t:'busy'});setTimeout(()=>{conn.close();drop()},500);return
        }
        id=[1,2,3].find(i=>!this.roster.some(p=>p.id===i))
        this.peers.set(conn,id)
        this.roster.push({id,hero:m.hero})
        this.lobby()
        return
      }
      if(!this.started)return
      const now=performance.now()
      if(m.t==='keys'){
        this.inputs.set(id,readControls(m.keys))
        this.times.set(id,now)
      }else if(m.t==='action'&&allowed.includes(m.key)&&now-lastAction>30){
        lastAction=now
        this.signal('action',{id,key:m.key})
      }
    })
  }
  lobby(){
    if(this.started||this.closed)return
    this.signal('lobby')
    for(const [d,id] of this.peers)if(d.open&&id!==null)d.send({t:'lobby',id,list:this.roster})
  }
  fromHost(m){
    if(!m||this.closed)return
    if(m.t==='busy')return this.fail('Отряд уже в пути или все места заняты.')
    if(m.t==='lobby'&&validList(m.list)&&m.list.some(p=>p.id===m.id&&p.hero===this.hero)){
      clearTimeout(this.timeout)
      this.ready=true;this.id=m.id;this.roster=m.list;this.started=false
      this.signal('lobby')
    }else if(m.t==='start'&&this.ready&&!this.started){
      this.started=true;this.signal('start')
    }else if(m.t==='world'&&this.started&&validSnapshot(m.state,this.id)){
      this.signal('world',m.state)
    }
  }
  start(){
    if(!this.host||this.started||this.roster.length<2)return
    this.started=true
    this.inputs.clear();this.times.clear()
    this.broadcast({t:'start'})
    this.signal('start')
  }
  broadcast(msg){
    for(const [d,id] of this.peers){
      if(id!==null&&d.open&&d.dataChannel.bufferedAmount<131072)d.send(msg)
    }
  }
  action(key){
    if(this.host)this.signal('action',{id:0,key})
    else if(this.server?.open)this.server.send({t:'action',key})
  }
  input(now,keys){
    if(!this.host){
      if(this.server?.open&&now-this.last>32){
        this.server.send({t:'keys',keys});this.last=now
      }
      return
    }
    this.inputs.set(0,keys)
    for(const [id,t] of this.times)if(now-t>450)this.inputs.delete(id)
  }
  sync(now,game){
    if(!this.host||now-this.last<48&&!game.ended)return
    this.last=now
    this.broadcast({t:'world',state:game.snapshot()})
  }
  fail(message){
    if(this.closed)return
    this.close();this.signal('error',message)
  }
  close(){
    this.closed=true
    clearTimeout(this.timeout);clearTimeout(this.retry)
    this.peer.destroy()
    this.peers.clear()
  }
}
