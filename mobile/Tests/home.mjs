import assert from 'node:assert/strict'
import {createHome} from '../Game/wwwroot/home.js'
import {breeds} from '../Game/wwwroot/run.js'

let raw=null,blocked=false,readBlocked=false
const storage={
  getItem(){
    if(readBlocked)throw new Error('storage unavailable')
    return raw
  },
  setItem(key,value){
    assert.equal(key,'kitchen.home.v1')
    if(blocked)throw new Error('quota')
    raw=value
  }
}
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
const home=createHome(breeds)
const first={stages:3,breed:0,amount:450,lives:7,stars:6}
assert.equal(home.total,0)
assert.equal(home.cleared,false)
assert.match(home.bank(first),/绒布沙发.*黑猫入住/)
assert.equal(home.saved,true)
assert.match(home.bank({...first,stages:6,amount:2700,breed:4}),/水族箱.*布偶入住/)
assert.equal(home.cleared,false)
const final={stages:9,breed:3,amount:6900,lives:1,stars:23}
assert.match(home.bank(final),/皇家皇冠/)
const restored=createHome(breeds)
assert.equal(restored.cleared,true)
assert.equal(restored.total,10050)
restored.bank(first)
const house=JSON.parse(raw)
assert.deepEqual(house.shelf.map(item=>item.count),[4,2,1])
assert.deepEqual(house.shelf[0].first,first)
assert.deepEqual(house.shelf[0].best,final)
assert.deepEqual(house.shelf[2].first,final)
assert.equal(new Set(house.cats).size,breeds.length)
for(const run of [{stages:4},{breed:99},{lives:0},{amount:-1},{stars:NaN}]){
  assert.throws(()=>restored.bank({...first,...run}),RangeError)
}
assert.equal(restored.total,10500)
console.log('PASS: permanent home, adoption, first and best heists, repeated cash-outs')

// Capture drawing commands and simulate input without a browser.
let now=performance.now(),nextFrame,cancelled,closed=0,released=0
globalThis.requestAnimationFrame=callback=>{nextFrame=callback;return 123}
globalThis.cancelAnimationFrame=id=>{cancelled=id}
const positions=[],lasers=[]
const noop=()=>{}
const context={
  beginPath:noop,fill:noop,stroke:noop,roundRect:noop,moveTo:noop,lineTo:noop,
  quadraticCurveTo:noop,scale:noop,fillText:noop,save:noop,restore:noop,
  translate(x,y){if(x>10&&y>0)positions.push([x,y])},
  ellipse(x,y){if(this.fillStyle==='#ed002c')lasers.push([x,y])}
}
const canvas={
  getContext:()=>context,setPointerCapture:noop,
  getBoundingClientRect:()=>({left:0,top:0,width:360,height:300})
}
const note={},back={},buttons=Array.from({length:3},()=>({setAttribute:noop}))
const panel={
  classList:{add:noop,remove:noop},
  querySelector:s=>({'canvas':canvas,'.home-note':note,'.actions button':back}[s]),
  querySelectorAll:()=>buttons,showModal(){this.open=true},close(){this.open=false}
}
globalThis.document={getElementById:()=>panel}
const open=h=>h.open(()=>released++,()=>closed++)
open(restored)
assert.ok(panel.open)
panel.onclose() // stale close event from a previous dialog
assert.ok(panel.open)
assert.equal(released,1)
assert.equal(positions.length,8)
buttons[0].onclick()
assert.match(note.textContent,/首获.*大橘.*450.*\n最佳.*奶牛.*6900/)
const point=(x,y)=>({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,type:'pointerup'})
function tap(x,y){
  canvas.onpointerdown(point(x,y))
  canvas.onpointerup(point(x,y))
}
tap(175,195)
assert.match(note.textContent,/大橘/)
tap(182,48)
assert.match(note.textContent,/首获.*奶牛/)
const advance=frames=>{
  for(let i=0;i<frames;i++){
    positions.length=lasers.length=0
    nextFrame(now+=50)
  }
}
advance(48)
tap(174,115)
assert.match(note.textContent,/戴着皇冠/)
canvas.onpointerdown(point(0,0))
canvas.onpointermove(point(180,180))
advance(40)
assert.deepEqual(lasers,[[180,180]])
assert.ok(positions.length===8&&positions.every(([x,y])=>Math.hypot(x-180,y-195)<64))
canvas.onpointercancel({...point(0,0),type:'pointercancel'})
advance(130)
assert.equal(lasers.length,0)
assert.ok(positions.some(([x])=>x<80))
back.onclick()
assert.equal(cancelled,123)
assert.equal(closed,1)
assert.ok(!panel.open)
console.log('PASS: home dialog, exhibit and cat taps, laser chase, release and idle movement')

for(raw of ['{','null','{}','{"total":12,"cats":[0,0],"shelf":[]}',
  '{"total":1,"cats":[0,999],"shelf":[]}','{"total":2,"cats":[0],"shelf":[{}]}']){
  assert.equal(createHome(breeds).total,0)
}
raw=null
const direct=createHome(breeds)
open(direct)
buttons[2].onclick()
assert.match(note.textContent,/第 9 关/)
panel.oncancel({preventDefault:noop})
assert.equal(closed,2)
assert.match(direct.bank(final),/绒布沙发.*水族箱.*皇家皇冠/)
blocked=true
direct.bank(first)
assert.equal(direct.saved,false)
assert.equal(direct.total,7350)
blocked=false
direct.bank(first)
assert.equal(createHome(breeds).total,7800)
raw=null
const tabA=createHome(breeds),tabB=createHome(breeds)
tabA.bank(final)
tabB.bank(first)
assert.equal(createHome(breeds).total,7350)
assert.equal(tabB.cleared,true)
assert.deepEqual(JSON.parse(raw).shelf[0].first,final)
blocked=true
tabA.bank(first)
assert.equal(tabA.total,7800)
assert.equal(tabA.saved,false)
blocked=false
tabB.bank(first)
readBlocked=true
tabA.bank(first)
assert.equal(tabA.total,8250)
assert.equal(tabA.saved,false)
assert.equal(JSON.parse(raw).total,7800)
readBlocked=false
open(tabA)
assert.equal(tabA.total,8700)
assert.equal(tabA.saved,false)
back.onclick()
tabA.bank(first)
assert.equal(tabA.saved,true)
assert.equal(createHome(breeds).total,9150)
assert.deepEqual(JSON.parse(raw).shelf.map(item=>item.count),[6,1,1])
console.log('PASS: stale tabs, pending read/write failures and exact-once recovery')
Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('storage disabled')}})
const offline=createHome(breeds)
offline.bank(final)
assert.equal(offline.saved,false)
assert.equal(offline.total,6900)
assert.equal(offline.cleared,true)
open(offline)
assert.match(panel.innerHTML,/无法存档/)
back.onclick()
console.log('PASS: direct finish, corrupt data, quota recovery and disabled storage')
