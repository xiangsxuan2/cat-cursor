export const rate=24000
// Values are integer BPM or percentages. Both the live player and offline demo use this map.
export const controls={
  volume:['音乐音量',0,100,80], tempo:['潜行 BPM',96,136,116],
  boost:['追逐加速',0,32,28], swing:['摇摆位置',50,66,59],
  lead:['主旋律',0,100,86], reed:['簧管音色',0,100,64],
  keys:['琴键',0,100,70], bass:['拨弦低音',0,100,90],
  drums:['鼓点',0,100,68], echo:['空间回声',0,100,42]
}
export function settings(input){
  return Object.fromEntries(Object.entries(controls).map(([key,[,min,max,value]])=>{
    const v=input?.[key]
    return [key,Number.isInteger(v)?Math.min(max,Math.max(min,v)):value]
  }))
}
const defaults=settings()
export const beatSize=(alert,m=defaults)=>Math.round(rate*60/(m.tempo+(alert?m.boost:0)))
// Bass and four close upper voices. Keep common tones across the changes.
const changes=[
  [42,57,61,64,68], [38,57,61,64,66], [35,57,61,62,66], [37,56,59,62,65],
  [42,57,61,64,68], [40,56,59,62,66], [38,54,57,61,64], [37,53,59,62,68]
]
const bridge=[
  [33,56,59,61,64], [44,56,59,62,66], [43,55,59,62,66], [42,57,61,64,68],
  [35,57,61,62,66], [40,56,59,62,66], [33,56,59,61,64], [37,56,59,62,65]
]
// Swung eighths. Leave the downbeat to the bass and let the melody sneak in late.
const hook=[
  [0,73,0,76,0,75,73,0], [69,0,0,0,0,68,69,0],
  [69,0,0,66,0,0,73,0], [0,71,0,68,0,0,65,0],
  [0,73,0,76,0,78,80,0], [0,0,0,78,76,0,71,0],
  [0,69,0,73,0,68,66,0], [0,0,65,0,0,0,0,0]
]
const reply=[
  [0,0,71,0,73,0,0,69], [0,0,0,68,71,0,74,0],
  [0,0,78,0,0,74,71,0], [73,0,0,0,0,0,0,68],
  [69,0,0,73,0,74,0,0], [0,71,0,68,0,0,66,0],
  [0,0,64,0,0,68,71,0], [0,0,0,74,73,0,0,0]
]

// The same harmony drives the backing band and the short cue at the nest.
function chart(beat){
  return Math.floor(beat/32)%4===2?bridge:changes
}

// A cycle with linear interpolation. Four-note chords used to evaluate hundreds
// of thousands of trigonometric functions on the game's thread in a single beat.
const cycle=4096, table=new Float32Array(cycle+1)
for(let i=0;i<=cycle;i++)table[i]=Math.sin(i*2*Math.PI/cycle)
function wave(x){
  const p=x*(cycle/(2*Math.PI)),i=Math.floor(p),j=i&(cycle-1)
  return table[j]+(p-i)*(table[j+1]-table[j])
}
const phaseStep=key=>2*Math.PI*440*2**((key-69)/12)/rate
const fade3=Math.exp(-3/rate),fade4=Math.exp(-4/rate),fade9=Math.exp(-9/rate)
const keyTail=new Float32Array(cycle+1)
for(let i=0;i<=cycle;i++)keyTail[i]=(1-i/cycle)**1.35

// Felt mallet, a short bright partial and a longer, slightly detuned body.
function celesta(out,offset,key,level,duration){
  if(!level)return
  const step=phaseStep(key),count=Math.round(duration*rate)
  for(let j=0,ring=1;j<count;j++,ring*=fade9){
    const x=j*step,t=1-j/count
    out[offset+j]+=level*Math.min(1,j/94)*t*t*
      (.75*wave(x)+.25*wave(1.002*x)+ring*(.25*wave(3.01*x)+.16*wave(5.37*x)))
  }
}

