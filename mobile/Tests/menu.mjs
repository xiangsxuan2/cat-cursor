import assert from 'node:assert/strict'
import {bits,preset} from '../Game/wwwroot/settings.js'
import {drawCards,evolutions} from '../Game/wwwroot/perks.js'
import {saveLevel,getHome} from '../Game/wwwroot/home.js'

const all=preset('all'), off=preset('none')
assert.equal(bits(all),0x7fffffff)
assert.equal(bits(off),0)
assert.equal(bits(preset('classic')),0x3fff8000)
assert.equal(evolutions.length,8)
for(const pair of evolutions)assert.equal(pair.length,2)
for(const flags of [off,all,{...all,curse:false,active:false}]){
  let deck=0
  for(let i=0;i<36;i++){
    const choices=drawCards(deck,flags,true,()=>.5)
    assert.equal(new Set(choices.map(c=>c.id)).size,3)
    for(const c of choices){
      assert.ok(!(deck & (1<<c.id)))
      if(!flags.curse)assert.notEqual(c.rare,'契约')
      if(!flags.active)assert.ok(c.id<20||c.id>23)
    }
    if(choices[0].id<28)deck|=1<<choices[0].id
  }
}
const data=new Map()
globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
const round={level:5,breed:3,value:950,foods:[100,250,600],elapsed:8}
saveLevel(off,round)
assert.equal(data.size,0)
saveLevel(all,round)
const saved=JSON.parse([...data.values()][0])
assert.equal(getHome(all).best,5)
assert.equal(getHome(off).best,0)
assert.deepEqual(saved.album,[1,1,1])
assert.equal(saved.board.length,1)
assert.equal(getHome(all).daily,'今日已完成')
saveLevel({...off,best:true},{...round,level:7})
const next=JSON.parse([...data.values()][0])
assert.deepEqual(next,{...saved,best:7})
console.log('PASS: presets, rewards, deck exhaustion and isolated save tracks')
