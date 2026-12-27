export const roles = [
  {name:'Лесные эльфы', hero:'Лесная лучница', tag:'Грабьте корованы и защищайте лес.', icon:'leaf', weapon:'Лук'},
  {name:'Стража дворца', hero:'Страж дворца', tag:'Отражайте набеги на дворец.', icon:'shield', weapon:'Меч'},
  {name:'Тёмный владыка', hero:'Тёмный владыка', tag:'Ведите войска на штурм дворца.', icon:'axe', weapon:'Секира'},
  {name:'Гнум', hero:'Гнум', tag:'Проведите корован через засады.', icon:'hammer', weapon:'Молот'}
]
export const towns = [
  {name:'Шепчущий лес',x:-40,z:40},
  {name:'Дворец императора',x:40,z:-40},
  {name:'Чёрный форт',x:-40,z:-40},
  {name:'Вольный торг',x:40,z:40}
]
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const angle=d=>Math.atan2(Math.sin(d),Math.cos(d))
export const region=p=>p.z<0?(p.x<0?2:1):(p.x<0?0:3)
export const road=(x,z)=>Math.min(Math.max(Math.abs(Math.abs(x)-40),Math.abs(z)-40),Math.max(Math.abs(Math.abs(z)-40),Math.abs(x)-40),Math.max(Math.abs(Math.abs(x)-Math.abs(z))*.707,Math.abs(x)-40,Math.abs(z)-40))
export const edge=68
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const trees=[],sites=[],blocks=[],shops=[]
function site(type,zone,x,z,r,extra={}){
  const item={x:towns[zone].x+x,z:towns[zone].z+z,type,zone,r,...extra}
  sites.push(item)
  if(r)blocks.push(item)
  return item
}
for(let i=0;i<4;i++){
  const dir=i===0||i===1?1:-1
  const shop=site('shop',i,dir*7,3,1.7)
  shops.push(shop)
  site('sign',i,-dir*4,3,.35)
  if(i===0||i===3){
    for(const [x,z,s] of [[-8,-7,1.2],[8,-8,1],[-10,7,.91],[-3,-15,.85],[10,11,.85],[14,-2,.8]]){
      // Leave the diagonal road from each settlement unobstructed.
      if(road(towns[i].x+x,towns[i].z+z)<3.9)continue
      site('house',i,x,z,3.1*s,{s})
    }
    site(i===3?'mill':'oak',i,dir*3.5,-10,2.1)
    site('house',i,dir*8,-15,3.35,{s:1.15})
  }else{
    site('keep',i,0,-15,5.8)
    for(const x of [-1,1]){
      site('tower',i,11*x,-10,2.6)
      site('tower',i,7*x,-5,2.15)
      site('wall',i,11*x,-6.5,1.65)
      site('flag',i,3.4*x,-2,.25)
    }
  }
  for(const x of [-4.8,4.8])site('lamp',i,x,7,.28)
}
const rng=random(813)
for(let k=0;k<2900;k++){
  const x=rng()*166-83,z=rng()*166-83,zone=region({x,z})
  const size=.68+rng()*.77
  if(road(x,z)<3.9||towns.some(t=>dist(t,{x,z})<15)||rng()>[.98,.36,.41,.26][zone])continue
  if(trees.some(t=>dist(t,{x,z})<2.4))continue
  const tree={x,z,zone,s:size,r:.34*size,variant:zone===2?2:rng()<.55?0:1}
  trees.push(tree)
  blocks.push(tree)
}
const grid=new Map()
for(const b of blocks){
  const k=b.r+1
  for(let x=Math.floor((b.x-k)/4);x<=Math.floor((b.x+k)/4);x++)
    for(let z=Math.floor((b.z-k)/4);z<=Math.floor((b.z+k)/4);z++){
      const key=x+100*z
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push(b)
    }
}
export const near=(x,z)=>grid.get(Math.floor(x/4)+Math.floor(z/4)*100)||[]
export function move(p,dx,dz){
  p.x+=dx;p.z+=dz
  for(const b of near(p.x,p.z)){
    const d=dist(b,p),r=b.r+.42
    if(d<r){
      p.x=b.x+(p.x-b.x)*r/(d||1)
      p.z=b.z+(p.z-b.z)*r/(d||1)
      if(!d)p.x+=r
    }
  }
  p.x=clamp(p.x,-edge,edge);p.z=clamp(p.z,-edge,edge)
}
export function clear(a,b,margin=.22){
  const n=Math.ceil(dist(a,b)*1.65)
  for(let i=1;i<n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
    if(near(x,z).some(o=>Math.hypot(o.x-x,o.z-z)<o.r+margin))return false
  }
  return true
}

