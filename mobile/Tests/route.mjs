import assert from 'node:assert/strict'
import {dotnet} from '../dist/wwwroot/_framework/dotnet.js'
import {decodeFrame} from '../dist/wwwroot/frame.js'

const runtime=await dotnet.create()
const {Game}=await runtime.getAssemblyExports('Game.dll')

// Each path starts at the last room's entrance and is retraced after the theft.
// Only ordinary laser inputs are used. Coordinates refer to the floor, not the sprite.
const paths=[
  [],
  [[250,372]],
  [[320,372],[316,155]],
  [[195,385],[194,128]],
  [[23,321],[23,155]],
  [[316,385],[316,150]],
  [[51,220],[131,167]],
  [[177,404],[337,385],[337,114]],
  [[44,200],[44,94]]
]
const prizes=[0,1,2,0,1,2,1,0,2]
for(const [index,path] of paths.entries()){
  const stage=index+1
  // No perk is needed to make a mission solvable with the tabby on normal.
  Game.BeginAdventure(2,stage,0,0,0,9)
  let d=decodeFrame(Game.Step(.02,-1,0))
  assert.equal(d.state,0)
  assert.equal(d.house.room,0)
  assert.equal(d.house.target,prizes[index])
  assert.equal(d.house.count,stage===1?1:stage<=3?2:3)
  assert.ok(!d.house.acquired)

  function aim(x,y,until){
    for(let i=0;i<180;i++){
      d=decodeFrame(Game.Step(.02,x,y))
      assert.notEqual(d.state,3,`caught at stage ${stage}, room ${d.house.room} going to ${x},${y}`)
      if(until())return
    }
    assert.fail(`stage ${stage} room ${d.house.room} stuck at ${d.x},${d.y-22} going to ${x},${y}`)
  }
  const walk=(x,y)=>aim(x,y,()=>Math.hypot(x-d.x,y-(d.y-22))<8)
  function cross(x,room){
    aim(x,385,()=>d.house.room===room)
    assert.ok(d.house.entering)
    const arrived=d.x
    d=decodeFrame(Game.Step(.02,-1,0))
    assert.ok(!d.house.entering)
    assert.ok(Math.abs(d.house.scale-.1)<.001)
    assert.equal(d.x,arrived)
  }
  function lightsOut(){
    const light=d.props.find(b=>b.art===8)
    if(light)aim(light.x,light.y,()=>d.house.dark>0)
  }
  for(let room=1;room<d.house.count;room++){
    if(room===2){
      lightsOut()
      walk(180,478)
    }
    cross(337,room)
  }
  lightsOut()
  const prize=d.props.find(b=>b.art===d.house.target)
  assert.ok(prize)
  assert.equal(prize.price,[100,250,600][prizes[index]])
  for(const point of path)walk(...point)
  aim(prize.x,prize.y,()=>d.house.acquired)
  assert.ok(d.value>=prize.price)
  for(const point of [...path].reverse())walk(...point)
  for(let room=d.house.room-1;room>=0;room--){
    if(d.house.room===1 && d.house.count===3)walk(180,478)
    cross(23,room)
  }
  aim(180,496,()=>d.state===2)
  assert.equal(d.house.room,0)
  assert.ok(d.safe && d.house.acquired)
  assert.ok(d.deposit>=prize.price)
}
console.log('PASS: nine published routes without perks, door release, slow motion, switches, targets and safe return')
