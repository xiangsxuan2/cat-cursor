import assert from 'node:assert/strict'
import {campaign,breeds,detour} from '../Game/wwwroot/run.js'
import {laserAim} from '../Game/wwwroot/laser.js'

const frame={house:{room:0,count:2},props:[{art:0,x:149,y:297,r:12},{art:7,x:248,y:261,r:13}]}
assert.deepEqual(laserAim(341,385,true,frame),{x:337,y:385})
assert.deepEqual(laserAim(148,302,true,frame),{x:149,y:297})
assert.deepEqual(laserAim(248,261,true,frame),{x:248,y:261})
assert.deepEqual(laserAim(191,506,true,frame),{x:180,y:496})
frame.house.room=1
assert.deepEqual(laserAim(19,385,true,frame),{x:23,y:385})
assert.deepEqual(laserAim(191,506,true,frame),{x:151,y:468.2})
assert.deepEqual(laserAim(136,427,false,frame),{x:136,y:427})
assert.deepEqual(laserAim(149,297,true,{}),{x:109,y:239})
frame.house.target=0
assert.deepEqual(laserAim(132,320,true,frame),{x:149,y:297})
assert.deepEqual(laserAim(132,320,false,frame),{x:132,y:320})
for(const [art,x,y] of [[7,248,261],[8,78,270],[9,65,210]]){
  const props=[{art,x,y,r:13}]
  assert.deepEqual(laserAim(x,y+25,true,{house:frame.house,props}),{x,y})
}
const classic={house:null,props:[{art:0,x:82,y:411,r:12}]}
assert.deepEqual(laserAim(82,411,true,classic),{x:82,y:411})
assert.deepEqual(laserAim(82,439,true,classic),{x:82,y:411})
assert.deepEqual(laserAim(180,500,true,classic),{x:180,y:496})
classic.props[0].taken=true
assert.deepEqual(laserAim(82,439,true,classic),{x:42,y:381})

const saved=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}})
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
const run=campaign(game,picker,()=>{},0)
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
get('pause').onclick()
click('重玩')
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
  get('pause').onclick()
  click('切换玩法')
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

game.BeginAdventure=(...args)=>calls.push(args)
const adventure=campaign(game,picker,()=>{})
assert.deepEqual(calls.pop(),[0,1,0,0,0,9])
adventure.update({...home,state:3,lost:100})
click('再试一次')
assert.deepEqual(calls.pop(),[0,1,0,0,0,8])
function complete(end){
  for(let i=1;i<=end;i++){
    assert.equal(adventure.level,i)
    adventure.update({...home,more:false,house:{taken:1,broken:0}})
    if(i===end)break
    if(i%3===0)click('继续冒险')
    assert.equal(panel.buttons.length,3)
    if(i===1)assert.ok(panel.buttons.every(b=>b.buttons[0].textContent.endsWith('1/2')))
    if(i===2)assert.ok(panel.buttons.some(b=>b['data-pair']==='true' && b.buttons[0].textContent.includes('选后激活')))
    panel.buttons[0].onclick()
    assert.equal(calls.pop()[1],i+1)
  }
}
complete(3)
click('安全撤离')
click('新一轮')
assert.equal(JSON.parse(saved.get('kitchen.home.v1')).total,370)
complete(9)
assert.match(panel.innerHTML,/已解锁随机冒险/)
click('新一轮')
select('随机冒险')
assert.ok(adventure.trip.seed>0)
assert.ok(detour({stage:2,seed:0}).includes('下方'))
assert.ok(detour({stage:3,seed:0}).includes('右墙'))
assert.equal(detour({stage:3,seed:39}),'')
const seed=adventure.trip.seed
for(let i=8;i>=0;i--){
  adventure.update({...home,state:3,lost:0})
  assert.equal(adventure.trip.lives,i)
  if(i>0){
    click('再试一次')
    assert.equal(adventure.trip.seed,seed)
  }else click('重新出发')
}
assert.equal(adventure.trip.lives,9)
assert.equal(JSON.parse(saved.get('kitchen.home.v1')).shelf.length,3)
console.log('PASS: adventure default, drafts, cash-out, full game, unlock, stable retry, lost lives')
