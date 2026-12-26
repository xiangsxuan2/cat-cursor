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
  assert.deepEqual(Array.from(first.cargo),[100])
  assert.equal(first.chases,0)
  assert.equal(move(180,496,42).deposit,100)
  const homeTime=move().elapsed
  assert.equal(move(-1,0,10).elapsed,homeTime)
  Game.Decide(true)
  const next=move()
  assert.equal(next.state,1)
  assert.equal(next.weight,0)
  assert.equal(next.cargo.length,0)
  assert.ok(next.elapsed>homeTime)
  assert.equal(next.deposit,100)
  assert.equal(move(280,366,60).value,250)
  assert.equal(move(180,496,55).deposit,350)
  Game.Decide(false)
  assert.equal(move().state,4)
}
Game.Begin(0,2)
move(85,362,42)
assert.ok(move().props.some(b=>b.hidden))
assert.ok(!move(180,496).props.some(b=>b.hidden))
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
assert.ok(chase.chases>chase.escapes)
assert.equal(move().elapsed,chase.elapsed)
Game.Begin(0,1)
assert.equal(move().chases,0)
assert.equal(move().elapsed,0)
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

// The exported rules enforce objectives even if a caller bypasses the menu.
for(const mode of [1,2,3,4,5,6]){
  assert.equal(Game.BeginChallenge(0,1,mode,0,20),1)
  assert.equal(move().state,0)
  move(82,411,42)
  const home=move(180,496,42)
  assert.equal(home.state,2)
  const eligible=[1,3,5].includes(mode)
  assert.equal(Game.CanBank(),eligible)
  Game.Decide(false)
  assert.equal(move().state,eligible?4:2)
  if(!eligible){
    Game.Decide(true)
    assert.equal(move().deposit,100)
  }
}
assert.equal(Game.BeginChallenge(0,1,6,0,21),2)
assert.equal(Game.Quota(),600)
Game.BeginChallenge(0,12,5,0,0)
assert.equal(Game.Quota(),600)
Game.BeginChallenge(0,1,1,0,0)
assert.equal(Game.Seconds(),60)
assert.equal(move(180,496,3001).state,5)
assert.equal(Game.Seconds(),0)
Game.BeginChallenge(0,1,3,0,0)
let stealth=move()
for(let i=0;i<130 && stealth.state!==6;i++){
  const o=stealth.owners[0]
  stealth=move(o.x+12,o.y)
}
assert.equal(stealth.state,6)
assert.equal(stealth.chases,1)
for(const [difficulty,speed] of [[0,54],[1,45],[2,68]]){
  Game.BeginChallenge(0,1,0,difficulty,0)
  assert.ok(Math.abs(move(180,496).owners[0].x-64-.02*speed)<.001)
}
console.log('PASS: WASM objectives, daily map, quotas, timeout, sight failure and difficulty')