// Chord keys repeat with different durations. Reuse each key's dry waveform
// and apply velocity and release at mix time. Only the chart's pitches are cached.
const piano=new Map()
function electric(x,t,mod,decay){
  return wave(x+.12*wave(28*t)+mod*wave(2*x))+.32*wave(x*1.003)+.13*wave(2.01*x)*decay
}
function playKey(out,offset,key,level,count){
  let note=piano.get(key)
  if(!note||note.length<count){
    note=new Float32Array(count)
    const step=phaseStep(key)
    for(let j=0,e4=1,e9=1;j<count;j++,e4*=fade4,e9*=fade9){
      note[j]=Math.min(1,180*j/rate)*electric(j*step,j/rate,.4*e9,e4)
    }
    piano.set(key,note)
  }
  for(let j=0;j<count;j++){
    out[offset+j]+=level*note[j]*keyTail[Math.round(cycle*j/count)]
  }
}

// Carry note tails and filtered stereo echoes across beats, even at tempo changes.
export function createMusic(){
  const keys=new Float32Array(2*rate), rhythm=new Float32Array(rate)
  const left=new Float32Array(8591), right=new Float32Array(11417)
  let gain=0,wet=0,sample=0, l=0,r=0,seed=71, index=0
  const {sin,exp}=Math
  return function render(L,R,alert,m=defaults,hidden=false,returning=false){
    const n=L.length, bar=Math.floor(index/4), b=index%4, i=bar%8
    const section=Math.floor(bar/8)%4, middle=section===2
    const chords=chart(index)
    const [root,...voicing]=chords[i]
    const phrase=middle||(section===1&&i%2)?reply[i]:hook[i]
    const swing=(alert ? 50+(m.swing-50)*.4 : m.swing)/100
    const bells=!hidden&&returning&&m.keys>0
    function tone(at,key,level,duration,voice){
      const offset=Math.round(at*n), count=Math.round(duration*rate)
      level*=m[voice]/100
      if(!level)return
      if(voice==='keys')return playKey(keys,offset,key,level,count)
      const step=phaseStep(key)
      const bass=voice==='bass',out=bass?rhythm:keys,reed=m.reed/100
      for(let j=0,e3=1,e4=1,e9=1;j<count;j++,e3*=fade3,e4*=fade4,e9*=fade9){
        const t=j/rate,x=j*step,u=1-j/count
        const env=Math.min(1,t*(bass?180:75))*u*u
        let sound=bass
          ? wave(x)+.54*wave(2*x)+.27*wave(3*x)*e3*e3
          : electric(x,t,.72*e9,e4)
        if(!bass){
          const phase=x+.08*wave(32*t)
          const wood=wave(phase)+.29*wave(3*phase)*e3+.11*wave(5*phase)*e9
          sound=sound*(1-reed)+wood*reed
        }
        out[offset+j]+=level*env*sound
      }
    }
    if(!hidden&&(b===0||b===2)){
      voicing.forEach((key,k)=>tone((b?swing:0)+k*.016,key,b ? .037 : .06,b ? .89 : 1.78,'keys'))
    }
    if(!b)tone(0,root,.21,.73,'bass')
    if(!hidden&&b===1)tone(swing,root+12,.125,.23,'bass')
    if(b===2)tone(alert?0:.26,root+7,.16,.49,'bass')
    if(!hidden&&b===3&&(alert||i%2===1))tone(swing,chords[(i+1)%8][0]-1,.14,.24,'bass')
    for(let k=0;!hidden&&k<2;k++){
      const key=phrase[b*2+k]
      if(key)tone(k*swing+.026,key,(k ? .132 : .151)*(bells ? 1-.004*m.keys : 1),alert||phrase[b*2+k+1] ? .27 : .64,'lead')
    }
    if(bells){
      // The bell answers the reed, alternating an upward call and a descent.
      const pitches=[voicing[1]+12,voicing[3]+12,voicing[0]+24,voicing[1]+24]
      const line=i%2?[3,2,-1,1,0,-1,1,-1]:[0,1,2,-1,-1,3,2,1]
      for(let k=0;k<2;k++){
        const note=line[2*b+k],melody=phrase[b*2+k]
        if(note<0||Math.abs(pitches[note]-melody)===1)continue
        const level=(melody ? .092 : .136)*m.keys/100
        celesta(keys,Math.round(k*n*swing),pitches[note],level,alert ? .36 : .64)
      }
    }
    else if(!hidden&&alert)tone(.78,voicing[(b+i)%4]+12,.078,.18,'lead')
    else if(!hidden&&i%2&&b===1){
      // Two dry plucks answer the reed in the gaps.
      tone(.04,voicing[1]+12,.082,.16,'keys')
      tone(swing,voicing[3]+12,.067,.19,'keys')
    }

    function drum(at,type,gain){
      if(hidden||!m.drums)return
      gain*=m.drums/100
      const offset=Math.round(n*at), kick=type==='kick', hat=type==='hat'
      const length=hat?1600:4600
      let prev=0
      for(let j=0;j<length;j++){
        const t=j/rate
        seed=seed*16807%2147483647
        const noise=seed/1073741824-1
        const wave=kick?sin(335*t+13*(1-exp(-43*t))):
          hat?noise-prev:.46*noise+.55*sin(1150*t)*exp(-38*t)
        rhythm[offset+j]+=gain*wave*Math.min(1,j/30)*(1-j/length)**3
        prev=noise
      }
    }
    if(!b||b===2)drum(0,'kick',.21)
    if(b===1||b===3)drum(.023,'rim',b===1 ? .075 : .095)
    if(!hidden&&b===3&&(alert||i%2===0))drum(swing,'kick',.13)
    drum(swing,'hat',b%2 ? .022 : .031)
    if(alert||section===1)drum(0,'hat',.022)
    if(alert)drum(.78,'hat',.023)

    const target=m.volume/100*(hidden ? .35 : 1)
    const ramp=Math.min(n,960),dg=(target-gain)/ramp,dw=(m.echo*.005-wet)/ramp
    for(let j=0;j<n;j++,sample++){
      if(j<ramp){gain+=dg;wet+=dw}
      const a=sample%left.length,c=sample%right.length
      l+=.24*(left[a]-l)
      r+=.21*(right[c]-r)
      left[a]=keys[j]+.32*r
      right[c]=keys[j]+.32*l
      const dry=rhythm[j]+keys[j]
      L[j]=gain*(dry+wet*l)
      R[j]=gain*(dry+wet*r)
    }
    for(const track of [keys,rhythm]){
      track.copyWithin(0,n)
      track.fill(0,track.length-n)
    }
    index++
  }
}

