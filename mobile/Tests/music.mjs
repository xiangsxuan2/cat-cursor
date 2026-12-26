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
for(const [i,bpm] of [116,116,144,116].entries()){
  assert.ok(Math.abs(starts[i+1].time-starts[i].time-60/bpm)<1/rate)
}
console.log('PASS: 96 bars, stereo tails, mono fold-down and chase transitions. Peak',peak,'RMS dBFS',10*Math.log10(energy/samples))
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
    play(L,R,chase,mix,hide)
    assert.ok(Math.abs(L[0]-end)<.08)
    end=L.at(-1)
    for(const channel of [L,R]){
      assert.ok(channel.every(v=>Math.abs(v)<1))
      if(i===33)assert.ok(channel.slice(1000).every(v=>Math.abs(v)<1e-6))
    }
  }
}
console.log('PASS: slider limits, mute ramps, hide and chase at both tempo limits')
