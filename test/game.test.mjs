import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,living} from '../src/game.js'
import {road,dist,bearing,roles,trees,towns} from '../src/lands.js'
import {forest} from '../src/scenery.js'
import {Scene,Matrix4} from 'three'

const dt=1/60
function advance(g,t,keys){
  for(let i=0;i<Math.round(t/dt);i++)g.tick(dt,keys)
}
function questRun(side){
  const events=[]
  const game=new Game(side,(m,id)=>events.push(id))
  const p=game.p
  if(side===2)game.command(1)
  for(let i=0;i<60*115&&game.s.stage!==3&&living(p);i++){
    const enemy=game.units.filter(u=>living(u)&&u.side!==side&&dist(u,p)<(side===0?20:5))
      .sort((a,b)=>dist(a,p)-dist(b,p))[0]
    const dest=enemy||game.goal().point
    p.aim=bearing(p,dest)
    const interaction=game.interactable()?.id
    if(interaction==='chief'||interaction==='loot'||interaction==='convoy')game.interact()
    if((p.hp<65||p.bleed)&&p.bandages)game.heal()
    game.tick(dt,{attack:!!enemy,forward:dist(p,dest)>(enemy&&side===0?8:2),sprint:true})
  }
  assert.ok(living(p))
  assert.equal(game.s.stage,3,game.goal().desc+' @ '+[p.x,p.z])
  assert.equal(events.filter(e=>e==='win').length,1)
  assert.equal(game.goal().name,'Свободная игра')
  return game
}
for(const [side,role] of roles.entries())test(role.name+' — от старта до свободной игры',()=>{
  const game=questRun(side)
  if(side===0){assert.equal(game.s.robbed,1);assert.equal(game.s.defended,1)}
  if(side===1){assert.ok(living(game.chief));assert.ok(game.s.defended)}
  if(side===2){assert.equal(game.s.order,1);assert.ok(!living(game.chief))}
  if(side===3){assert.equal(game.s.defended,2);assert.equal(game.s.robbed,0)}
})
test('A short jump lands and sprint consumes stamina',()=>{
  const g=new Game(1)
  g.tick(dt,{jump:true})
  assert.ok(g.p.y>0)
  advance(g,1,{forward:1,sprint:true})
  assert.equal(g.p.y,0)
  assert.ok(g.p.stam<100&&g.p.z< -40)
})
test('The cart travels and waits on contact. Loot and reward can only be taken once',()=>{
  const g=new Game(0),c=g.s.cart
  const start=c.x
  advance(g,1)
  assert.ok(c.x<start)
  Object.assign(g.p,{x:c.x,z:c.z+1.4})
  g.interact()
  assert.ok(c.stop>0&&!c.looted)
  const guards=g.units.filter(u=>u.rank==='escort')
  assert.equal(guards.filter(u=>u.gnum).length,1)
  for(const u of guards)g.damage(u,100,g.p)
  g.interact()
  const gold=g.p.gold
  assert.ok(c.looted&&gold===25+14+75)
  assert.deepEqual(new Set(g.raiders.map(u=>u.side)),new Set([1,2]))
  g.interact()
  assert.equal(g.p.gold,gold)
  advance(g,1)
  assert.ok(guards.every(u=>g.units.includes(u)&&u.dead>.9))
})
test('Commander receives no friendly damage. Frontal block stops a blow',()=>{
  const g=new Game(1)
  g.damage(g.chief,100,g.p)
  assert.equal(g.chief.hp,g.chief.max)
  const u=g.spawn(0,'spy',{x:g.p.x,z:g.p.z-1})
  g.tick(dt,{block:true})
  g.damage(g.p,18,u)
  assert.equal(g.p.hp,g.p.max)
  u.z=g.p.z+1
  g.damage(g.p,18,u)
  assert.equal(g.p.hp,g.p.max-18)
})
test('Arm injury causes bleeding. Bandage and prosthesis work. Untreated bleeding kills',()=>{
  const g=new Game(2)
  g.wound(0)
  advance(g,6)
  assert.ok(g.p.hp<124&&g.p.bleed)
  const doomed=new Game(2,()=>{},JSON.parse(g.save()))
  doomed.s.raidTime=500
  advance(doomed,70)
  assert.ok(!living(doomed.p))
  g.heal()
  assert.equal(g.p.bleed,0)
  assert.equal(g.p.bandages,2)
  assert.equal(g.buy(5),false)
  assert.equal(g.p.gold,25)
  g.p.gold+=10
  assert.ok(g.buy(5))
  assert.equal(g.p.gold,3)
  assert.equal(g.p.injury[0],2)
})
test('Lost leg changes speed. A chair and then a prosthesis restore mobility',()=>{
  const g=new Game(1)
  g.p.gold=110
  g.wound(2)
  g.tick(dt,{forward:1,jump:true})
  assert.ok(!g.p.y&&g.p.run<2)
  assert.ok(g.buy(4))
  g.tick(dt,{forward:1,jump:true})
  assert.ok(!g.p.y&&g.p.run>3&&g.p.chair)
  assert.ok(g.buy(7))
  g.tick(dt,{forward:1,jump:true})
  assert.ok(g.p.y>0&&!g.p.chair&&!g.p.bleed)
})
test('An eye injury does not bleed and the shop restores sight',()=>{
  const g=new Game(1)
  g.wound(1)
  advance(g,1)
  assert.equal(g.p.bleed,0)
  assert.equal(g.p.hp,g.p.max)
  g.p.gold=50
  assert.ok(g.buy(6))
  assert.equal(g.p.injury[1],2)
  assert.equal(g.buy(6),false)
})
test('Save round trip preserves a flying arrow, quest, injury and enemies',()=>{
  const g=new Game(0)
  g.wound(2)
  g.raid()
  g.attack()
  advance(g,.05)
  const loaded=new Game(0,()=>{},JSON.parse(g.save()))
  assert.ok(loaded.arrows.length)
  assert.equal(loaded.save(),g.save())
  advance(loaded,2);advance(g,2)
  assert.equal(loaded.save(),g.save())
})
test('Commanded units change course, attackers include spies and elves',()=>{
  const g=new Game(2)
  const u=g.units.find(u=>u.side===2&&u.rank==='soldier')
  const start=u.x
  g.command(1);advance(g,3)
  assert.ok(u.x>start+9)
  g.command(2);advance(g,4)
  assert.ok(dist(u,u.base)<2)
  g.command(0);g.p.z+=8;advance(g,3)
  assert.ok(dist(u,g.p)<5)
  g.raid()
  assert.ok(g.raiders.some(u=>u.rank==='spy')&&g.raiders.some(u=>u.side===0))
})
test('The elven quadrant is densest and long paths are clear of trunks',()=>{
  const count=towns.map((_,i)=>trees.filter(t=>t.zone===i).length)
  assert.ok(count[0]>Math.max(...count.slice(1)))
  for(const t of trees)assert.ok(road(t.x,t.z)>=3.9)
  for(const t of trees)assert.ok(Math.min(...towns.map(a=>dist(a,t)))>=15)
})
test('Crossing 27 metres swaps the same tree between a billboard and a 3D mesh',()=>{
  const scene=new Scene()
  const update=forest(scene,{render(){},setRenderTarget(){},setClearColor(){}})
  const t=trees.find(t=>t.zone===0&&Math.abs(t.x)<45&&Math.abs(t.z)<30)
  function measure(d){
    update({x:t.x,z:t.z+d,aim:0})
    const instances=[]
    for(const mesh of scene.children){
      const matrix=new Matrix4()
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix)
        if(Math.hypot(t.x-matrix.elements[12],t.z-matrix.elements[14])<.001)
          instances.push(mesh.geometry.type)
      }
    }
    return instances
  }
  assert.deepEqual(measure(27.25),['PlaneGeometry'])
  assert.deepEqual(measure(26.75),['BufferGeometry'])
  assert.deepEqual(measure(27.25),['PlaneGeometry'])
})

