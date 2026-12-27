import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='checks/coop-'+new Date().toISOString().replaceAll(/[:.]/g,'-')
mkdirSync(dir,{recursive:true})
console.log(dir)
const url=process.argv[2]||pathToFileURL('index.html').href
const errors=[]
const launch=()=>chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
const browsers=await Promise.all([launch(),launch()])
const pages=await Promise.all(browsers.map(b=>b.newPage({viewport:{width:1280,height:720}})))
const [a,b]=pages
for(const p of pages){
  p.on('pageerror',err=>{errors.push(err.message);console.warn(err.message)})
  p.on('response',r=>{if(!r.ok()&&r.status()>=400)console.warn('HTTP',r.status(),new URL(r.url()).pathname)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
  p.setDefaultTimeout(23000)
}
const snap=(p,name)=>p.screenshot({path:dir+'/'+name+'.jpg',quality:93})
const check=(p,text)=>p.getByText(text,{exact:false}).first().waitFor()
try{
  await a.goto(url)
  await a.evaluate(()=>document.fonts.ready)
  await snap(a,'title')
  await a.locator('.role').nth(3).click()
  await a.click('#online')
  await snap(a,'network')
  await a.getByText('Создать комнату').click()
  await a.waitForSelector('#roomCode')
  const code=await a.textContent('#roomCode')
  console.log('Host ready')
  await b.goto(url+'#'+code)
  assert.equal(await b.inputValue('#code'),code)
  await b.click('#join')
  await check(b,'В отряде 2')
  await check(a,'В отряде 2')
  console.log('Joined via invite')
  await snap(a,'lobby')
  await a.getByText('Начать поход').click()
  await check(a,'Подойдите к повозке')
  await check(b,'Подойдите к повозке')
  await check(b,'Гнум · 164')
  await check(a,'Лесная лучница · 108')
  await snap(a,'host')
  await snap(b,'guest')
  // Both players approach the cart. It stops if every escort falls behind.
  await a.keyboard.down('w')
  await check(a,'Отправиться в путь')
  await a.keyboard.up('w')
  await b.keyboard.down('w')
  await check(b,'Отправиться в путь')
  await b.keyboard.up('w')
  await b.keyboard.press('e')
  await check(a,'Сопровождайте груз')
  await check(b,'Сопровождайте груз')
  console.log('Guest activated caravan')
  await check(a,'Волна 1 из 4')
  await check(b,'Волна 1 из 4')
  await snap(a,'ambush')
  await snap(b,'ambush-guest')
  const hp=p=>p.locator('.cart-hp').innerText()
  console.log('Wave visible. Health',await hp(a),await hp(b))
  await a.waitForFunction(()=>!document.querySelector('.cart-hp')?.innerText.includes('320 / 320'))
  await b.waitForFunction(()=>!document.querySelector('.cart-hp')?.innerText.includes('320 / 320'))
  console.log('Damage on both clients',await hp(a),await hp(b))
  await a.keyboard.press('p')
  await a.getByText('Закрыть комнату').click()
  await check(b,'Нет соединения')
  assert.deepEqual(errors,[])
  console.log('Two-client WebRTC check passed')
}catch(e){
  for(const [i,p] of pages.entries()){
    console.log((await p.locator('body').innerText()).slice(0,380))
    await snap(p,'issue'+i)
  }
  throw e
}finally{
  writeFileSync(dir+'/errors.json',JSON.stringify(errors))
  await Promise.allSettled(pages.map(page=>page.close()))
  await Promise.all(browsers.map(b=>b.close()))
}
