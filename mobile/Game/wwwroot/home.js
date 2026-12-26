// All progression lives on this browser and origin. Disabled tracks stay frozen.
const key = 'cat-kitchen.home.v1'
const cats = ['大橘','黑猫','狸花','奶牛','布偶','三花','短腿','暹罗']
const dishes = [
  [100,'小鱼干','🐟'], [250,'三文鱼','🍣'], [600,'黄金罐头','🥫']
]
const beds = [
  ['蜂蜜吐司',0,'#e58d61','#ffca87','#b66b50'],
  ['薄荷奶霜',6,'#398779','#b3f8cf','#36716a'],
  ['樱桃奶昔',12,'#df6384','#ffd2e1','#b44569'],
  ['星夜蓝莓',18,'#665398','#cfbbff','#494474']
]
const costs = [8,16,24]
const quests = [
  ['单关带回 2 件食物', r => r.foods.length >= 2],
  ['单关收益达到 500', r => r.value >= 500],
  ['带回黄金罐头', r => r.foods.includes(600)],
  ['30 秒内过关', r => r.elapsed <= 30],
  ['单关带回 2 种食物', r => new Set(r.foods).size >= 2],
  ['单关收益达到 350', r => r.value >= 350],
  ['单关带回 3 件食物', r => r.foods.length >= 3]
]
const badges = [
  ['初露猫爪','首次成功撤离', () => true],
  ['风一般的猫','10 秒内过关', r => r.elapsed <= 10],
  ['大丰收','单关收益达到 1,000', r => r.value >= 1000],
  ['满汉全席','一关带回全部 3 种食物', r => dishes.every(([v]) => r.foods.includes(v))],
  ['夜行高手','通过第 5 关', r => r.level >= 5],
  ['传奇大盗','通过第 10 关', r => r.level >= 10]
]
function today(){
  const d = new Date()
  const day = Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000
  const [goal,test] = quests[day % quests.length]
  return {day,goal,test}
}

const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
let temporary = null
function load(){
  if(temporary) return temporary
  let data
  try { data = JSON.parse(localStorage.getItem(key)) } catch { /* private browsing */ }
  const d = data || {}
  const owned = count(d.owned) | 1
  const bed = count(d.bed)
  return {
    best: count(d.best), fish: count(d.fish), day: count(d.day),
    bonus: Math.min(costs.length,count(d.bonus)), owned,
    bed: bed < beds.length && (owned & 1<<bed) ? bed : 0,
    badges: count(d.badges), album: dishes.map((_,i) => count(d.album?.[i])),
    board: Array.isArray(d.board) ? d.board.slice(0,10).filter(row =>
      row && ['level','breed','value','tenths'].every(k => Number.isSafeInteger(row[k]) && row[k]>=0)
      && row.breed < cats.length) : []
  }
}
function store(d){
  try {
    localStorage.setItem(key,JSON.stringify(d))
    temporary = null
  } catch { temporary = d }
}
function dailyText(d){
  const {day,goal} = today()
  return d.day === day ? '今日已完成' : goal
}
export function getHome(flags){
  const d = load()
  return {
    best: flags.best ? d.best : 0,
    bonus: flags.growth ? d.bonus : 0,
    bed: beds[flags.decor ? d.bed : 0].slice(2),
    daily: flags.daily ? dailyText(d) : ''
  }
}

export function saveLevel(flags,round){
  if(!['growth','decor','daily','achievements','album','board','best'].some(k => flags[k])) return []
  const {level,breed,value,foods,elapsed} = round
  const d = load(), messages = []
  let reward = 1 + Math.floor(value / 250)
  if(flags.best && level > d.best){
    d.best = level
    messages.push('新纪录 · 通过第 ' + level + ' 关')
  }
  if(flags.board){
    d.board.push({level,breed,value,tenths:Math.round(elapsed*10)})
    d.board.sort((a,b) => b.value-a.value || b.level-a.level || a.tenths-b.tenths)
    d.board = d.board.slice(0,10)
  }
  if(flags.album){
    dishes.forEach(([v,name],i) => {
      const found = foods.filter(n => n === v).length
      if(found && !d.album[i]) messages.push('图鉴 · ' + name)
      d.album[i] += found
    })
  }
  if(flags.achievements){
    badges.forEach(([name,,test],i) => {
      if((d.badges & 1<<i) || !test(round)) return
      d.badges |= 1<<i
      reward += 3
      messages.push('成就 · ' + name)
    })
  }
  if(flags.daily){
    const {day,test} = today()
    if(d.day !== day && test(round)){
      d.day = day
      reward += 5
      messages.push('今日挑战完成')
    }
  }
  if(flags.growth || flags.decor){
    d.fish += reward
    messages.push('鱼干 +' + reward)
  }
  store(d)
  if(temporary) messages.push('无法存档，仅本页有效')
  return messages
}

