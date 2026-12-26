import assert from 'node:assert/strict'
import {campaign,breeds} from '../Game/wwwroot/run.js'

const nodes=new Map()
function element(){
  return {
    buttons:[],
    close(){this.open=false;this.buttons=[]},
    showModal(){this.open=true},
    querySelector(){return this},
    append(button){this.buttons.push(button)}
  }
}
function get(id){
  if(!nodes.has(id))nodes.set(id,element())
  return nodes.get(id)
}
globalThis.document={createElement:element,getElementById:get}
const picker={selectedIndex:0}
const calls=[]
const game={Begin:(...args)=>calls.push(args),Decide:again=>calls.push(again)}
const muteChanges=[]
const run=campaign(game,picker,()=>{},()=>muteChanges.push(run.muted))
get('sound').onclick()
get('sound').onclick()
assert.deepEqual(muteChanges,[true,false])
const panel=get('panel')
const click=text=>panel.buttons.find(b=>b.textContent===text).onclick()
assert.deepEqual(calls.pop(),[0,1])
get('help').onclick()
assert.ok(run.paused)
click('继续')
assert.ok(!run.paused)
const home={state:2,deposit:100,value:0,more:true}
run.update(home)
click('再偷一趟')
assert.equal(calls.pop(),true)
run.update({...home,deposit:350})
click('安全撤离')
assert.deepEqual(calls, [false,[0,2]])
run.update({...home,state:3,lost:600,deposit:0})
assert.equal(get('bank').textContent,'已存 350')
click('再试一次')
assert.equal(run.level,2)
run.update({...home,more:false})
assert.equal(panel.buttons.length,1)
click('安全撤离')
assert.equal(run.level,3)
get('reset').onclick()
click('重玩')
assert.deepEqual(calls.pop(),[0,3])
console.log('PASS: help, repeat trip, bank, retry, empty kitchen and replay')
