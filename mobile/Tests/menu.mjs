import assert from 'node:assert/strict'
import {gameOptions,preset,settings} from '../Game/wwwroot/settings.js'
import {drawCards,cards,nextDeck} from '../Game/wwwroot/perks.js'
import {saveLevel,getHome} from '../Game/wwwroot/home.js'

const all=preset('all'), off=preset('none')
assert.equal(gameOptions(off),'')
assert.ok(gameOptions(all).includes('camera'))
assert.deepEqual(new Set(gameOptions(preset('classic')).split(',')),
  new Set('owner talent load clock boxes cups mint water cucumber laser yarn robot sun noise'.split(' ')))
assert.equal(new Set(cards.map(c=>c.id)).size,cards.length)
assert.ok(!cards.some(c=>/体力|进化/.test(c.desc+c.name)))
assert.deepEqual(nextDeck(new Set(['Bag','Net','Feast','Wind'])),new Set(['Bag']))
for(const flags of [off,all,{...all,curse:false,active:false}]){
  let deck=new Set()
  for(let i=0;i<36;i++){
    const choices=drawCards(deck,flags,true,()=>.5)
    assert.equal(new Set(choices.map(c=>c.id)).size,3)
    for(const c of choices){
      assert.ok(!deck.has(c.id))
      if(!flags.curse)assert.notEqual(c.rare,'契约')
      if(!flags.active)assert.ok(!['Cloak','Freeze','Haste','Surge'].includes(c.id))
    }
    deck.add(choices[0].id)
    deck=nextDeck(deck)
  }
}
const data=new Map()
globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
data.set('midnight.switches.v1',JSON.stringify({stamina:true,evolution:true,load:false}))
assert.deepEqual(settings(),{...all,load:false})
data.clear()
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
