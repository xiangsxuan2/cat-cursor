// Stable names match Card in Perks.cs. A run owns each permanent perk at most once.
const pursuit = f => f.owner || f.dog
const guards = f => pursuit(f) || f.camera
const catalog = [
  ['Pads', '猫咪肉垫', '普通', '声音传播半径与噪音警觉降低 40%', f => f.noise && (pursuit(f) || f.alert)],
  ['Night', '夜行者', '普通', '在厨房最上方的阴影带移动加快 30%'],
  ['Still', '屏住呼吸', '普通', '静止满 1 秒后，敌人探测半径减半，移动解除', guards],
  ['Liquid', '液体猫咪', '稀有', '能钻进小纸箱', f => f.boxes],
  ['Runner', '疯狂跑酷', '普通', '移动速度 +15%'],
  ['Mint', '薄荷爱好者', '普通', '猫薄荷加速延长到 10 秒', f => f.mint],
  ['Escape', '绝地逃生', '稀有', '被追捕时移动速度 +35%', pursuit],
  ['Bag', '轻巧背包', '普通', '容量 +3，负重减速减轻 10%', f => f.load],
  ['Legs', '强壮后腿', '普通', '负重减速减轻 30%', f => f.load],
  ['Fortune', '招财猫', '稀有', '食物价值 +25%'],
  ['Paws', '长长的爪子', '普通', '拾取食物的距离增加约 35%'],
  ['Demolition', '拆家专家', '普通', '每撞倒一个杯子，额外赚 200', f => f.cups],
  ['Life', '九条命', '史诗', '每关多一次脱险，隐身 3 秒', pursuit],
  ['Time', '时间管理', '普通', '每关时间 +5 秒', f => f.clock],
  ['Vanish', '完美伪装', '稀有', '每关首次偷到食物，立即隐身 2 秒', guards],
  ['Start', '抢跑', '普通', '每关前 5 秒移动速度 +35%'],
  ['Box', '纸箱忍者', '稀有', '离开纸箱时隐身 1.2 秒', f => f.boxes && guards(f)],
  ['Spring', '弹射起步', '普通', '静止满 1 秒再起跑，加速 35% 持续 1.5 秒'],
  ['Cloak', '幽灵步', '史诗', '发动冲刺时额外隐身 2 秒', f => f.active && guards(f)],
  ['Freeze', '定身术', '史诗', '发动冲刺时敌人暂停 2 秒', f => f.active && guards(f)],
  ['Haste', '蓄势待发', '稀有', '冲刺冷却缩短到 6 秒', f => f.active],
  ['Surge', '疾风', '稀有', '冲刺的加速时间延长到 4 秒', f => f.active],
  ['Heavy', '重装上阵', '契约', '容量 +6，负重减速减半，但移速 −15%', f => f.load],
  ['Mad', '疯猫模式', '契约', '移速 +25%，敌人探测半径 +25%', guards],
  ['Overtime', '时间交易', '契约', '每关时间 +10 秒，敌人探测半径 +20%', f => f.clock && guards(f)],
  ['Greed', '贪婪之心', '契约', '食物价值 +50%，但移速 −20%'],
  ['Wind', '顺风', '临时', '仅下一关，移动速度 +25%'],
  ['Feast', '盛宴', '临时', '仅下一关，食物价值 +35%'],
  ['Net', '捞鱼网', '临时', '仅下一关，拾取距离增加约 47%']
]

export const cards = catalog.map(([id, name, rare, desc, enabled]) => ({id, name, rare, desc, enabled}))
const temporary = cards.filter(c => c.rare === '临时')
const permanent = cards.filter(c => c.rare !== '临时')

export function nextDeck(deck) {
  return new Set(permanent.filter(c => deck.has(c.id)).map(c => c.id))
}

export function drawCards(deck, flags, special, random = Math.random) {
  const pool = permanent.filter(c => !deck.has(c.id) && (c.rare !== '契约' || flags.curse) &&
    (!c.enabled || c.enabled(flags)))
  const choices = []
  const take = list => {
    const card = list[Math.floor(random() * list.length)]
    choices.push(card)
    pool.splice(pool.indexOf(card), 1)
  }
  if (special) {
    const premium = pool.filter(c => c.rare === '稀有' || c.rare === '史诗')
    if (premium.length) take(premium)
  }
  if (pool.length + choices.length < 3) pool.push(...temporary)
  while (choices.length < 3) take(pool)
  return choices
}

export function skillInfo([mode, cooldown]) {
  const name = ['关闭', '冲刺', '隐身冲刺', '定身冲刺', '幻影冲刺'][mode]
  let tip = mode ? '冲刺加速 50%' : '主动技能已关闭'
  if (mode === 2 || mode === 4) tip += '，隐身 2 秒'
  if (mode >= 3) tip += '，敌人暂停 2 秒'
  return {name, cooldown, tip}
}
