import assert from 'node:assert/strict'
import {createMusic,beatSize,rate,score,settings,controls} from '../Game/wwwroot/music.js'

let peak=0,energy=0,samples=0,stereo=0,last=0
const render=createMusic()
const beats=[]
for(let i=0;i<96*4;i++){
  const alert=i>=48*4
  const left=new Float32Array(beatSize(alert)),right=new Float32Array(left.length)
  render(left,right,alert)
  assert.ok(Math.abs(left[0]-last)<.05)
  last=left.at(-1)
  let sum=0
  for(let j=0;j<left.length;j++){
    const l=left[j],r=right[j]
    peak=Math.max(peak,Math.abs(l),Math.abs(r))
    stereo+=(l-r)**2
    sum+=((l+r)/2)**2
  }
  assert.ok(sum/left.length>.00001)
  energy+=sum
  samples+=left.length
  beats.push(left)
}
assert.ok(stereo/samples>.00001)
assert.ok(peak<.8)
assert.notDeepEqual(beats[12],beats[44])
assert.notDeepEqual(beats[0],beats[64])
assert.ok(beatSize(true)<beatSize(false))
const starts=[],ramps=[]
const context={
  currentTime:0,
  destination:{},
  createGain:()=>({connect(){},gain:{
    value:1,cancelScheduledValues(){},setValueAtTime(){},
    linearRampToValueAtTime(value,time){ramps.push({value,time})}
  }}),
  createBuffer(channels,n,rate){
    const data=Array.from({length:channels},()=>new Float32Array(n))
    return {duration:n/rate,getChannelData:i=>data[i]}
  },
  createBufferSource:()=>({
    connect(node){this.node=node},
    start(time){starts.push({time,end:this.onended,buffer:this.buffer,node:this.node})}
  })
}
let chasing=false,mix=settings()
const homeCue=score(context,()=>chasing,()=>mix)
assert.equal(starts.length,2)
chasing=true
starts[0].end()
chasing=false
starts[1].end()
starts[2].end()
assert.equal(starts.length,5)
for(const [i,bpm] of [116,116,144,116].entries()){
  assert.ok(Math.abs(starts[i+1].time-starts[i].time-60/bpm)<1/rate)
}
console.log('PASS: 96 bars, stereo tails, mono fold-down and chase transitions. Peak',peak,'RMS dBFS',10*Math.log10(energy/samples))
// Queue holds beats 3 and 4. Request a cue just before the bar changes.
const beat=starts[3]
context.currentTime=beat.time+beat.buffer.duration*.7
homeCue()
const cue=starts[5],notes=cue.buffer.getChannelData(0)
assert.equal(cue.time,beat.time+beat.buffer.duration*.75)
assert.equal(cue.node,context.destination)
assert.notEqual(cue.node,beat.node)
assert.equal(cue.end,undefined)
assert.ok(notes.some(v=>Math.abs(v)>.1))
assert.ok(notes.every(v=>Math.abs(v)<.4))
assert.ok(Math.abs(notes.at(-1))<1e-6)
assert.ok(ramps[0].value<1 && ramps[1].value===1 && ramps[1].time>cue.time+beat.buffer.duration)
for(const mute of [{volume:0},{keys:0}]){
  mix=settings(mute)
  homeCue()
  assert.equal(starts.length,6)
}
console.log('PASS: nest cue lands on next sixteenth, ducks only the backing and respects both faders')
function firstBeat(returning,hidden,chase,keys=70){
  const left=new Float32Array(beatSize(chase))
  createMusic()(left,new Float32Array(left.length),chase,settings({keys}),hidden,returning)
  return left
}
for(const chase of [true,false]){
  const ordinary=firstBeat(false,false,chase),returning=firstBeat(true,false,chase)
  assert.ok(returning.some((sample,i)=>Math.abs(sample-ordinary[i])>.05))
  assert.deepEqual(firstBeat(true,true,chase),firstBeat(false,true,chase))
  assert.deepEqual(firstBeat(true,false,chase,0),firstBeat(false,false,chase,0))
}
starts.length=0
score(context,()=>false,()=>settings(),()=>false,()=>true)
assert.deepEqual(starts[0].buffer.getChannelData(0),firstBeat(true,false,false))
console.log('PASS: celesta joins stealth and chase, leaves room for hiding, and follows the keys fader')
assert.equal(settings({tempo:999}).tempo,136)
assert.equal(settings({swing:null}).swing,59)
const loud=settings(Object.fromEntries(Object.keys(controls).map(k=>[k,1000])))
for(const tempo of [96,136]){
  const play=createMusic()
  let end=0
  for(let i=0;i<64;i++){
    const hide=i%16>=12, chase=i%16<8
    const mix={...loud,tempo,volume:i===33?0:100}
    const L=new Float32Array(beatSize(chase,mix)),R=new Float32Array(L.length)
    play(L,R,chase,mix,hide,i%8>=4)
    assert.ok(Math.abs(L[0]-end)<.08)
    end=L.at(-1)
    for(const channel of [L,R]){
      assert.ok(channel.every(v=>Math.abs(v)<1))
      if(i===33)assert.ok(channel.slice(1000).every(v=>Math.abs(v)<1e-6))
    }
  }
}
console.log('PASS: slider limits, mute ramps, hide and chase at both tempo limits')