function cushion(i){
  const [,,edge,rim,seat] = beds[i]
  return `<span class="cushion" aria-hidden="true" style="--edge:${edge};--rim:${rim};--seat:${seat}"></span>`
}
function market(flags,d){
  let html = ''
  if(flags.growth){
    const price = costs[d.bonus]
    html += `<h3>永久成长</h3><div class="home-line">
      <div>沙漏 · ${d.bonus} / ${costs.length}<small>每关时间 +${d.bonus} 秒</small></div>
      <button data-buy="time" ${!price || d.fish < price ? 'disabled' : ''}>
        ${price ? price+' 鱼干加 1 秒' : '已满级'}</button></div>`
  }
  if(flags.decor){
    html += '<h3>猫窝装修</h3><div class="home-beds">' + beds.map(([name,price],i) => {
      const owned = d.owned & 1<<i
      return `<button data-buy="${i}" aria-pressed="${d.bed === i}" ${!owned && d.fish < price ? 'disabled' : ''}>
        ${cushion(i)}${name}<small>${d.bed === i ? '正在使用' : owned ? '换上' : price+' 鱼干解锁'}</small></button>`
    }).join('') + '</div>'
  }
  return html + `<p>过关得 1 鱼干，每满 250 收益再得 1。
    ${flags.daily ? '每日挑战奖励 5。' : ''}${flags.achievements ? '新成就各奖 3。' : ''}</p>`
}
function collection(flags,d){
  let html = ''
  if(flags.album){
    html += '<h3>食物图鉴 · 已带回</h3><div class="home-food">' + dishes.map(([,name,icon],i) =>
      `<div><strong>${d.album[i] ? icon : '？'}</strong>${name}<small>${d.album[i]} 件</small></div>`
    ).join('') + '</div>'
  }
  if(flags.achievements){
    html += '<h3>夜行成就</h3>' + badges.map(([name,goal],i) =>
      `<div class="home-line">${name}<small>${d.badges & 1<<i ? '★ 已达成' : goal}</small></div>`
    ).join('')
  }
  return html
}
function ranking(flags,d){
  return '<h3>单关收益榜 · 本机前十</h3>' + (d.board.length ?
    d.board.map(({breed,value,level,tenths},i) => `<div class="home-line">
      <span>${i+1}　${cats[breed]}</span><small>第 ${level} 关 · ${(tenths/10).toFixed(1)} 秒</small>
      <strong>${value}</strong></div>`).join('') +
    '<p>所有玩法共用此榜。收益相同，关卡高者优先，再比较用时。</p>' :
    '<p>还没有记录，带食物回窝并成功撤离即可上榜。</p>')
}

export function openHome(flags,onChange){
  const dialog = document.createElement('dialog')
  dialog.id = 'cat-home'
  dialog.setAttribute('aria-label','我的猫窝')
  const pages = []
  if(flags.growth || flags.decor) pages.push(['商店',market])
  if(flags.album || flags.achievements) pages.push(['收藏',collection])
  if(flags.board) pages.push(['排行',ranking])
  let tab = 0
  function render(){
    const d = load()
    dialog.innerHTML = `<div class="home-bar"><strong>我的猫窝</strong>
      ${flags.growth || flags.decor ? '<span>鱼干 '+d.fish+'</span>' : ''}
      <button data-close>返回</button></div>
      <div class="home-scroll">
      ${flags.best ? '<div class="home-line">最高通关<strong>'+d.best+' 关</strong></div>' : ''}
      ${flags.daily ? '<div class="home-line">每日挑战<small>本地零点更新</small><strong>'+dailyText(d)+'</strong></div>' : ''}
      ${pages.length>1 ? '<div class="home-tabs">'+ pages.map(([name],i) =>
        `<button data-tab="${i}" aria-pressed="${i===tab}">${name}</button>`).join('')+'</div>' : ''}
      ${pages.length ? pages[tab][1](flags,d) : ''}
      <p>${temporary ? '浏览器阻止了存档，刷新后本次进度会丢失。' : '存档保存在当前浏览器，切换设备或网址不会同步。'}</p>
      </div>`
  }
  dialog.onclick = e => {
    const button = e.target.closest('button')
    if(!button) return
    if(button.hasAttribute('data-close')) return dialog.close()
    const {buy,tab:next} = button.dataset
    if(next !== undefined){
      tab = Number(next)
      render()
      dialog.querySelector('[data-tab][aria-pressed="true"]').focus()
      return
    }
    const d = load()
    if(buy === 'time'){
      const price = costs[d.bonus]
      if(!flags.growth || !price || price > d.fish) return
      d.fish -= price
      d.bonus++
    }else{
      const i = Number(buy)
      if(!flags.decor || !beds[i]) return
      if(!(d.owned & 1<<i)){
        const price = beds[i][1]
        if(price > d.fish) return
        d.fish -= price
        d.owned |= 1<<i
      }
      d.bed = i
    }
    store(d)
    const scroll = dialog.querySelector('.home-scroll').scrollTop
    render()
    dialog.querySelector('.home-scroll').scrollTop = scroll
  }
  dialog.onclose = () => { dialog.remove(); onChange() }
  document.body.append(dialog)
  render()
  dialog.showModal()
}
