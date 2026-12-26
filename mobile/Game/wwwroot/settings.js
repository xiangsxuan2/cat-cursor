// First 31 keys correspond to Run.cs / On(bit). Preserve order across releases.
const keys = 'endless goal cards alert layout again smart dog camera dual special rules active evolution curse owner talent load stamina clock boxes cups mint water cucumber laser yarn robot sun noise faster best growth decor daily achievements album board sound'.split(' ')
const groups = [
  ['闯关', {
    endless:'无限闯关|关闭后，撤离即结束，可单独试玩指定关卡。',
    goal:'金额目标|关闭后，带回任一件食物即可。',
    again:'再偷一趟|回窝卸货。达标后可继续冒险，剩余食物加价 30%。',
    layout:'随机布局|打乱食物与杯子的位置。',
    clock:'45 秒倒计时',faster:'逐关缩时|需开启倒计时，最短 30 秒。',
    special:'每 5 关特殊挑战',rules:'随机关卡规则'
  }],
  ['巡逻与警报',{
    owner:'主人巡逻',smart:'智能巡逻与提速',alert:'警觉值',noise:'响声引敌',
    dog:'看门狗 · 第 4 关起',dual:'双人巡逻 · 第 5 关起|需开启主人巡逻。',
    camera:'摄像头 · 第 6 关起'
  }],
  ['猫咪能力',{
    talent:'品种天赋',load:'负重与减速',stamina:'体力消耗',
    active:'主动技能',cards:'过关三选一|连续闯关时生效。',
    curse:'代价卡|加入带有副作用的升级卡，需开启三选一。',
    evolution:'专属进化|连续闯关通过第 5 关后选择方向。'
  }],
  ['厨房互动',{
    boxes:'纸箱藏身',cups:'易碎杯子',mint:'猫薄荷加速',water:'积水减速',
    cucumber:'黄瓜惊跳',laser:'追激光点',yarn:'毛线球',robot:'扫地机器人',sun:'晒太阳'
  }],
  ['猫窝与记录',{
    best:'最高通关记录',growth:'永久加时（需倒计时）',decor:'猫窝装修',daily:'每日挑战',
    achievements:'成就',album:'食物图鉴',board:'本机排行榜',sound:'游戏音效'
  }]
]
const storageKey='midnight.switches.v1'
export function settings(){
  try{return {...preset('all'),...JSON.parse(localStorage.getItem(storageKey))}}catch{return preset('all')}
}
export function preset(mode){
  return Object.fromEntries(keys.map((key,i)=>[key,mode==='all'||mode==='classic'&&(i>=15&&i<=29||key==='sound')]))
}
export function bits(flags){
  return keys.slice(0,31).reduce((n,key,i)=>flags[key]?n|(1<<i):n,0)
}
export function choose(flags,panel,close,apply){
  panel.innerHTML=`<h2>玩法设置</h2><p>应用后重新开局。起始关卡大于 1 时仅供试玩，不计成绩或奖励。</p>
    <div class="presets"><button data-mode="all">全部开启</button><button data-mode="classic">恢复原版</button><button data-mode="none">全部关闭</button></div>
    <label class="row">起始关卡<input type="number" id="stage" value="1" min="1" max="999" inputmode="numeric"></label>
    <div id="groups"></div><div class="actions"><button id="cancel">取消</button><button class="gold" id="apply">应用并开局</button></div>`
  const inputs={}
  for(const [group,items] of groups){
    const section=document.createElement('details')
    section.innerHTML='<summary>'+group+'</summary>'
    section.open=group==='闯关'
    for(const [key,text] of Object.entries(items)){
      const label=document.createElement('label'), [title,desc]=text.split('|')
      label.className='row'
      label.innerHTML=`<span>${title}${desc?'<small>'+desc+'</small>':''}</span><input type="checkbox" role="switch">`
      inputs[key]=label.querySelector('input')
      inputs[key].checked=flags[key]
      section.append(label)
    }
    panel.querySelector('#groups').append(section)
  }
  for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{
    const model=preset(b.dataset.mode)
    for(const key of keys)inputs[key].checked=model[key]
    panel.querySelector('#stage').value=1
  }
  panel.querySelector('#cancel').onclick=close
  panel.querySelector('#apply').onclick=()=>{
    const next=Object.fromEntries(keys.map(k=>[k,inputs[k].checked]))
    const stage=Math.min(999,Math.max(1,Math.floor(+panel.querySelector('#stage').value)||1))
    try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{}
    apply(next,stage)
  }
}
