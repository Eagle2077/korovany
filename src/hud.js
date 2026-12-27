import {roles,towns,trees,shops,sites,region,dist,angle,bearing,clamp,clear} from './lands.js'
import {el} from './intro.js'
import {icon} from './icons.js'
import {living,unitName} from './game.js'

const put=(id,text)=>{
  const node=el(id)
  if(node.lastHTML!==text){node.innerHTML=text;node.lastHTML=text}
}
const pct=x=>Math.round(x*100)+'%'
const hpbar=(f,style='')=>'<div class="hpbar '+style+'"><i style="width:'+pct(f)+'"></i></div>'
const arrow=(a,x,y,fill,r)=>{
  a.save();a.translate(x,y);a.rotate(r)
  a.fillStyle=fill;a.strokeStyle='#27231c';a.lineWidth=2
  a.beginPath();a.moveTo(0,-14);a.lineTo(9,10);a.lineTo(0,6);a.lineTo(-9,10);a.closePath();a.fill();a.stroke();a.restore()
}
const dot=(a,x,z,r,c,outline)=>{
  a.fillStyle=c;a.beginPath();a.arc(x,z,r,0,Math.PI*2);a.fill()
  if(outline){a.strokeStyle=outline;a.lineWidth=1.8;a.stroke()}
}
const terrain=document.createElement('canvas')
terrain.width=terrain.height=1024
{
  const a=terrain.getContext('2d')
  a.translate(512,512);a.scale(7,7)
  for(let k=0;k<4;k++){
    a.fillStyle=['#355541','#465b52','#503d42','#716039'][k]
    a.fillRect(towns[k].x<0?-74:0,towns[k].z<0?-74:0,74,74)
  }
  for(const t of trees)dot(a,t.x,t.z,t.s*1.44,'#13272360')
  a.beginPath();a.rect(-40,-40,80,80);a.moveTo(-40,-40);a.lineTo(40,40);a.moveTo(-40,40);a.lineTo(40,-40)
  a.lineCap='round';a.strokeStyle='#e3bb7866';a.lineWidth=3.9;a.stroke()
  a.strokeStyle='#dabb87aa';a.lineWidth=.31;a.stroke()
  for(const t of towns)dot(a,t.x,t.z,8.2,'#dfb67460')
  for(const s of sites)if(s.r>1.2)dot(a,s.x,s.z,s.r,'#252120bb')
  a.strokeStyle='#e7ca8055';a.lineWidth=.22;a.setLineDash([2,2])
  a.beginPath();a.moveTo(0,-73);a.lineTo(0,73);a.moveTo(-73,0);a.lineTo(73,0);a.stroke()
}
export function drawMap(game,large=false){
  const {p,s}=game,c=el(large?'map':'mini'),a=c.getContext('2d')
  const w=c.width,k=large?w/146:w/55,dx=w/2-(large?0:p.x*k),dz=w/2-(large?0:p.z*k)
  a.fillStyle='#15201f';a.fillRect(0,0,w,w)
  a.drawImage(terrain,dx-512*k/7,dz-512*k/7,1024*k/7,1024*k/7)
  const X=t=>dx+t.x*k,Z=t=>dz+t.z*k
  for(const u of game.units)if(living(u)){
    dot(a,X(u),Z(u),large?5.6:7,u.side===p.side?'#7beea7':u.side===3?'#ffb86c':'#ff6355','#332521')
  }
  a.textAlign='center'
  if(large){
    a.font='bold 30px PT';a.fillStyle='#fff0ca';a.shadowBlur=7;a.shadowColor='black'
    for(const t of towns)a.fillText(t.name,X(t),Z(t)+(t.z<0?-91:94))
    a.shadowBlur=0
  }
  for(const sh of shops){
    a.fillStyle='#ffe6a1';a.fillRect(X(sh)-6,Z(sh)-6,12,12)
    a.strokeStyle='#462e14';a.strokeRect(X(sh)-6,Z(sh)-6,12,12)
  }
  const cart=s.cart
  for(const friend of game.friends||[])dot(a,X(friend),Z(friend),large?10:9,living(friend)?'#7eedff':'#ddd','#25282f')
  if(!cart.looted)dot(a,X(cart),Z(cart),10,'#f9b354','#34281f')
  const dest=game.goal().point
  const x=X(dest),z=Z(dest)
  if(!large&&dist(dest,p)>24){
    const b=bearing(p,dest)
    dot(a,w/2+Math.sin(b)*151,w/2-Math.cos(b)*151,10,'#ffdb73','#382817')
  }else{
    a.save();a.translate(x,z);a.rotate(Math.PI/4)
    a.strokeStyle='#ffea8c';a.lineWidth=4;a.strokeRect(-12,-12,24,24);a.restore()
  }
  arrow(a,X(p),Z(p),'#ffffff',p.aim)
  if(!large){
    a.font='bold 27px PT';a.fillStyle='#ffe5ac';a.shadowBlur=6;a.shadowColor='black';a.fillText('С',w*.5,31);a.shadowBlur=0
  }
}
function compass(p,to){
  const c=el('compass'),a=c.getContext('2d')
  a.clearRect(0,0,920,150)
  const g=a.createLinearGradient(0,0,920,0)
  g.addColorStop(0,'#fff2b500');g.addColorStop(.5,'#ffe5ac');g.addColorStop(1,'#fff1be00')
  a.strokeStyle=g;a.lineWidth=2;a.beginPath();a.moveTo(0,60);a.lineTo(920,60);a.stroke()
  a.fillStyle='#fff6d4';a.textAlign='center';a.font='bold 31px PT'
  a.shadowColor='black';a.shadowBlur=8
  for(let i=0;i<32;i++){
    const x=460+angle(i*Math.PI/16-p.aim)*316
    if(x<35||x>885)continue
    if(i%4===0)a.fillText(['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][i/4],x,42)
    else a.fillRect(x,42,2,9)
  }
  const a1=angle(bearing(p,to)-p.aim),x=460+clamp(a1*316,-420,420)
  a.save();a.translate(x,60);a.rotate(Math.PI/4)
  a.fillStyle='#ffdb7c';a.fillRect(-10,-10,20,20);a.restore()
  a.fillStyle='#ffe7a6';a.font='bold 29px PT';a.fillText((a1< -1.33?'‹ ':'')+Math.ceil(dist(to,p))+' м'+(a1>1.33?' ›':''),x,112)
}
let last=-1,regionTime=0,drawn=-1
export function resetHud(){last=-1;drawn=-1;el('toast').innerText=''}
export function drawHud(game,view){
  const {p,s}=game
  const goal=game.goal(),zone=region(p)
  const hero=p.hero??s.side
  if(last!==zone){
    el('region').textContent=towns[zone].name;last=zone;regionTime=s.time+3.15
  }
  el('region').style.opacity=regionTime>s.time?1:0
  el('blind').style.display=p.injury[1]===1?'block':'none'
  el('hud').classList.toggle('inspect',view.front)
  el('hurt').style.opacity=clamp(p.hit*3+(p.bleed?.28+.12*Math.sin(s.time*5):0),0,1)
  if(Math.abs(drawn-s.time)>.064){drawMap(game);drawn=s.time}
  compass(p,goal.point)
  put('quest','<strong>'+icon(goal.icon)+goal.name+'</strong><div>'+goal.desc+'</div>'+
      (s.side===0&&!s.stage?'<small>Победите охрану и нажмите E у повозки</small>':'')+
      (game.team?'<div class="cart-hp">Повозка · '+Math.ceil(s.cart.hp)+' / '+s.cart.max+hpbar(s.cart.hp/s.cart.max)+'</div>'+
       game.friends.map(f=>'<div class="friend">'+(living(f)?'◆ ':'✚ ')+roles[f.hero].hero+' · '+(living(f)?Math.ceil(f.hp)+' / '+f.max:'нужна помощь')+'</div>').join(''):''))
  put('stats','<div class="statline"><strong>'+roles[hero].hero+'</strong><span>'+Math.ceil(p.hp)+' / '+p.max+'</span></div>'+
    hpbar(p.hp/p.max)+hpbar(p.stam*.01,'st')+
    '<div class="statsrow">'+icon('coin')+p.gold+'　 '+icon('cross')+p.bandages+' <kbd>H</kbd>　 '+
    icon(p.bow?'bow':hero===2?'axe':p.gnum?'hammer':'sword')+(p.bow?'Лук':hero===0?'Клинок':roles[hero].weapon)+(hero===0?' <kbd>F</kbd>':'')+'</div>')
  put('keys','<span><kbd>ЛКМ</kbd> Атака</span><span><kbd>ПКМ</kbd> Блок</span>'+(s.side===2?'<span><kbd>Q</kbd> Отряд</span>':'')+'<span><kbd>Esc</kbd> Меню</span>')
  const state=p.injury.map((v,i)=>v===1?['Ослабленная рука','Потеря глаза',p.chair?'Коляска':'Без ноги'][i]:'').filter(Boolean)
  if(p.bleed)state.unshift('Кровотечение!  H — перевязать')
  put('state',state.join('<br>'))
  const act=game.interactable()
  put('prompt',act?'<kbd>E</kbd>　'+act.text:'')
  const labels=[],occupied=[]
  function label(at,h,html,cls=''){
    const pos=view.project(at,h)
    if(pos&&pos[1]>innerHeight*.125&&pos[1]<innerHeight*.91){
      const height=clamp(innerHeight*.05,35,55)
      while(occupied.some(([x,y])=>Math.abs(x-pos[0])<height*2.65&&Math.abs(y-pos[1])<height-.1))pos[1]-=height
      if(pos[1]<innerHeight*.14)return
      occupied.push(pos)
      labels.push('<span class="'+cls+'" style="left:'+Math.round(pos[0])+'px;top:'+Math.round(pos[1])+'px">'+html+'</span>')
    }
  }
  for(const f of game.friends||[])if(dist(f,p)<30){
    label(f,living(f)?2.9:1.15,(living(f)?'◆ ':'✚ ')+roles[f.hero].hero+hpbar(f.hp/f.max),'friendly')
  }
  for(const u of game.units){
    if(!living(u)||dist(u,p)>18)continue
    const ally=u.side===p.side
    const marked=goal.point===u
    if(ally&&!marked&&u.hp===u.max)continue
    if(!clear(u,p,0))continue
    label(u,u.gnum?2.32:2.9,(marked?'◆　':'')+(marked||dist(u,p)<11?unitName(u):'')+hpbar(u.hp/u.max),ally?'friendly':'enemy')
  }
  if(!game.team)for(const sh of shops)if(dist(sh,p)<17)label(sh,3.58,'◆ Торговец')
  if(!s.cart.looted&&dist(p,s.cart)<31)label(s.cart,3.46,'◆ Корован','goal')
  put('labels',labels.join(''))
}
