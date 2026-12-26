import assert from 'node:assert/strict'
import {campaign,breeds} from '../Game/wwwroot/run.js'

const nodes=new Map()
function element(){
  return {
    buttons:[],
    close(){this.open=false;this.buttons=[]},
    showModal(){this.open=true},
    querySelector(){return this},
    before(list){this.list=list},
    setAttribute(name,value){this[name]=value},
    append(...items){this.buttons.push(...items)}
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
const run=campaign(game,picker,()=>{})
const panel=get('panel')
const click=text=>panel.buttons.find(b=>b.textContent===text).onclick()
assert.deepEqual(calls.pop(),[0,1])
get('help').onclick()
assert.ok(run.paused)
click('继续')
assert.ok(!run.paused)
const home={props:[{taken:true},{broken:true}],elapsed:48.01,chases:0,escapes:0,state:2,deposit:100,value:0,more:true}
run.update(home)
assert.match(panel.innerHTML,/从未被发现的传说/)
click('再偷一趟')
assert.equal(calls.pop(),true)
run.update({...home,deposit:350,chases:3,escapes:3})
assert.doesNotMatch(panel.innerHTML,/从未被发现的传说/)
assert.match(panel.innerHTML,/戏耍主人<\/dt><dd>3 次/)
click('安全撤离')
assert.deepEqual(calls, [false,[0,2]])
run.update({...home,state:3,lost:600,deposit:0})
assert.match(panel.innerHTML,/人为财死，猫为鱼亡/)
for(const item of ['本次作案报告','1 件','1 个','48 秒','600 金币'])assert.ok(panel.innerHTML.includes(item))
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
let canBank=false
game.BeginChallenge=(cat,stage,mode,difficulty,day)=>{
  calls.push([cat,stage,mode,difficulty])
  return mode===6?day%20+1:stage
}
game.CanBank=()=>canBank
game.Quota=()=>0
game.Seconds=()=>42.5
function select(name,rank='标准',action='开始新局'){
  get('mode').onclick()
  const options=panel.list.buttons.flatMap(group=>group.buttons)
  for(const text of [name,rank])options.find(b=>b.textContent===text).onclick()
  click(action)
}
select('清空厨房','困难','取消')
assert.equal(run.level,3)
select('清空厨房','困难')
assert.deepEqual(calls.pop(),[0,1,2,2])
run.update(home)
assert.equal(panel.buttons.length,1)
click('再偷一趟')
canBank=true
run.update({...home,more:false})
click('安全撤离')
assert.equal(run.level,2)
select('限时','轻松')
run.update({...home,state:5,lost:100})
assert.match(panel.innerHTML,/本次作案报告/)
assert.match(run.objective,/43 秒/)
click('再试一次')
assert.deepEqual(calls.pop(),[0,1,1,1])
select('完美潜行')
run.update({...home,state:6,lost:0})
click('再试一次')
select('每日挑战')
run.update({...home,deposit:700})
click('安全撤离')
click('再玩一次')
run.update({...home,state:0,deposit:0})
assert.equal(get('bank').textContent,'最佳 700')
select('无尽挑战')
run.update(home)
click('安全撤离')
run.update({...home,state:3,lost:0})
click('重新开始')
assert.equal(run.level,1)
select('黄金罐头')
assert.deepEqual(calls.pop(),[0,1,4,0])
select('经典')
assert.deepEqual(calls.pop(),[0,1])
console.log('PASS: all challenge menus, difficulty, cancel, restart and bank eligibility')
