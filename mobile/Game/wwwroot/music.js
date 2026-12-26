export const rate=24000
export const beatSize=alert=>Math.round(rate*60/(alert?162:136))
// C minor, with a cheeky major sixth. Pairs of short steps, then a double take.
// Each row holds four beats, two swung eighths per beat. Negative notes bend down.
const sneak=[
  [72,75,0,79,78,79,0,0], [0,0,-63,0,0,67,69,71],
  [72,0,0,75,77,78,79,0], [-81,0,0,0,0,0,67,71],
  [72,75,0,79,84,0,83,82], [81,0,0,77,0,-65,0,0],
  [74,77,0,80,79,0,74,71], [72,0,0,0,-60,0,0,71]
]
const retorts=[
  [0,67,0,-63,0,0,70,71], [81,79,-75,0,0,0,0,71],
  [0,0,69,72,0,0,-65,0], [72,0,0,-67,60,0,0,0]
]
const detour=[
  [0,79,82,0,84,82,79,0], [-75,0,0,0,67,70,0,72],
  [77,0,81,0,84,83,84,0], [-86,0,0,0,0,81,80,79],
  [0,75,79,0,82,0,79,75], [74,0,77,80,0,-68,0,0],
  [79,0,0,74,77,0,71,0], [72,0,0,0,0,67,70,71]
]
const bass=[[48,43],[48,43],[41,48],[41,48],[48,43],[41,48],[43,50],[48,43]]
const bridge=[[39,46],[39,46],[41,48],[41,48],[39,46],[38,45],[43,50],[48,43]]

export function renderBeat(out,index,alert=false){
  const bar=Math.floor(index/4), b=index%4, i=bar%8, pass=Math.floor(bar/8)
  const contrast=pass%4===2
  const phrase=contrast?detour[i]:i%2 && (pass+i)%3===0?retorts[(i-1)/2]:sneak[i]
  const [root,fifth]=(contrast?bridge:bass)[i]
  const swing=alert ? .52 : .58
  // Taper every voice within the beat, including the quick pickup before a jump.
  function note(at,key,voice,level,duration){
    const start=Math.round(at*out.length)
    const n=Math.min(out.length-start,Math.round(duration*rate))
    const step=2*Math.PI*440*2**((Math.abs(key)-69)/12)/rate
    const sin=Math.sin
    for(let j=0;j<n;j++){
      const t=j/rate, x=j*step, u=j/n
      const env=Math.min(1,t/(voice===2 ? .014 : .002))*(1-u)
      let sample
      if(voice===0)sample=(sin(x)+.66*sin(2*x)+.34*sin(3*x)+.2*sin(4*x))*(1-u)
      if(voice===1)sample=(sin(x)+.55*sin(4.03*x)*Math.exp(-32*t)+.24*sin(2*x))*(1-u)
      if(voice===2){
        const y=x*(1+.1*(1-u)**4-.11*u*u)
        sample=sin(y)+.44*sin(3*y)+.23*sin(5*y)
      }
      out[start+j]+=level*env*sample
    }
  }
  // Leave a whole beat of silence after the high squeak, unless in pursuit.
  if(!alert&&((i===3&&b===2)||(i===7&&b===1)))return
  if(b%2===0)note(0,b?fifth:root,0,.195,.29)
  else if(alert||i===6)note(0,b===1?root+3:fifth+1,0,.15,.22)
  else if(i%2===0)note(swing,root+12,0,.09,.12)

  for(let k=0;k<2;k++){
    const key=phrase[2*b+k]
    if(key<0)note(k*swing,key,2,.195,.30)
    if(key>0){
      const grace=!k&&(key>=81||i===6)&&b!==0
      if(grace)note(0,key-1,1,.12,.055)
      note(grace ? .13 : k*swing,key,1,k ? .205 : .235,.21)
    }
  }
  if(alert)note(.79,(b%2?fifth:root)+12,1,.12,.077)
  // Rim ticks and brushes mark the offbeat.
  if(b%2||alert){
    let seed=index+13
    for(let j=0;j<1500;j++){
      seed=seed*16807%2147483647
      out[j]+=(seed/2147483647-.5)*.083*Math.min(1,j/36)*(1-j/1500)**2
    }
    if(b===1)note(0,86,1,.058,.055)
  }
}

// Keep one beat ahead so a pursuit can change the tempo mid-phrase.
export function score(audio,isAlert){
  let next=audio.currentTime+.02, index=0
  function queue(){
    const alert=isAlert()
    const buffer=audio.createBuffer(1,beatSize(alert),rate)
    renderBeat(buffer.getChannelData(0),index++,alert)
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.connect(audio.destination)
    source.onended=queue
    next=Math.max(next,audio.currentTime)
    source.start(next)
    next+=buffer.duration
  }
  queue()
  queue()
}
