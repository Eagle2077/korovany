import {build} from 'esbuild'
import {readFileSync, writeFileSync} from 'node:fs'
const read = path => readFileSync(path, 'utf8')
const data = path => readFileSync(path).toString('base64')
const js = await build({entryPoints:['src/main.js'], write:false, bundle:true, minify:true, target:'es2020', legalComments:'inline'})
const fonts = [['cormorant-garamond','Cormorant',700],['pt-sans','PT',400],['pt-sans','PT',700]].map(([name,family,w]) =>
  ['cyrillic','latin'].map(lang => {
    const path = 'node_modules/@fontsource/'+name+'/files/'+name+'-'+lang+'-'+w+'-normal.woff2'
    return '@font-face{font-family:'+family+';font-weight:'+w+';src:url(data:font/woff2;base64,'+data(path)+') format("woff2");unicode-range:'+(lang==='latin'?'U+0-3FF,U+2000-20FF':'U+400-52F')+'}'
  }).join('')).join('')
const licenses=['three','@fontsource/cormorant-garamond','@fontsource/pt-sans','peerjs','peerjs-js-binarypack','sdp','eventemitter3','@msgpack/msgpack','webrtc-adapter'].map(name=>read('node_modules/'+name+'/LICENSE'+(name==='webrtc-adapter'?'.md':''))).join('\n')
const html = read('src/page.html')
  .replace('gnum.png','data:image/png;base64,'+data('assets/gnum.png'))
  .replace('/*styles*/',()=>fonts+read('src/style.css').replace('heroes.png','data:image/png;base64,'+data('assets/heroes.png')))
  .replace('/*bundle*/',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('<!--licenses-->',()=>'<!--\n'+licenses+'\n-->')
writeFileSync('index.html', html)
console.log('index.html',Buffer.byteLength(html),'bytes')

