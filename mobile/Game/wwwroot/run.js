export const breeds=[
  ['大橘','负重减速少 35%','#cd692a'],
  ['黑猫','主人的视野缩短 20%','#243b41'],
  ['狸花','移动快 12%','#705342'],
  ['奶牛','追光转向更灵敏','#29353b'],
  ['布偶','碰杯碰凳的响声范围小 35%','#a18975'],
  ['三花','伸爪能拿到更远的食物','#b25836'],
  ['短腿','离纸箱稍远也能藏身','#916044'],
  ['暹罗','碰杯碰凳的响声传得更远','#63504c']
]
const modes=[
  ['经典','带任意食物回窝即可撤离，也可以再偷一趟。'],
  ['限时','每关有 60 秒行动时间。带食物回窝撤离，超时失去本关收益。'],
  ['清空厨房','可以分多趟搬运。拿完全部食物并回窝才能撤离。'],
  ['完美潜行','主人看见你就算失败。可以制造声音引开主人。'],
  ['黄金罐头','至少带回一个黄金罐头才能撤离。'],
  ['无尽挑战','每关目标从 100 逐步增加到 600。被抓或重玩会结束整轮挑战。'],
  ['每日挑战','每天一张固定地图，带回至少 600 金币。可重复挑战当日最高分。']
]
const difficulties=['标准','轻松','困难']
const $=id=>document.getElementById(id)

