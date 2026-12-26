// Run after publishing. Exercise the actual JS/WASM boundary and campaign menu.
import assert from 'node:assert/strict'
import {dotnet} from '../dist/wwwroot/_framework/dotnet.js'
import {decodeFrame} from '../dist/wwwroot/frame.js'
import {gameOptions,preset} from '../dist/wwwroot/settings.js'
import {cards} from '../dist/wwwroot/perks.js'

const runtime=await dotnet.create()
const {Game}=await runtime.getAssemblyExports('Game.dll')
const frame=(x=-1,y=0)=>decodeFrame(Game.Step(.02,x,y))
Game.Begin(0,6,gameOptions(preset('all')),cards.map(c=>c.id).join(','),0)
const loaded=frame()
assert.equal(loaded.capacity,24)
assert.equal(loaded.lives,1)
assert.equal(loaded.skill[0],4)
assert.ok(loaded.guards[10]>=0 && loaded.bones.length>0)
Game.Begin(0,1,'goal,load,clock','',0)
const clean=frame()
assert.equal(clean.target,250)
assert.equal(clean.deadline,45)
assert.equal(clean.capacity,10)
assert.equal(clean.available,31)
assert.equal(clean.lives,0)
assert.equal(clean.skill[0],0)
assert.deepEqual([...clean.prices],[100,250,100,600,250])

// Minimal dialog surface for advancing by the real continue and skip buttons.
const elements=new Map()
function element(){
  return {
    append(el){this.last=el},
    close(){this.open=false},
    showModal(){this.open=true},
    querySelectorAll(){return []}
  }
}
globalThis.document={
  createElement:element,
  getElementById(id){
    if(!elements.has(id))elements.set(id,element())
    return elements.get(id)
  }
}
globalThis.localStorage={getItem:()=>JSON.stringify({...preset('none'),cards:true,endless:true}),setItem(){}}
const {campaign}=await import('../dist/wwwroot/run.js')
const run=campaign(Game,{selectedIndex:0},[['cat','']],()=>{},()=>{})
const panel=elements.get('panel')
for(let stage=1;stage<=5;stage++){
  assert.equal(frame().state,0)
  for(let i=0;i<55;i++)frame(78,437)
  let result
  for(let i=0;i<55;i++)result=frame(180,518)
  assert.equal(result.state,2)
  assert.equal(result.value,100)
  run.update(result)
  assert.equal(panel.last.last.textContent,'继续闯关')
  panel.last.last.onclick()
  assert.equal(panel.last.last.textContent,'跳过')
  panel.last.last.onclick()
  assert.equal(run.paused,false)
}
assert.equal(frame().state,0)
console.log('PASS: published WASM, frame decoding, build reset and five campaign transitions')
