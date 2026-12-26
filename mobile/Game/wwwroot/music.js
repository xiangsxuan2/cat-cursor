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

// Carry note tails and filtered stereo echoes across beats, even at tempo changes.
export function createMusic(){
  const keys=new Float32Array(2*rate), rhythm=new Float32Array(rate)
  const left=new Float32Array(8591), right=new Float32Array(11417)
  let gain=0,wet=0,sample=0, l=0,r=0,seed=71, index=0
  const {sin,exp}=Math
  return function render(L,R,alert,m=defaults,hidden=false){
    const n=L.length, bar=Math.floor(index/4), b=index%4, i=bar%8
    const section=Math.floor(bar/8)%4, middle=section===2
    const chords=middle?bridge:changes
    const [root,...voicing]=chords[i]
    const phrase=middle||(section===1&&i%2)?reply[i]:hook[i]
    const swing=(alert ? 50+(m.swing-50)*.4 : m.swing)/100
    function tone(at,key,level,duration,voice){
      const offset=Math.round(at*n), count=Math.round(duration*rate)
      const step=2*Math.PI*440*2**((key-69)/12)/rate
      const bass=voice==='bass', lead=voice==='lead'
      const out=bass?rhythm:keys
      level*=m[voice]/100
      if(!level)return
      const reed=lead?m.reed/100:0
      for(let j=0;j<count;j++){
        const t=j/rate,x=j*step
        const env=Math.min(1,t*(lead?75:180))*(1-j/count)**(bass||lead ? 2 : 1.35)
        let wave=bass
          ? sin(x)+.54*sin(2*x)+.27*sin(3*x)*exp(-6*t)
          : sin(x+.12*sin(28*t)+(lead ? .72 : .4)*exp(-9*t)*sin(2*x))
            +.32*sin(x*1.003)+.13*sin(2.01*x)*exp(-4*t)
        if(lead){
          const phase=x+.08*sin(32*t)
          const wood=sin(phase)+.29*sin(3*phase)*exp(-3*t)+.11*sin(5*phase)*exp(-9*t)
          wave=wave*(1-reed)+wood*reed
        }
        out[offset+j]+=level*env*wave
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
      if(key)tone(k*swing+.026,key,k ? .132 : .151,alert||phrase[b*2+k+1] ? .27 : .64,'lead')
    }
    if(alert)tone(.78,voicing[(b+i)%4]+12,.078,.18,'lead')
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

export function score(audio,isAlert,mix=()=>defaults,isHidden=()=>false){
  let next=audio.currentTime+.02
  const render=createMusic()
  function queue(){
    const hidden=isHidden(),alert=!hidden&&isAlert(),m=mix()
    const buffer=audio.createBuffer(2,beatSize(alert,m),rate)
    render(buffer.getChannelData(0),buffer.getChannelData(1),alert,m,hidden)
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