export function score(audio,isAlert,mix=()=>defaults,isHidden=()=>false,isReturning=()=>false){
  let next=audio.currentTime+.02,index=0,current,upcoming
  const render=createMusic()
  const backing=audio.createGain()
  backing.connect(audio.destination)
  function queue(){
    const hidden=isHidden(),alert=!hidden&&isAlert(),m=mix()
    const buffer=audio.createBuffer(2,beatSize(alert,m),rate)
    render(buffer.getChannelData(0),buffer.getChannelData(1),alert,m,hidden,isReturning())
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.connect(backing)
    source.onended=queue
    next=Math.max(next,audio.currentTime)
    current=upcoming
    upcoming={index:index++,time:next,duration:buffer.duration}
    source.start(next)
    next+=buffer.duration
  }
  queue()
  queue()

  // Trigger from the game event, without waiting for either queued beat to end.
  // Land on the next sixteenth, following any chord change within the flourish.
  return function homeCue(){
    const m=mix(),level=.20*m.keys/100*m.volume/100
    if(!level)return
    const now=audio.currentTime
    const beat=now<upcoming.time?current:upcoming
    const step=beat.duration/4
    const tick=Math.max(0,Math.ceil((now-beat.time)/step))
    const buffer=audio.createBuffer(1,Math.ceil((4*step+1)*rate),rate)
    const out=buffer.getChannelData(0)
    for(const [at,degree,octave,gain] of [[0,1,12,.86],[1,2,12,.93],[2,4,12,1],[4,1,24,1.15]]){
      const i=beat.index+Math.floor((tick+at)/4)
      const chord=chart(i)[Math.floor(i/4)%8]
      celesta(out,Math.round(at*step*rate),chord[degree]+octave,level*gain,at===4?1:.48)
    }
    // Make room for the cue without turning down game sounds or breaking tempo.
    const start=beat.time+tick*step,volume=backing.gain
    volume.cancelScheduledValues(start)
    volume.setValueAtTime(volume.value,start)
    volume.linearRampToValueAtTime(.60,start+.012)
    volume.setValueAtTime(.60,start+4*step+.14)
    volume.linearRampToValueAtTime(1,start+4*step+.72)
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.connect(audio.destination)
    source.start(start)
  }
}
