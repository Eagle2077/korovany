import {roles,random} from './lands.js'
import {icon,seal} from './icons.js'
export const el=id=>document.getElementById(id)
export function intro(callback){
  let choice=0
  const rng=random(6601)
  for(let i=0;i<67;i++){
    const spark=document.createElement('i')
    spark.style.cssText='left:'+rng()*98+'%;top:'+(38+rng()*55)+'%;animation-delay:-'+rng()*14+'s;animation-duration:'+(5+rng()*8)+'s;scale:'+(rng()+.28)
    el('dust').append(spark)
  }
  function pick(i,sound=true){
    choice=(i+roles.length)%roles.length
    if(sound)callback('tick')
    Array.from(el('roles').children).forEach((b,j)=>b.setAttribute('aria-pressed',choice===j))
    el('play').setAttribute('aria-label','Начать игру — '+roles[choice].hero)
  }
  roles.forEach(({name,tag,icon},i)=>{
    const button=document.createElement('button')
    button.className='role'
    button.innerHTML=seal(icon)+'<strong>'+name+'</strong><small>'+tag+'</small>'
    button.onclick=()=>pick(i)
    el('roles').append(button)
  })
  pick(0,false)
  el('help').innerHTML=icon('help')+'Управление'
  el('help').onclick=()=>callback('help')
  el('sound').innerHTML=icon('sound')
  el('sound').title='Звук'
  el('sound').onclick=()=>callback('sound')
  el('full').innerHTML=icon('full')
  el('full').title='Во весь экран'
  el('full').onclick=()=>callback('full')
  el('play').onclick=()=>callback('play',choice)
  el('online').onclick=()=>callback('online',choice)
  return code=>{
    if(code==='ArrowRight')pick(choice+1)
    if(code==='ArrowLeft')pick(choice-1)
    if(code==='Enter')callback('play',choice)
  }
}
