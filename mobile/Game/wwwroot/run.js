import {bits, choose, settings} from './settings.js'
import {cards, drawCards, evolutions, skillInfo} from './perks.js'
import {guardInfo} from './guards.js'
import {getHome, openHome, saveLevel} from './home.js'

const $=id=>document.getElementById(id)
const panel=$('panel')
export let flags=settings(), level=1, home=getHome(flags), evolution=0
let first=1, deck=0, total=0

export function campaign(Game,picker,breeds,release,clearSounds){
  let current, paused=false
  const close=()=>{
    panel.close()
    paused=false
  }
  function show(html,buttons=[],cancel=null){
    release()
    paused=true
    panel.innerHTML=html
    const actions=document.createElement('div')
    actions.className='actions'
    buttons.forEach(([title,click],i)=>{
      const b=document.createElement('button')
      if(i===buttons.length-1)b.className='gold'
      b.textContent=title
      b.onclick=click
      actions.append(b)
    })
    panel.append(actions)
    panel.oncancel=e=>{e.preventDefault();cancel?.()}
    panel.scrollTop=0
    if(!panel.open)panel.showModal()
  }
  function begin(){
    close()
    release()
    clearSounds()
    current=null
    home=getHome(flags)
    const breed=picker.selectedIndex
    const path=evolutions[breed][evolution-1]
    $('trait').textContent=path?path.name+' · '+path.desc:flags.talent?breeds[breed][1]:'天赋关闭 · 所有猫咪基础属性相同'
    $('skill').hidden=!flags.active
    $('home').hidden=!['growth','decor','daily','achievements','album','board','best'].some(k=>flags[k])
    Game.Begin(breed,level,bits(flags),deck,evolution,home.bonus)
  }
  function reset(){
    total=deck=evolution=0
    level=first
    begin()
  }
  function select(title,desc,list,accept){
    show(`<h2>${title}</h2><p>${desc}</p>`+list.map(c=>
      `<button class="card"><em>${c.rare||'专属'}</em>${c.name}<small>${c.desc}</small></button>`).join(''),
      [['跳过',()=>accept(null)]])
    panel.querySelectorAll('.card').forEach((el,i)=>el.onclick=()=>accept(list[i]))
  }
  function advance(){
    const next=()=>{level++;begin()}
    function evolve(){
      if(!flags.evolution||level<5||evolution)return next()
      const pair=evolutions[picker.selectedIndex]
      select(breeds[picker.selectedIndex][0]+' · 进化','选择本轮的专属方向。已关闭的玩法不会被重新开启。',pair,c=>{
        if(c)evolution=pair.indexOf(c)+1
        next()
      })
    }
    deck&=(1<<28)-1
    if(!flags.cards)return evolve()
    select('选一张升级卡','下一关生效，持续到本轮结束。临时卡仅持续一关。',
      drawCards(deck,flags,!!current[74]),c=>{
        if(c)deck|=1<<c.id
        evolve()
      })
  }
  function bank(){
    const d=current, value=d[30]
    total+=value
    const foods=d.slice(54,59).filter((_,i)=>d[4]&(1<<i))
    const notes=first>1?['指定关卡试玩，不写入成绩或奖励']:saveLevel(flags,{level,breed:picker.selectedIndex,value,foods,elapsed:d[2],total})
    const actions=[['重新开始',reset]]
    if(flags.endless)actions.push(['继续闯关',advance])
    show(`<h2>安全撤离　+${value}</h2><p>第 ${level} 关 · ${foods.length} 件食物 · 本轮累计 ${total}</p>`+
      (notes.length?`<div class="prize">${notes.join('<br>')}</div>`:''),actions)
  }
  function end(d){
    if(d[3]===3){
      const timedOut=d[64]&&d[2]>=d[64]
      show(`<h2>${timedOut?'天亮了':'被抓住了'}！</h2><p>第 ${level} 关失去 ${d[30]}，此前已带回 ${total}。<br>本轮升级与进化已重置。</p>`,[['再来一局',reset]])
    }else if(flags.again&&d[4]!==31){
      const remaining=d.slice(68,73).reduce((sum,n,i)=>sum+(d[4]&(1<<i)?0:n),0)
      show(`<h2>已带回 ${d[30]} 金币</h2><p>厨房还剩价值 ${remaining} 的食物。${d[64]?'剩余 '+Math.ceil(d[64]-d[2])+' 秒。':''}</p>
        <p>再偷会卸下负重${flags.alert?'，警觉 +20':''}。剩余食物享受 30% 加价（不叠加），失手将丢掉本关全部收益。</p>`,
        [['再偷一趟',()=>{Game.ReturnForMore();close()}],['安全撤离',bank]])
    }else bank()
  }
  $('settings').onclick=()=>{
    show('',[],close)
    choose(flags,panel,close,(next,stage)=>{
      flags=next
      first=stage
      reset()
    })
  }
  $('deck').onclick=()=>{
    if(!current)return
    const held=cards.filter(c=>deck&(1<<c.id))
    if(evolution)held.unshift(evolutions[picker.selectedIndex][evolution-1])
    const g=current.slice(73,90)
    show(`<h2>第 ${level} 关 · 背包</h2><p>${guardInfo(g)||'午夜厨房'}<br>
      拖动带猫去取食物，${current[63]?'凑够 '+current[63]+' 金币':'至少带一件'}后回窝。${flags.again?'未达标回窝可卸货。':'装不下且未达标时，回窝放回所有食物。'}
      ${flags.active?skillInfo(current.slice(90)).tip+'。':''}</p>
      <p>本轮已带回 ${total} · 剩余复活 ${current[94]} 次</p>`+
      held.map(c=>`<div class="card">${c.name}<small>${c.desc}</small></div>`).join(''),
      [['继续游戏',close]],close)
  }
  $('reset').onclick=()=>{
    if(level===first&&!current?.[3])return reset()
    show('<h2>重新开始？</h2><p>本轮升级和当前厨房的收益将丢失。</p>',[['继续游戏',close],['重新开始',reset]],close)
  }
  $('home').onclick=()=>{
    release()
    paused=true
    openHome(flags,()=>{
      home=getHome(flags)
      Game.SetBonus(home.bonus)
      paused=false
    })
  }
  $('skill').onclick=()=>Game.Activate()
  picker.onchange=reset
  reset()
  return {
    get paused(){return paused},
    update(d){
      current=d
      picker.disabled=d[3]!==0||level!==first
      if(d[3]!==0)$('home').hidden=true
      const skill=skillInfo(d.slice(90,95))
      $('skill').disabled=d[3]!==1||skill.cooldown>0
      $('skill').textContent=skill.cooldown>0?Math.ceil(skill.cooldown)+' 秒':skill.name
      if(d[3]>=2)end(d)
    }
  }
}
