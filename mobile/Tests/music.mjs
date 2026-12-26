import assert from 'node:assert/strict'
import {renderBeat,beatSize,rate,score} from '../Game/wwwroot/music.js'

let peak=0,energy=0,samples=0
const beats=[]
for(let i=0;i<96*4;i++){
  const alert=i>=48*4
  const beat=new Float32Array(beatSize(alert))
  renderBeat(beat,i,alert)
  assert.equal(beat[0],0)
  assert.ok(Math.abs(beat.at(-1))<.001)
  let sum=0
  for(const x of beat){
    peak=Math.max(peak,Math.abs(x))
    sum+=x*x
  }
  if(!alert&&[14,29].includes(i%32))assert.equal(sum,0)
  else assert.ok(sum>0)
  energy+=sum
  samples+=beat.length
  beats.push(beat)
}
assert.ok(peak<.8)
assert.notDeepEqual(beats[12],beats[44])
assert.notDeepEqual(beats[0],beats[64])
assert.ok(beatSize(true)<beatSize(false))
const starts=[]
const context={
  currentTime:0,
  createBuffer:(channels,n,rate)=>({duration:n/rate,getChannelData:()=>new Float32Array(n)}),
  createBufferSource:()=>({connect(){},start(time){starts.push({time,end:this.onended})}})
}
let chasing=false
score(context,()=>chasing)
assert.equal(starts.length,2)
chasing=true
starts[0].end()
chasing=false
starts[1].end()
starts[2].end()
assert.equal(starts.length,5)
for(const [i,bpm] of [136,136,162,136].entries()){
  assert.ok(Math.abs(starts[i+1].time-starts[i].time-60/bpm)<1/rate)
}
console.log('PASS: 96 bars, comic pauses and chase transitions. Peak',peak,'RMS dBFS',10*Math.log10(energy/samples))
