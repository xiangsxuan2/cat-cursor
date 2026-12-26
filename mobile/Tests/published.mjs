import assert from 'node:assert/strict'
import {dotnet} from '../dist/wwwroot/_framework/dotnet.js'
import {decodeFrame} from '../dist/wwwroot/frame.js'
import {breeds} from '../dist/wwwroot/run.js'
const runtime=await dotnet.create()
const {Game}=await runtime.getAssemblyExports('Game.dll')
function move(x=-1,y=0,frames=1){
  let d
  for(let i=0;i<frames;i++)d=decodeFrame(Game.Step(.02,x,y))
  return d
}

for(let i=0;i<breeds.length;i++){
  Game.Begin(i,1)
  const start=move()
  assert.equal(start.state,0)
  assert.equal(start.owners.length,1)
  assert.equal(start.owners[0].fan.length,114)
  assert.ok(start.bones.length>0)
  const first=move(82,411,42)
  assert.equal(first.value,100)
  assert.equal(first.weight,1)
  assert.equal(move(180,496,42).deposit,100)
  Game.Decide(true)
  const next=move()
  assert.equal(next.state,1)
  assert.equal(next.weight,0)
  assert.equal(next.deposit,100)
  assert.equal(move(280,366,60).value,250)
  assert.equal(move(180,496,55).deposit,350)
  Game.Decide(false)
  assert.equal(move().state,4)
}
// Animation clocks are in simulation time. Sample through all three idle cycles.
for(let i=0;i<breeds.length;i++){
  Game.Begin(i,1)
  for(let n=0;n<710;n++){
    const d=decodeFrame(Game.Step(.06,-1,0))
    assert.ok(d.bones.every(b=>b.every(Number.isFinite)))
    assert.equal(d.state,0)
    if(n===59)assert.equal(d.wash,1)
    if(n===150)assert.ok(d.mouth>1)
  }
  const moving=move(82,411)
  assert.ok(moving.x<180 && !moving.wash && !moving.sleeping)
  assert.ok(Array.from({length:50},()=>move(82,411)).some(d=>d.value && d.tongue>.5))
}
Game.Begin(0,3)
const startled=Array.from({length:40},()=>move(248,336))
assert.ok(startled.some(d=>d.noise && d.puff>.8 && d.pupil===1))
Game.Begin(0,2)
move(85,362,42)
assert.ok(move().props.some(b=>b.hidden))
const guarded=move(-1,0,40)
assert.ok(guarded.peek<.5 && guarded.boxTime>.75)
assert.ok(move(-1,0,45).peek>.5)
const jump=move(180,496)
assert.ok(jump.jump>0 && !jump.props.some(b=>b.hidden))
Game.Begin(0,10)
const late=move()
assert.equal(late.owners.length,2)
assert.equal(late.deposit,0)
assert.equal(late.props.filter(b=>b.price===600).length,2)
assert.ok(late.props.every(b=>!b.broken&&!b.taken))
Game.Begin(0,1)
let chase=move()
for(let i=0;i<130&&chase.state!==3;i++){
  const o=chase.owners[0]
  chase=move(o.x+12,o.y)
}
assert.equal(chase.state,3)
console.log('PASS: published WASM, eight cats, two trips, shelter, later kitchen and capture')

// Recorded input paths for the normal and mirrored kitchens.
for(let stage=1;stage<=20;stage++){
  Game.Begin(0,stage)
  const n=(stage-1)%10+1
  const turn=x=>stage>10?360-x:x
  const edge=n>=6
  const lane=turn(n===6?330:30)
  const target=move().props[n<=5?0:n===6||n===8?1:3]
  const walk=(x,y,frames)=>{
    let d
    for(let i=0;i<frames;i++)d=decodeFrame(Game.Step(.04,x,y))
    return d
  }
  if(edge)walk(lane,390,15)
  walk(target.x,target.y,edge?26:40)
  if(edge)walk(lane,390,24)
  const result=walk(180,496,45)
  assert.equal(result.state,2,'home at stage '+stage)
  assert.ok(result.deposit>0)
}
console.log('PASS: pickup and return on all ten layouts and mirrors')
