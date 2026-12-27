import assert from 'node:assert/strict'
import {dotnet} from '../dist/wwwroot/_framework/dotnet.js'
import {decodeFrame} from '../dist/wwwroot/frame.js'
import {laserAim} from '../dist/wwwroot/laser.js'

const runtime=await dotnet.create()
const {Game}=await runtime.getAssemblyExports('Game.dll')
let frame
function press(x,y,done){
  const dot=laserAim(x,y,true,frame)
  for(let i=0;i<150;i++){
    frame=decodeFrame(Game.Step(.02,dot.x,dot.y))
    assert.notEqual(frame.state,3,'caught after touch at '+[x,y])
    if(done())return
  }
  assert.fail('touch failed at '+[x,y])
}
const release=()=>frame=decodeFrame(Game.Step(.02,-1,0))
const cross=(x,room)=>{
  press(x,385,()=>frame.house.room===room)
  release()
}
const returnHome=()=>press(183,539,()=>frame.state===2)
const take=()=>frame.house.acquired
const use=art=>frame.props.some(b=>b.art===art && b.cooldown>0)
const near=(x,y)=>Math.hypot(frame.x-x,frame.y-22-y)<8

// Touch the labels as well as the painted icons. All input coordinates
// below are finger positions, before laserAim compensates for occlusion.
for(let cat=0;cat<8;cat++){
  Game.BeginAdventure(cat,1,0,0,0,9)
  release()
  press(132,320,take)
  release()
  returnHome()
  assert.equal(frame.deposit,100)
  assert.equal(frame.chases,0)
}
Game.Begin(0,1)
release()
press(82,411,()=>frame.value===100)
returnHome()
assert.equal(frame.deposit,100)

Game.BeginAdventure(0,2,0,0,0,9)
release()
press(248,286,()=>use(7))
cross(341,1)
const corner=()=>press(290,430,()=>near(250,372))
corner()
press(258,210,take)
corner()
cross(19,0)
returnHome()
assert.equal(frame.chases,0)

Game.BeginAdventure(0,3,0,0,0,9)
release()
press(78,295,()=>use(8))
cross(341,1)
press(127,379,()=>use(8))
const bottom=()=>press(336,430,()=>near(320,372))
const top=()=>press(333,213,()=>near(316,155))
bottom()
top()
press(247,160,take)
top()
bottom()
cross(19,0)
returnHome()
assert.equal(frame.chases,0)

Game.BeginAdventure(0,4,0,0,0,9)
release()
press(65,235,()=>use(9))
assert.ok(frame.safe)
console.log('PASS: published touch routes for the first three stages, 8 first heists, classic mode and 3 device tags')
