import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from './Game/wwwroot/run.js'

test('No time limit, upgrade freezes play and preserves overflow',()=>{
  const g=new Run(0)
  g.mode='play'
  g.x=180
  g.y=220
  for(let i=0;i<1500;i++)g.step(.04,null)
  assert.ok(g.time>45)
  assert.equal(g.mode,'play')
  for(const p of g.items.slice(0,5))g.hit(p,10)
  g.step(.02,null)
  assert.equal(g.mode,'choice')
  assert.equal(new Set(g.options).size,3)
  const time=g.time
  g.step(.04,null)
  assert.equal(g.time,time)
  const pick=g.options[0]
  g.choose(pick)
  assert.equal(g.level,2)
  assert.equal(g.xp,1)
  assert.equal(g.skills[pick],1)
  assert.equal(g.enemies.length,1)
})

test('Furniture returns away from player and chains stop after two hops',()=>{
  const g=new Run(3)
  g.mode='play'
  for(const p of g.items)p.hp=1
  g.hit(g.items[0],1)
  assert.equal(g.broken,6)
  for(let i=0;i<150;i++){
    if(g.mode==='choice')g.choose(g.options.find(i=>i!==2 && i!==4))
    g.step(.04,{x:320,y:520})
  }
  assert.ok(g.items[0].hp>0)
})

test('Six pursuers, protection after damage and final score retained',()=>{
  const g=new Run(0)
  g.mode='play'
  g.broken=260
  g.score=12345
  for(let i=0;i<6;i++)g.chase(.01)
  assert.equal(g.enemies.length,6)
  for(const e of g.enemies)Object.assign(e,{x:g.x,y:g.y,stun:0})
  g.chase(.01)
  assert.equal(g.hp,g.maxHP-1)
  g.hp=1
  g.shield=0
  g.chase(.01)
  assert.equal(g.mode,'over')
  assert.equal(g.score,12345)
})
