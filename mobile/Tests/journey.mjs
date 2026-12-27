import assert from 'node:assert/strict'
import {Journey,perks,places,sets,collected} from '../Game/wwwroot/journey.js'

assert.equal(places.length,9)
assert.equal(perks.length,12)
assert.equal(new Set(perks.map(p=>p.name)).size,perks.length)
assert.deepEqual(sets.flatMap(s=>s.cards).sort((a,b)=>a-b),perks.map((_,i)=>i))
assert.ok(perks.every(p=>p.description))
const run=new Journey(0)
assert.equal(run.seed,0)
assert.equal(run.lives,9)
assert.equal(run.phase,'playing')
assert.equal(run.mask,0)
assert.equal(run.bank(),null)
assert.equal(run.retry(),false)
assert.equal(run.continueRun(),false)
assert.equal(run.choose(0),false)
for(const invalid of [NaN,Infinity,-1,0,1.5,Number.MAX_VALUE]){
  assert.equal(run.win(invalid,0,true),false)
}
assert.equal(run.amount,0)
assert.ok(run.win(100,1,false))
assert.equal(run.stageStars,1)
assert.ok(run.choose(run.offers[0]))
const firstPerk=run.mask
for(let i=8;i>=1;i--){
  assert.ok(run.lose())
  assert.equal(run.phase,'retry')
  assert.equal(run.lose(),false)
  assert.equal(run.win(600,0,true),false)
  assert.equal(run.bank(),null)
  assert.ok(run.retry())
  assert.equal(run.lives,i)
  assert.equal(run.stage,2)
  assert.equal(run.mask,firstPerk)
  assert.equal(run.amount,100)
  assert.equal(run.stars,1)
}
assert.ok(run.win(250,0,false))
assert.equal(run.reward,450)
assert.equal(run.stageStars,2)
assert.ok(run.choose(run.offers[1]))
assert.ok(run.lose())
assert.equal(run.phase,'failed')
assert.equal(run.lives,0)
assert.equal(run.amount,0)
assert.equal(run.stars,0)
assert.deepEqual(run.ratings,[])
assert.equal(run.mask,0)
assert.equal(run.bank(),null)
assert.equal(run.retry(),false)
assert.equal(run.lose(),false)
assert.equal(run.win(100,0,true),false)

for(const end of [3,6,9]){
  const trip=new Journey(7,124)
  const ratings=[]
  let amount=0, stars=0, mask=0
  for(let stage=1;stage<=end;stage++){
    assert.equal(trip.stage,stage)
    assert.equal(trip.phase,'playing')
    assert.equal(trip.seed,124)
    assert.equal(trip.reward,0)
    assert.deepEqual(trip.offers,[])
    const chases=stage%2
    const all=stage%3===0
    assert.ok(trip.win(100,chases,all))
    const reward=[100,120,150,200,300,500,800,1200,2000][stage-1]
    amount+=reward
    stars+=1+Number(!chases)+Number(all)
    ratings.push(1+Number(!chases)+Number(all))
    assert.equal(trip.reward,reward)
    assert.equal(trip.win(100,chases,all),false)
    assert.equal(trip.lose(),false)
    assert.equal(trip.amount,amount)
    assert.equal(trip.stars,stars)
    if(stage%3===0){
      assert.equal(trip.phase,stage===9?'finished':'checkpoint')
      assert.deepEqual(trip.offers,[])
      if(stage===end)break
      assert.ok(trip.continueRun())
    }
    assert.equal(trip.phase,'draft')
    assert.equal(trip.continueRun(),false)
    assert.equal(trip.bank(),null)
    assert.equal(trip.offers.length,3)
    assert.equal(new Set(trip.offers).size,3)
    const offered=new Set(trip.offers.map(id=>sets.find(s=>s.cards.includes(id))))
    const remaining=sets.filter(s=>collected(s,mask)<3)
    assert.equal(offered.size,Math.min(3,remaining.length))
    if(remaining.some(s=>collected(s,mask)===1))
      assert.ok([...offered].some(s=>collected(s,mask)===1))
    for(const id of trip.offers){
      assert.ok(Number.isInteger(id) && perks[id])
      assert.equal(mask & (1<<id),0)
    }
    const absent=perks.findIndex((_,id)=>!trip.offers.includes(id))
    assert.equal(trip.choose(absent),false)
    const selected=trip.offers[stage%3]
    assert.ok(trip.choose(selected))
    mask|=1<<selected
    assert.equal(trip.mask,mask)
    assert.equal(trip.choose(selected),false)
  }
  assert.deepEqual(trip.bank(),{stages:end,amount,breed:7,lives:9,stars,ratings})
  assert.equal(trip.phase,'banked')
  assert.equal(trip.bank(),null)
  assert.equal(trip.continueRun(),false)
  assert.equal(trip.lose(),false)
}
console.log('PASS: nine lives, retry, final life bonus, stars, perk drafts, checkpoints and single settlement')
