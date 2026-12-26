const rate=24000, beat=60/108
// Eight bars in F, then a contrasting middle eight on the third pass.
const walk=[[41,48],[50,45],[43,50],[48,43],[45,52],[50,45],[43,48],[41,48]]
const bridge=[[46,53],[46,53],[45,52],[50,45],[43,50],[48,43],[45,50],[43,48]]
// Swung eighth-note slots. Gaps leave room for the player's actions.
const tune=[
  [69,0,72,74,0,0,72,0], [0,0,0,69,65,0,0,0],
  [67,0,70,72,0,0,69,0], [0,0,67,0,64,0,0,65],
  [69,0,72,74,0,0,76,0], [0,77,76,0,74,0,69,0],
  [70,0,69,67,0,0,64,0], [65,0,0,0,0,0,60,64]
]
const answers=[
  [0,0,0,72,69,0,65,0], [0,64,67,0,70,0,69,0],
  [74,0,0,72,69,0,65,0], [65,0,69,0,0,0,0,0]
]
const middle=[
  [74,0,0,72,70,0,0,0], [0,65,70,0,74,0,77,0],
  [76,0,0,72,69,0,0,0], [0,69,72,0,74,0,0,0],
  [70,0,0,69,67,0,0,0], [0,64,67,0,72,0,0,0],
  [69,0,72,0,74,0,0,0], [70,0,67,0,64,0,0,0]
]

// Add short, tapered notes to one mono bar. Bass harmonics carry on small speakers.
export function renderBar(out,bar,alert=false){
  const i=bar%8, pass=Math.floor(bar/8), contrast=pass%4===2
  function note(slot,key,voice,level){
    const start=Math.round(rate*beat*(Math.floor(slot/2)+.6*(slot%2)))
    const length=Math.min(out.length-start,Math.round(rate*[.41,.36,.34][voice]))
    const step=2*Math.PI*440*2**((key-69)/12)/rate
    const sin=Math.sin
    for(let j=0;j<length;j++){
      const t=j/rate, x=j*step, u=j/length
      const env=Math.min(1,t/(voice===2 ? .025 : .003))*(1-u)**(voice===2 ? 1.15 : 2)
      let sample
      if(voice===0)sample=sin(x)+.62*sin(2*x)+.34*sin(3*x)+.22*sin(4*x)*(1-u)
      if(voice===1)sample=sin(x)+.52*sin(4.02*x)*Math.exp(-30*t)+.16*sin(2*x)
      if(voice===2)sample=sin(x+.12*sin(32*t))+.38*sin(3*x)+.14*sin(5*x)
      out[start+j]+=level*env*sample
    }
  }
  const [root,fifth]=(contrast?bridge:walk)[i]
  note(0,root,0,.19)
  note(4,fifth,0,.15)
  if(alert||i===3||i===6)note(7,fifth+1,0,.085)
  const reply=i%2===1
  const phrase=contrast?middle[i]:reply&&(pass+i)%3===0?answers[(i-1)/2]:tune[i]
  const reed=reply!==contrast
  phrase.forEach((key,slot)=>{
    if(key)note(slot,key,reed?2:1,(reed ? .19 : .24)*(slot%2 ? .77 : 1))
  })
  // Soft brush on the backbeat, with space at the end of each phrase.
  for(const pulse of (i===7?[1]:[1,3])){
    const offset=Math.round(rate*beat*pulse)
    let seed=bar+13
    for(let j=0;j<2400;j++){
      seed=(seed*16807)%2147483647
      out[offset+j]+=.042*(seed/2147483647-.5)*(1-j/2400)**2
    }
  }
}

// Queue two bars on the audio clock so animation timing cannot shift the beat.
export function score(audio,isAlert){
  let next=audio.currentTime+.02, bar=0
  function queue(){
    const buffer=audio.createBuffer(1,Math.round(rate*beat*4),rate)
    renderBar(buffer.getChannelData(0),bar++,isAlert())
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