function report(d,ready){
  const food=d.props.filter(b=>b.taken).length
  const cups=d.props.filter(b=>b.broken).length
  const home=d.state===2
  const title=home && ready && !d.chases?'从未被发现的传说':
    !home && d.lost>=600?'人为财死，猫为鱼亡':
    cups>=2?'厨房拆迁队':d.escapes>=2?'遛主人专家':
    !home && !food?'偷了个寂寞':!home && d.state===5?'只差一秒':
    !home?'嘴角还有鱼鳞':!ready?'搬运小能手':!d.more?'厨房清空大师':'满载而归'
  const rows=[['偷走食物',food+' 件'],['打碎杯子',cups+' 个'],['戏耍主人',d.escapes+' 次'],
    [home?'行动时间':'存活时间',Number(d.elapsed.toFixed(1))+' 秒'],[home?'窝内暂存':'损失金额',(home?d.deposit:d.lost)+' 金币']]
  return '<section class="report"><canvas id="portrait" width="240" height="192"></canvas>'+
    '<h3>本次作案报告</h3><strong>🏅 '+title+'</strong><dl>'+
    rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></section>'
}
export function campaign(Game,picker,release){
  const panel=$('panel')
  let level=1,total=0,mode=0,difficulty=0,layout=1,quota=0,objective=''
  const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
  let day=today()
  function restart(){
    level=1
    total=0
    day=today()
    begin()
  }
  function close(){panel.close()}
  function show(title,desc,buttons,cancel,details=''){
    release()
    panel.innerHTML='<h2>'+title+'</h2>'+details+'<p>'+desc+'</p><div class="actions"></div>'
    for(const [text,act] of buttons){
      const button=document.createElement('button')
      button.textContent=text
      button.onclick=()=>{close();act()}
      panel.querySelector('.actions').append(button)
    }
    panel.oncancel=e=>{e.preventDefault();if(cancel)close()}
    panel.showModal()
  }
  function begin(){
    release()
    picker.disabled=false
    $('trait').textContent=breeds[picker.selectedIndex][1]
    if(mode===6 && day!==today()){day=today();total=0}
    if(!mode && !difficulty){
      Game.Begin(picker.selectedIndex,level)
      layout=level
      quota=0
    }else{
      layout=Game.BeginChallenge(picker.selectedIndex,level,mode,difficulty,day)
      quota=Game.Quota()
    }
    $('mode').textContent=mode?modes[mode][0]:difficulty?difficulties[difficulty]:'模式'
  }
  function bank(d){
    Game.Decide(false)
    if(mode===6){
      total=Math.max(total,d.deposit)
      begin()
      show('今日挑战完成','本次 '+d.deposit+' 金币 · 本页今日最佳 '+total,[['再玩一次',()=>{}],['换模式',choose]],true)
      return
    }
    total+=d.deposit
    level++
    begin()
  }
  function choose(){
    let next=mode,rank=difficulty
    show('选择玩法','开始新局会清空当前进度与已存金币。',[
      ['取消',()=>{}],
      ['开始新局',()=>{mode=next;difficulty=rank;restart()}]
    ],true)
    const list=document.createElement('div')
    panel.querySelector('.actions').before(list)
    function options(title,names,selected,change,style){
      const heading=document.createElement('h3')
      heading.textContent=title
      const group=document.createElement('div')
      group.className='options '+style
      list.append(heading,group)
      const buttons=names.map((name,i)=>{
        const b=document.createElement('button')
        b.textContent=name
        b.setAttribute('aria-pressed',i===selected)
        b.onclick=()=>{
          buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
          change(i)
        }
        group.append(b)
        return b
      })
    }
    const goal=document.createElement('p')
    goal.id='goal'
    goal.textContent=modes[next][1]
    options('游戏目标',modes.map(m=>m[0]),next,i=>{next=i;goal.textContent=modes[i][1]},'modes')
    list.append(goal)
    options('主人难度',difficulties,rank,i=>rank=i,'')
  }
  $('mode').onclick=choose
  $('help').onclick=()=>show('午夜厨房',
    modes[mode][0]+' · '+difficulties[difficulty]+'<br>'+modes[mode][1]+'<br><br>按住拖动激光红点，猫咪会追着光跑。松手停下。把光点停在食物上，或靠近后松手拾取。<br><br>避开扇形视野，绕到家具背后甩开主人。纸箱旁松手藏身，再亮起光点就会出来。碰碎杯子或碰到凳子会引来附近的主人。<br><br>拿得越多跑得越慢。回窝可卸货再偷，达到目标后可撤离。失手会丢失本关收益。<br><br>甩开所有主人半秒或逃回窝，算戏耍一次。整关没被看见就能在撤离时获得「从未被发现的传说」。', [['继续',()=>{}]],true)
  $('reset').onclick=()=>mode===5
    ?show('结束本轮？','重玩会清空本轮金币并回到第一关。',[['取消',()=>{}],['重新开始',restart]],true)
    :show('重玩本关？','清空本关收益，已撤离的金币保留。',
    [['取消',()=>{}],['重玩',begin]],true)
  picker.onchange=begin
  begin()
  return {
    get level(){return layout},
    get objective(){return objective},
    get paused(){return panel.open},
    update(d){
      picker.disabled=d.state!==0
      $('score').textContent='本关 '+(d.value+d.deposit)
      $('bank').textContent=(mode===6?'最佳 ':'已存 ')+total
      const target=mode===1?'剩余 '+Math.ceil(Game.Seconds())+' 秒':quota?'目标 '+quota+' 金币':
        mode===2?'搬空厨房':mode===3?'不能被看见':mode===4?'带回黄金罐头':'带一件回窝'
      objective=mode||difficulty?modes[mode][0]+' · '+difficulties[difficulty]+' · '+target:''
      if(d.state===2){
        const choices=[]
        if(d.more)choices.push(['再偷一趟',()=>Game.Decide(true)])
        const ready=!mode || Game.CanBank()
        if(ready)choices.push(['安全撤离',()=>bank(d)])
        if(!ready){
          const todo=mode===2?'还有食物没拿完':mode===4?'还需要带回黄金罐头':'还差 '+(quota-d.deposit)+' 金币'
          show('已暂存 '+d.deposit+' 金币',todo+'，再出发一趟。',choices,false,report(d,false))
          return
        }
        show('带回 '+d.deposit+' 金币',d.more?'卸货再出发，至少再带一件回来。被抓会丢掉本关全部收益。':'厨房搬空了！撤离后进入下一关。',choices,false,report(d,true))
      }
      if(d.state===3 && mode===5){
        show('本轮结束','通过 '+(level-1)+' 关，已撤离 '+total+' 金币。',[['重新开始',restart]],false,report(d,false))
        return
      }
      if(d.state===3||d.state===5||d.state===6)show(d.state===5?'时间到了':d.state===6?'被发现了！':'被抓住了！',(mode===6?'本页今日最佳 ':'已存 ')+total+' 金币。',[['再试一次',begin]],false,report(d,false))
    }
  }
}
