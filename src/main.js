import {intro,el} from './intro.js'
import {Game,living,commands} from './game.js'
import {View} from './view.js'
import {roles,towns,dist,angle,clamp} from './lands.js'
import {icon} from './icons.js'
import {drawHud,drawMap,resetHud} from './hud.js'
import {muted,toggle,sound} from './sound.js'
import {Room,validCode} from './network.js'
import {Convoy} from './coop.js'

const storage='korovany.save.1'
const world=el('world'),panel=el('panel')
let view,game,page='intro',keys={},held=false,block=false,drag=false,pre=0,step=0,toastEnd=0
let stored=null
let room=null,onlineHero=0
let invite=location.hash.slice(1).toUpperCase()
if(!validCode(invite))invite=''
try{
  const save=JSON.parse(localStorage.getItem(storage))
  if(save?.p?.hp>0&&save.units?.length&&roles[save.side])stored=save
}catch{}
const pick=intro((action,role)=>{
  sound('tick')
  if(action==='play')start(role)
  if(action==='online')network(role)
  if(action==='sound')mute()
  if(action==='help')help()
  if(action==='full'){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>{})
  }
})
function mute(){
  toggle();el('sound').innerHTML=icon(muted?'mute':'sound')
  el('sound').title=muted?'Включить звук':'Выключить звук'
}
function title(){
  leaveRoom()
  release()
  page='intro';game=null
  el('intro').hidden=false;el('hud').hidden=true;el('veil').hidden=true
  el('resume').innerHTML=stored?'<button>Продолжить · '+roles[stored.side].hero+'</button>':''
  el('resume').onclick=()=>load()
}
function release(){
  keys={};held=block=drag=false
  if(document.pointerLockElement)document.exitPointerLock()
}
function capture(){
  if(document.pointerLockElement||page!=='play')return
  try{world.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function notify(text,event){
  sound(event)
  if(!text)return
  if(event==='win'){victory();return}
  if(event==='coin'&&toastEnd>game.s.time)return
  el('toast').textContent=text;el('toast').style.opacity=1
  toastEnd=game.s.time+(event==='coin'?1.3:3)
}
function start(side,save=null){
  if(!view){
    try{view=new View(world)}catch(e){
      console.error(e)
      modal('error','Не удалось запустить 3D')
      note('Нужен WebGL 2. Проверьте аппаратное ускорение в Chrome или Edge.')
      return
    }
  }
  view.reset();game=new Game(side,notify,save)
  step=toastEnd=0;resetHud()
  el('intro').hidden=true;el('hud').hidden=false
  play()
}
function play(){
  el('veil').hidden=true
  if(!game)return title()
  page='play';pre=performance.now()
  if(!room||document.hasFocus())capture()
}
function save(){
  if(room||!game||!living(game.p))return false
  try{
    const data=game.save()
    localStorage.setItem(storage,data)
    stored=JSON.parse(data)
    notify('Игра сохранена','buy');return true
  }catch{notify('Браузер запретил сохранение','danger');return false}
}
function load(){
  if(room)return
  if(stored)start(stored.side,structuredClone(stored))
  else if(game)notify('Сохранений пока нет','info')
}
function modal(name,heading,exit=play){
  page=name;release()
  el('veil').hidden=false
  panel.innerHTML='<h2>'+heading+'</h2>'
  if(exit){
    const b=document.createElement('button')
    b.setAttribute('aria-label','Закрыть');b.className='close';b.innerHTML=icon('close')
    b.onclick=exit;panel.append(b)
  }
  panel.scrollTop=0
}
function note(t){panel.insertAdjacentHTML('beforeend','<p>'+t+'</p>')}
function option(label,fn,end='',off=false){
  const b=document.createElement('button')
  b.className='action';b.disabled=!!off
  b.innerHTML='<span>'+label+'</span><span class="price">'+end+'</span>'
  b.onclick=()=>{sound('tick');fn(b)}
  panel.append(b)
}
function help(){
  modal('help','Управление',game?pause:title)
  const rows=[
    ['Движение и бег','W A S D · Shift'],['Обзор','Мышь или стрелки'],['Прыжок','Пробел'],
    ['Посмотреть на героя · масштаб','V · Колесо'],
    ['Атака · блок','ЛКМ · ПКМ'],['Взаимодействие','E'],['Перевязать рану','H'],
    ['Лук или клинок эльфа','F'],['Приказ войскам владыки','Q'],
    ['Карта и переходы','M'],['Сохранить · загрузить','F5 · F9'],['Пауза','Esc или P']
  ]
  for(const [a,b] of rows)panel.insertAdjacentHTML('beforeend','<div class="line"><span>'+a+'</span><span>'+b+'</span></div>')
  note('Наведите героя на врага и удерживайте атаку. Блок защищает спереди. Для обзора без захвата мыши зажмите среднюю кнопку.')
  option('Назад',game?pause:title)
}
function pause(){
  if(room&&game){
    modal('teamMenu','Меню отряда')
    note('Бой продолжается. Ведущему нужно держать вкладку игры открытой.')
    option('Вернуться к отряду',play,'Esc')
    option(muted?'Включить звук':'Выключить звук',()=>{mute();pause()},icon(muted?'mute':'sound'))
    option(room.host?'Закрыть комнату':'Покинуть отряд',title)
    return
  }
  if(!game||!living(game.p))return
  modal('pause','Пауза')
  option('Продолжить',play,'Esc')
  option('Сохранить игру',b=>{b.innerText=save()?'Игра сохранена':'Запись недоступна'},'F5')
  if(stored)option('Загрузить · '+roles[stored.side].hero,load,'F9')
  option('Карта земель',map,'M')
  option('Управление',help,icon('help'))
  option(muted?'Включить звук':'Выключить звук',()=>{mute();pause()},icon(muted?'mute':'sound'))
  option('К выбору стороны',title)
  note('Побеждено врагов — '+game.s.kill+' · Ограблено корованов — '+game.s.robbed)
}
function map(){
  modal('map','Четыре земли')
  panel.insertAdjacentHTML('beforeend','<canvas id="map" width="840" height="840"></canvas>')
  drawMap(game,true)
  if(room){
    note('Голубой — союзник · Золотой — корован · Красный — враг')
    note('В сетевой игре время не останавливается.')
    return
  }
  note('◇ Цель　 ■ Торговец　 <span style="color:#ffb45e">● Корован</span>　 <span style="color:#ff7664">● Враг</span>')
  const unsafe=game.p.bleed||game.p.hit||game.units.some(u=>u.side!==game.p.side&&living(u)&&dist(game.p,u)<9)
  if(unsafe)note('В бою и при кровотечении переходы недоступны.')
  else for(const i of new Set([game.p.side,3])){
    const t=towns[i]
    option('Перейти · '+t.name,()=>{
      Object.assign(game.p,{x:t.x,z:t.z+7,y:0,dy:0,aim:0,yaw:0})
      play()
    },icon('next'),dist(t,game.p)<12)
  }
}
function shop(){
  modal('trade','Лавка лекаря')
  note('Золото — '+game.p.gold+'　 Бинты — '+game.p.bandages)
  game.goods().forEach(([name,desc,price,,disabled],i)=>{
    option(name+'<small>'+desc+'</small>',()=>{game.buy(i);shop()},price+' '+icon('coin',19),disabled||price>game.p.gold)
  })
  option('Вернуться',play,'E')
}
function orders(){
  if(game.p.side!==2)return
  modal('orders','Приказ войскам')
  const n=game.units.filter(u=>u.side===2&&u.rank==='soldier'&&living(u)).length
  note('В строю — '+n)
  commands.forEach((text,i)=>option(text,()=>order(i),'<kbd>'+(i+1)+'</kbd>',!n))
  if(n<4)option('Нанять воина',()=>{
    game.p.gold-=20
    game.spawn(2,'soldier',{x:game.p.x+1,z:game.p.z})
    orders()
  },'20 '+icon('coin'),game.p.gold<20)
}
function order(i){game.command(i);play()}
function died(){
  modal('dead','Вы погибли',null)
  note(game.p.bleed?'Рану нужно было перевязать клавишей H.':'Удерживайте правую кнопку мыши для блока.')
  if(stored)option('Загрузить сохранение',load)
  option('Попробовать ещё раз',()=>start(game.p.side))
  option('К выбору стороны',title)
}
function victory(){
  modal('win',['Лес отстояли','Слава империи','Дворец пал','Гнум доставил груз'][game.p.side])
  note('Цель выполнена. Вы получили 100 золотых.')
  note('Побеждено врагов — '+game.s.kill+' · Отбито набегов — '+game.s.defended)
  option('Продолжить в свободном мире',play)
  option('Сохранить и выйти',()=>{if(save())title()})
}
function leaveRoom(){
  room?.close()
  room=null
  el('hud').classList.remove('team')
}
function network(hero){
  onlineHero=hero
  modal('network','Сетевая игра',title)
  note('Охрана корована · 2–4 игрока')
  note('Отбейте четыре засады и доведите повозку до леса. Поднимайте союзников клавишей E.')
  panel.insertAdjacentHTML('beforeend','<div id="choices"></div>')
  roles.forEach((r,i)=>{
    const b=document.createElement('button')
    b.innerHTML=icon(r.icon)+'<span>'+r.hero+'</span>'
    b.setAttribute('aria-pressed',i===hero)
    b.onclick=()=>{onlineHero=i;for(const other of el('choices').children)other.setAttribute('aria-pressed',b===other)}
    el('choices').append(b)
  })
  const create=()=>option('Создать комнату',()=>connectRoom(''),icon('next'))
  if(!invite)create()
  panel.insertAdjacentHTML('beforeend','<div class="join"><input id="code" placeholder="Код комнаты" aria-label="Код комнаты" autocomplete="off" maxlength="9" spellcheck="false"><button id="join">Войти</button></div><div id="hint" role="status"></div>')
  el('code').value=invite
  el('join').onclick=()=>{
    const code=el('code').value.trim().toUpperCase().replace('-','')
    if(!validCode(code)){el('hint').textContent='Нужно 8 знаков из приглашения.';return}
    connectRoom(code)
  }
  if(invite)create()
  note('Игра по сети использует PeerJS и WebRTC. Делитесь приглашением только с друзьями.')
}
function connectRoom(code){
  modal('connecting','Собираем отряд',title)
  note(code?'Подключаемся к ведущему…':'Создаём комнату…')
  try{room=new Room(onlineHero,code,roomEvent)}
  catch{roomEvent('error','Для сетевой игры нужен браузер с WebRTC.')}
}
function roomEvent(type,value){
  if(type==='error'){
    title()
    modal('offline','Нет соединения',title)
    note(value)
    option('Попробовать снова',()=>network(onlineHero))
    return
  }
  if(!room)return
  if(type==='lobby'){
    game=null
    el('intro').hidden=false;el('hud').hidden=true
    modal('lobby','Отряд корована',title)
    note('Код комнаты')
    panel.insertAdjacentHTML('beforeend','<div id="roomCode">'+room.code+'</div>')
    option(location.protocol==='file:'?'Скопировать код':'Скопировать приглашение',async b=>{
      const url=location.href.split('#')[0]+'#'+room.code
      try{
        await navigator.clipboard.writeText(location.protocol==='file:'?room.code:url)
        b.textContent='Скопировано'
      }catch{b.textContent='Код для друзей — '+room.code}
    },icon('next'))
    note('В отряде '+room.roster.length+' / 4')
    for(const {id,hero} of room.roster){
      panel.insertAdjacentHTML('beforeend','<div class="line"><span>'+roles[hero].hero+(id===room.id?' · вы':'')+'</span><span>'+(id===0?'Ведущий':'Игрок '+(id+1))+'</span></div>')
    }
    if(room.host)option('Начать поход',()=>room.start(),icon('next'),room.roster.length<2)
    note(room.host?'Отправьте друзьям ссылку или код комнаты.':'Ждём, когда ведущий начнёт поход.')
  }
  if(type==='start'){
    start(3)
    if(!game){leaveRoom();return}
    game=new Convoy(room.roster,room.id,notify)
    el('hud').classList.add('team')
  }
  if(type==='action'&&game?.team)game.action(value.id,value.key)
  if(type==='world'&&game?.team)game.receive(value)
  if(type==='drop'&&game?.team){
    game.s.players=game.players.filter(u=>u.id!==value)
    notify('Игрок '+(value+1)+' покинул отряд','info')
  }
}
function endTrip(){
  view.render(game,0)
  modal('tripEnd',game.s.stage===3?'Груз доставлен':'Поход окончен',title)
  note('Волн началось — '+game.s.raids+' · Побеждено врагов — '+game.s.kill)
  if(room.host)option('Собрать отряд снова',()=>{room.started=false;room.lobby()})
  else note('Ведущий может вернуть отряд в комнату.')
  option('К выбору стороны',title)
}
function close(){if(page!=='dead')panel.querySelector('.close')?.click()}
addEventListener('keydown',e=>{
  const k=e.code
  if(page==='network'&&e.target===el('code')&&k!=='Escape'){
    if(k==='Enter')el('join').click()
    return
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(k==='F5'||k==='F9'||k==='Space'||k==='Tab'&&page==='play')e.preventDefault()
  if(e.repeat)return
  if(page==='intro'){
    if(e.key==='Enter'&&document.activeElement?.tagName==='BUTTON')return
    pick(k);return
  }
  if(k==='Escape'||k==='KeyP'){
    if(page==='play')pause();else close()
    return
  }
  if(k==='F9'&&game){load();return}
  if(k==='F5'&&game){save();return}
  if(page==='orders'&&/^Digit[123]$/.test(k)){order(+k[5]-1);return}
  if(page==='map'&&k==='KeyM'||page==='orders'&&k==='KeyQ'||page==='trade'&&k==='KeyE')return play()
  if(page!=='play')return
  keys[k]=true
  if(room){
    if(k==='KeyV')view.front=!view.front
    if(k==='KeyM')map()
    if(['KeyE','KeyH','KeyF','Space'].includes(k))room.action(k)
    if(k==='KeyJ')room.action('attack')
    return
  }
  if(k==='KeyM')map()
  if(k==='KeyV')view.front=!view.front
  if(k==='KeyH')game.heal()
  if(k==='KeyE'&&game.interact()==='trade')shop()
  if(k==='KeyF'&&game.p.side===0&&!game.p.swing)game.p.bow=!game.p.bow
  if(k==='KeyQ')orders()
  if(k==='KeyJ')game.attack()
})
// Space is consumed on the next simulation step, even for a short tap.
addEventListener('keyup',e=>{if(e.code!=='Space')keys[e.code]=false})
addEventListener('blur',()=>{if(page==='play')pause()})
addEventListener('resize',()=>view?.resize())
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&page==='play')pause()
  if(document.pointerLockElement&&page!=='play')document.exitPointerLock()
})
world.oncontextmenu=e=>e.preventDefault()
world.onwheel=e=>{
  if(page==='play')view.distance=clamp(view.distance+e.deltaY*.005,2.25,9.5)
}
world.onmousedown=e=>{
  if(page!=='play')return
  if(e.button===1){drag=true;e.preventDefault();return}
  capture()
  if(e.button===0){held=true;if(room)room.action('attack');else game.attack()}
  if(e.button===2)block=true
}
addEventListener('mouseup',e=>{
  if(e.button===0)held=false
  if(e.button===1)drag=false
  if(e.button===2)block=false
})
addEventListener('mousemove',e=>{
  if(page!=='play'||(!document.pointerLockElement&&!drag))return
  game.p.aim=angle(game.p.aim+e.movementX*.0032)
  view.pitch=clamp(view.pitch+e.movementY*.0025,-.21,1.01)
})
function frame(now){
  requestAnimationFrame(frame)
  if(page!=='play'&&!(room&&game?.team&&['teamMenu','map'].includes(page)))return
  const dt=clamp((now-pre)*.001,0,.125)
  pre=now
  const axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
  game.p.aim=angle(game.p.aim+axis('ArrowRight','ArrowLeft')*dt*2.42)
  view.pitch=clamp(view.pitch+axis('ArrowDown','ArrowUp')*dt*1.5,-.21,1.01)
  let rest=dt
  if(room&&game?.team){
    const aim=game.p.aim
    room.input(now,{aim,forward:axis('KeyW','KeyS'),right:axis('KeyD','KeyA'),
      sprint:!!(keys.ShiftLeft||keys.ShiftRight),attack:!!(held||keys.KeyJ),block:!!(block||keys.KeyK)})
    if(room.host){
      while(rest>0&&!game.ended){
        const delta=Math.min(1/60,rest)
        game.tick(delta,room.inputs)
        rest-=delta
      }
      room.sync(now,game)
    }
    if(game.ended){endTrip();return}
    if(page==='map')drawMap(game,true)
    rest=0
  }
  while(rest>0&&page==='play'){
    const delta=Math.min(1/60,rest)
    game.tick(delta,{forward:axis('KeyW','KeyS'),right:axis('KeyD','KeyA'),
      sprint:keys.ShiftLeft||keys.ShiftRight,attack:held||keys.KeyJ,block:block||keys.KeyK,jump:keys.Space})
    keys.Space=false
    rest-=delta
  }
  if(game.s.time>toastEnd)el('toast').style.opacity=0
  if(game.p.walk>step&&!game.p.y){sound('foot');step=game.p.walk+Math.PI}
  if(!living(game.p))died()
  view.render(game,dt)
  drawHud(game,view)
}
title()
if(invite)network(0)
requestAnimationFrame(frame)
