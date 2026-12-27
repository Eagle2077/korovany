import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Convoy,readControls} from '../src/coop.js'
import {dist,bearing} from '../src/lands.js'

const roster=[3,0,1,2].map((hero,id)=>({id,hero}))
const party=()=>new Convoy(roster.slice(0,2))
const step=1/60
test('Бойцы вдали от корована не могут начать поход. Гость запускает движение вблизи',()=>{
  const g=party()
  g.action(0,'KeyE')
  assert.equal(g.s.stage,0)
  g.players[1].z=41
  g.action(1,'KeyE')
  assert.equal(g.s.stage,1)
  const x=g.s.cart.x
  g.tick(step,new Map())
  assert.ok(g.s.cart.x<x)
  for(const p of g.players)p.z+=20
  const before=g.s.cart.x
  g.tick(step,new Map())
  assert.equal(g.s.cart.x,before)
})
test('Урон, помощь и поражение общие. Взаимный урон отключён',()=>{
  const g=party()
  const [host,guest]=g.players
  g.damage(guest,999,host)
  assert.equal(guest.max,guest.hp)
  g.damage(guest,999,{side:2})
  guest.x=host.x
  assert.equal(g.interactable().id,'revive')
  g.action(0,'KeyE')
  assert.ok(guest.hp>0)
  g.damage(g.s.cart,999,{side:1})
  g.tick(step,new Map())
  assert.equal(g.s.stage,4)
})
test('Пакеты управления не задают координаты или здоровье',()=>{
  const input=readControls({aim:0,x:777,hp:999,forward:99,right:1,attack:true})
  assert.deepEqual(input,{aim:0,forward:0,right:1,sprint:false,block:false,attack:true})
  assert.deepEqual(readControls({aim:Infinity}),{})
})
for(const n of [2,4])test('Четыре волны с отрядом из '+n+' игроков',()=>{
  const group=roster.slice(0,n)
  const g=new Convoy(group)
  const guest=new Convoy(group,1)
  g.players[1].z=41
  g.action(1,'KeyE')
  for(let i=0;i<60*150&&!g.ended;i++){
    const inputs=new Map()
    for(const p of g.players){
      const enemy=g.raiders.sort((a,b)=>dist(a,p)-dist(b,p))[0]
      const target=enemy||g.s.cart
      const range=enemy&&p.hero===0?9:1.7
      inputs.set(p.id,{aim:bearing(p,target),forward:dist(p,target)>range?1:0,attack:!!enemy})
      if(p.hp<70)g.action(p.id,'KeyH')
    }
    g.tick(step,inputs)
    if(i%5===0||g.ended)guest.receive(structuredClone(g.snapshot()))
  }
  assert.equal(g.s.stage,3)
  assert.equal(guest.s.stage,3)
  assert.equal(guest.s.raids,4)
  assert.equal(guest.s.kill,g.s.kill)
  assert.equal(guest.p.id,1)
  assert.ok(g.s.cart.hp>0)
})
