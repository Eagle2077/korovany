// Short non-musical effects. The audio context starts on the first gesture.
let ctx,noise
export let muted=false
export function toggle(){muted=!muted;sound('tick')}
export function sound(id){
  if(muted||!window.AudioContext)return
  if(!ctx){
    ctx=new AudioContext()
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  const t=ctx.currentTime
  function voice(f,to,duration,volume,rough=false,delay=0){
    const n=rough?ctx.createBufferSource():ctx.createOscillator()
    const filter=ctx.createBiquadFilter(),v=ctx.createGain(),start=t+delay
    if(rough){n.buffer=noise;filter.type='bandpass';filter.Q.value=1.8}
    else{n.type='sine';filter.frequency.value=5400}
    const hz=rough?filter.frequency:n.frequency
    hz.setValueAtTime(f,start);hz.exponentialRampToValueAtTime(to,start+duration)
    v.gain.setValueAtTime(.0001,start)
    v.gain.exponentialRampToValueAtTime(volume,start+.009)
    v.gain.exponentialRampToValueAtTime(.0001,start+duration)
    n.connect(filter).connect(v).connect(ctx.destination)
    n.start(start);n.stop(start+duration)
  }
  switch(id){
    case 'jump':case 'swing':voice(520,1750,.34,.33,true);break
    case 'bow':voice(460,95,.18,.12);voice(3200,510,.4,.23,true);break
    case 'hit':case 'hurt':voice(179,44,.25,.26);voice(1280,340,.18,.34,true);break
    case 'block':voice(1100,880,.46,.09);voice(3200,3400,.2,.44,true);break
    case 'foot':voice(329,139,.119,.125,true);break
    case 'danger':voice(208,58,.68,.165);break
    case 'coin':case 'win':case 'buy':voice(1340,1260,.42,.049);voice(2230,2140,.28,.023,false,.045);break
    default:voice(610,280,.127,.07);voice(1620,800,.079,.097,true)
  }
}
