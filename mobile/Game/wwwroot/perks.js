// IDs match the Card enum in Perks.cs. A run owns each permanent perk at most once.
const pursuit = f => f.owner || f.dog
const guards = f => pursuit(f) || f.camera
const catalog = [
  ['猫咪肉垫', '普通', '声音传播半径与噪音警觉降低 40%', f => f.noise && (pursuit(f) || f.alert)],
  ['夜行者', '普通', '在厨房最上方的阴影带移动加快 30%'],
  ['屏住呼吸', '普通', '静止满 1 秒后，敌人探测半径减半，移动解除', guards],
  ['液体猫咪', '稀有', '能钻进小纸箱，进箱立刻回满体力', f => f.boxes],
  ['疯狂跑酷', '普通', '移动速度 +15%'],
  ['长跑健将', '普通', '奔跑消耗的体力降低 40%', f => f.stamina],
  ['薄荷爱好者', '普通', '猫薄荷加速延长到 10 秒', f => f.mint],
  ['绝地逃生', '稀有', '被追捕时移动速度 +35%', pursuit],
  ['轻巧背包', '普通', '容量 +3，负重减速减轻 10%', f => f.load],
  ['强壮后腿', '普通', '负重减速减轻 30%', f => f.load],
  ['招财猫', '稀有', '食物价值 +25%'],
  ['长长的爪子', '普通', '拾取食物的距离增加约 35%'],
  ['拆家专家', '普通', '每撞倒一个杯子，额外赚 200', f => f.cups],
  ['九条命', '史诗', '每关多一次脱险，回满体力并隐身 3 秒', pursuit],
  ['时间管理', '普通', '每关时间 +5 秒', f => f.clock],
  ['完美伪装', '稀有', '每关首次偷到食物，立即隐身 2 秒', guards],
  ['抢跑', '普通', '每关前 5 秒移动速度 +35%'],
  ['纸箱忍者', '稀有', '离开纸箱时隐身 1.2 秒', f => f.boxes && guards(f)],
  ['边吃边跑', '普通', '每次拾取食物都回满体力', f => f.stamina],
  ['弹射起步', '普通', '静止满 1 秒再起跑，加速 35% 持续 1.5 秒'],
  ['幽灵步', '史诗', '发动冲刺时额外隐身 2 秒', f => f.active && guards(f)],
  ['定身术', '史诗', '发动冲刺时敌人暂停 2 秒', f => f.active && guards(f)],
  ['蓄势待发', '稀有', '冲刺冷却缩短到 6 秒', f => f.active],
  ['疾风', '稀有', '冲刺的加速时间延长到 4 秒', f => f.active],
  ['重装上阵', '契约', '容量 +6，负重减速减半，但移速 −15%', f => f.load],
  ['疯猫模式', '契约', '移速 +25%，敌人探测半径 +25%', guards],
  ['时间交易', '契约', '每关时间 +10 秒，敌人探测半径 +20%', f => f.clock && guards(f)],
  ['贪婪之心', '契约', '食物价值 +50%，但移速 −20%'],
  ['顺风', '临时', '仅下一关，移动速度 +25%'],
  ['盛宴', '临时', '仅下一关，食物价值 +35%'],
  ['捞鱼网', '临时', '仅下一关，拾取距离增加约 47%']
]

export const cards = catalog.map(([name, rare, desc], id) => ({id, name, rare, desc}))

export function drawCards(perks, flags, special, random = Math.random) {
  const pool = cards.slice(0, 28).filter(({id, rare}) =>
    !(perks & (1 << id)) && (rare !== '契约' || flags.curse) &&
    (!catalog[id][3] || catalog[id][3](flags)))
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
  if (pool.length + choices.length < 3) pool.push(...cards.slice(28))
  while (choices.length < 3) take(pool)
  return choices
}

export const evolutions = [
  [['吞噬一切', '食物价值 +25%，负重减速减半'], ['重型坦克', '容量 +5，移动速度 +20%']],
  [['夜行幽灵', '每关开始时隐身 4 秒，移速 +10%'], ['暗影猎手', '敌人探测半径 −25%，移速 +10%']],
  [['闪电跑酷', '移动速度 +30%'], ['无限体力', '奔跑不消耗体力，移速 +15%']],
  [['拆家大师', '食物价值 +15%，撞杯额外赚 300'], ['混乱之王', '移速 +10%，撞杯时敌人暂停 3 秒']],
  [['不死猫咪', '移速 +10%，每关多一次脱险并隐身 3 秒'], ['魅惑主人', '食物价值 +15%，每偷一件敌人暂停 1 秒']],
  [['黄金猎手', '食物价值 +40%'], ['寻宝快递', '容量 +4，移动速度 +20%']],
  [['地道大师', '能钻小纸箱，拾取距离增加约 41%'], ['遁形高手', '移速 +15%，离开纸箱隐身 2 秒']],
  [['声东击西', '移速 +15%，天赋叫声再加速 50% 持续 2 秒'], ['催眠大师', '拾取距离增加约 29%，天赋叫声让敌人暂停 1.5 秒']]
].map(pair => pair.map(([name, desc]) => ({name, desc})))

export function skillInfo([mode, cooldown]) {
  const name = ['关闭', '冲刺', '隐身冲刺', '定身冲刺', '幻影冲刺'][mode]
  let tip = mode ? '冲刺加速 50%' : '主动技能已关闭'
  if (mode === 2 || mode === 4) tip += '，隐身 2 秒'
  if (mode >= 3) tip += '，敌人暂停 2 秒'
  return {name, cooldown, tip}
}
