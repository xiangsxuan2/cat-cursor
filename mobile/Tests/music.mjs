import assert from 'node:assert/strict'
import {renderBar,score} from '../Game/wwwroot/music.js'

let peak=0,energy=0
const bars=[]
for(let i=0;i<96;i++){
  const bar=new Float32Array(53333)
  renderBar(bar,i,i>=48)
  assert.equal(bar[0],0)
  assert.ok(Math.abs(bar.at(-1))<.001)
  let sum=0
  for(const x of bar){
    peak=Math.max(peak,Math.abs(x))
    sum+=x*x
  }
  assert.ok(sum/bar.length>.0005)
  energy+=sum
  bars.push(bar)
}
assert.ok(peak<.8)
assert.notDeepEqual(bars[1],bars[9])
assert.notDeepEqual(bars[0],bars[16])
assert.notDeepEqual(bars[0],bars[48])
const starts=[]
const context={
  currentTime:0,
  createBuffer:(channels,n,rate)=>({duration:n/rate,getChannelData:()=>new Float32Array(n)}),
  createBufferSource:()=>({connect(){},start(time){starts.push({time,end:this.onended})}})
}
score(context,()=>false)
assert.equal(starts.length,2)
starts[0].end()
assert.equal(starts.length,3)
assert.ok(Math.abs(starts[2].time-starts[0].time-8*60/108)<.0001)
console.log('PASS: 96 bars, variation and scheduling. Peak',peak,'RMS dBFS',10*Math.log10(energy/(96*53333)))
