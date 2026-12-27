import {createHome} from './home.js?v=moon1'
import {Journey,perks,places,sets,collected} from './journey.js?v=moon1'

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
const talents=[
  '能推凳子 · 负重减速少 35%',
  '熄灯时隐身 · 主人视距短 20%',
  '能翻过餐桌 · 移速快 12%',
  '撞翻凳子引开主人 · 转向灵敏',
  '每室首次被发现隐身 1.5 秒',
  '每室首次藏箱得 100 · 伸爪远',
  '能钻过凳子 · 藏箱距离更远',
  '照杯子能模仿响声 · 动静大'
]
const modes=[
  ['经典','带任意食物回窝即可撤离，也可以再偷一趟。'],
  ['限时','每关有 60 秒行动时间。带食物回窝撤离，超时失去本关收益。'],
  ['清空厨房','可以分多趟搬运。拿完全部食物并回窝才能撤离。'],
  ['完美潜行','主人看见你就算失败。可以制造声音引开主人。'],
  ['黄金罐头','至少带回一个黄金罐头才能撤离。'],
  ['无尽挑战','每关目标从 100 逐步增加到 600。被抓或重玩会结束整轮挑战。'],
  ['每日挑战','每天一张固定地图，带回至少 600 金币。可重复挑战当日最高分。'],
  ['九命冒险','带指定目标回窝，过关选能力。第 3、6 关可提前撤离，第 9 关通关。'],
  ['随机冒险','重新组合房间和巡逻路线。失手重试时保留当前地图。']
]
const difficulties=['标准','轻松','困难']
const $=id=>document.getElementById(id)
function display(id,text){
  const el=$(id)
  if(el.textContent!==text)el.textContent=text
}

// Specific directions only apply to the authored layouts. The alternate
// adventure can mirror both the patrol and the furniture.
export function detour(trip){
  if(trip.seed)return ''
  if(trip.stage===2)return '沿内室下边走到鱼的正下方，再向上拿鱼'
  if(trip.stage===3)return '在内室关灯，沿右墙绕过纸箱，再去拿金罐'
  return ''
}

function report(d,ready){
  const food=d.house?.taken ?? d.props.filter(b=>b.taken).length
  const cups=d.house?.broken ?? d.props.filter(b=>b.broken).length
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
export function campaign(Game,picker,release,initialMode=7){
  const panel=$('panel')
  const home=createHome(breeds)
  let level=1,total=0,mode=initialMode,difficulty=0,layout=1,quota=0,objective=''
  let trip=null
  const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
  let day=today()
  function restart(){
    level=1
    total=0
    trip=mode>=7?new Journey(picker.selectedIndex,mode===8?1+Math.floor(Math.random()*2147483646):0):null
    day=today()
    begin()
  }
  function close(){panel.close()}
  function show(title,desc,buttons,cancel,details='',style=''){
    release()
    panel.innerHTML='<h2>'+title+'</h2>'+details+'<p>'+desc+'</p><div class="actions '+style+'"></div>'
    for(const [text,act,sub,set] of buttons){
      const button=document.createElement('button')
      button.textContent=text
      if(set){
        const count=collected(set,trip.mask)
        const tag=document.createElement('span')
        tag.className='set-tag'
        tag.textContent=set.name+' · '+['1/2','选后激活','已激活'][count]
        button.append(tag)
        button.setAttribute('data-set',sets.indexOf(set))
        if(count===1)button.setAttribute('data-pair','true')
      }
      if(sub){
        const note=document.createElement('small')
        note.textContent=sub
        button.append(note)
      }
      if(set && collected(set,trip.mask)<2){
        const bonus=document.createElement('small')
        bonus.className='bonus'
        bonus.textContent=(collected(set,trip.mask)?'额外获得':'凑齐两项')+' · '+set.bonus
        button.append(bonus)
      }
      button.onclick=()=>{close();act()}
      panel.querySelector('.actions').append(button)
    }
    panel.oncancel=e=>{e.preventDefault();if(cancel)close()}
    panel.showModal()
    panel.scrollTop=0
  }
  function begin(){
    release()
    $('bank').setAttribute('data-lives',!!trip)
    picker.disabled=!!trip && (trip.stage>1 || trip.lives<9)
    $('trait').textContent=trip?talents[trip.breed]:breeds[picker.selectedIndex][1]
    objective=''
    if(trip){
      layout=trip.stage
      Game.BeginAdventure(trip.breed,trip.stage,difficulty,trip.seed,trip.mask,trip.lives)
      return
    }
    if(mode===6 && day!==today()){day=today();total=0}
    if(!mode && !difficulty){
      Game.Begin(picker.selectedIndex,level)
      layout=level
      quota=0
    }else{
      layout=Game.BeginChallenge(picker.selectedIndex,level,mode,difficulty,day)
      quota=Game.Quota()
    }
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
    show('选择玩法','开始新局会放弃本轮收益，家园收藏保留。',[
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
    const ids=home.cleared?[7,8,0,1,2,3,4,5,6]:[7,0,1,2,3,4,5,6]
    options('游戏目标',ids.map(i=>modes[i][0]),ids.indexOf(next),i=>{
      next=ids[i]
      goal.textContent=modes[next][1]
    },'modes')
    list.append(goal)
    options('主人难度',difficulties,rank,i=>rank=i,'')
  }
  function abilities(){
    if(!trip)return ''
    return sets.filter(s=>collected(s,trip.mask)).map(s=>{
      const count=collected(s,trip.mask)
      return '<h3>'+s.name+' · '+(count>1?'已激活':'1/2')+'　'+s.bonus+'</h3><ul class="abilities">'+
        s.cards.filter(id=>trip.mask & (1<<id)).map(id=>'<li><strong>'+perks[id].name+'</strong> · '+perks[id].description+'</li>').join('')+'</ul>'
    }).join('')
  }
  $('home').onclick=()=>home.open(release)
  $('pause').onclick=()=>{
    const name=modes[mode][0]+' · '+difficulties[difficulty]
    const summary=trip?places[trip.stage-1]+' · 第 '+trip.stage+'/9 关 · 剩 '+trip.lives+' 命<br>本轮 '+trip.amount+' 金币 · '+trip.stars+' 星 · 家园 '+home.total+' 金币<br>'+breeds[trip.breed][0]+' · '+breeds[trip.breed][1]:'第 '+level+' 关'
    show(name,summary,[['切换玩法',choose],['调音',()=>$('mix').click()],
      [trip?'放弃本轮':'重玩',reset],['继续',()=>{}]],true,abilities(),'menu')
  }
  $('help').onclick=()=>trip?show('九命冒险',
    '拖动红点带猫走。拉远会冲刺，脚步声会惊动身边的主人。松手进入 10% 慢动作，最后一命降到 5%。<br><br>'+
    '把红点停在标有「目标」的食物上，得手后带回第一间的猫窝。沿两侧箭头换房，过门后移动红点继续。零食可先回窝卸货。<br><br>'+
    '避开扇形视野。纸箱旁松手藏身，时间恢复正常。红点停在机关上可以远程操作，猫在原地等。铃铛引来本室和相邻房间的主人，开关让全屋熄灯，扫地机向右撞杯。<br><br>'+
    '过关选能力。同组任意两项会自动激活额外效果，在菜单中查看。带回目标、全程未被发现、搬空所有食物各一星。安全撤离后家园记录每关最佳星数。<br><br>'+
    '被抓扣一命重试。第 3、6 关可收手，第 9 关自动撤离并解锁随机冒险。耗尽九命或刷新页面将丢失本轮收益，家园保留。',
    [['继续',()=>{}]],true):show('午夜厨房',
    modes[mode][0]+' · '+difficulties[difficulty]+'<br>'+modes[mode][1]+'<br><br>按住拖动激光红点，猫咪会追着光跑。松手停下。把光点停在食物上，或靠近后松手拾取。<br><br>避开扇形视野，绕到家具背后甩开主人。纸箱旁松手藏身，再亮起光点就会出来。碰碎杯子或碰到凳子会引来附近的主人。<br><br>拿得越多跑得越慢。回窝可卸货再偷，达到目标后可撤离。失手会丢失本关收益。<br><br>甩开所有主人半秒或逃回窝，算戏耍一次。整关没被看见就能在撤离时获得「从未被发现的传说」。', [['继续',()=>{}]],true)
  function reset(){
    if(trip)return show('放弃本轮冒险？','本轮能力和未撤离的金币将清空，家园不受影响。',[['取消',()=>{}],['重新开始',restart]],true)
    return mode===5
    ?show('结束本轮？','重玩会清空本轮金币并回到第一关。',[['取消',()=>{}],['重新开始',restart]],true)
    :show('重玩本关？','清空本关收益，已撤离的金币保留。',
    [['取消',()=>{}],['重玩',begin]],true)
  }
  function settle(){
    const payout=trip.bank()
    if(!payout)return
    const reward=home.bank(payout)
    const finish=payout.stages===9
    const message=(payout.lives===1?'★ 绝境逃生 · 最后一命撤离<br>':'')+reward+'<br>家园共 '+home.total+' 金币 · 本轮 '+payout.stars+' 星'+
      (finish?'<br>已解锁随机冒险，可在菜单中切换。':'')+
      (home.saved?'':'<br>浏览器未允许存档，仅本页有效。')
    restart()
    show(finish?'九关通关！':'安全撤离','带回 '+payout.amount+' 金币 · 剩 '+payout.lives+' 命<br>'+message,
      [['新一轮',()=>{}],['看看家园',()=>home.open(release)]],true)
  }
  function draft(summary){
    show('选一项能力',summary+'<br>下关 · '+places[trip.stage]+'　同组两项激活组合',
      trip.offers.map(id=>[perks[id].name,()=>{if(trip.choose(id))begin()},perks[id].description,
        sets.find(s=>s.cards.includes(id))]),
      false,'','draft')
  }
  function adventure(d){
    if(d.state && !picker.disabled)picker.disabled=true
    display('bank',trip.lives===1?'最后一命':'剩 '+trip.lives+' 命')
    display('score','本轮 '+trip.amount)
    if(trip.phase!=='playing')return
    if(d.state===3){
      const loss=trip.amount
      trip.lose()
      if(trip.phase==='failed'){
        show('九条命用完了','本轮未撤离的 '+loss+' 金币丢失。家园收藏保留。',
          [['重新出发',restart]],false,report(d,false))
      }else{
        show('被抓住了 · 剩 '+trip.lives+' 命',
          '保留本轮 '+trip.amount+' 金币和已选能力，原图重试。'+(trip.lives===1?'最后一命，松手更慢，通关奖励增加 50%。':'')+
          (detour(trip)?'<br>试试看 · '+detour(trip)+'，沿原路返回。':''),
          [['再试一次',()=>{trip.retry();begin()}]],false,report(d,false))
      }
    }
    if(d.state!==2 || !trip.win(d.deposit,d.chases,!d.more))return
    const summary='★'.repeat(trip.stageStars)+'☆'.repeat(3-trip.stageStars)+'　'+places[trip.stage-1]+'  +'+trip.reward+' 金币'+
      '<br>目标到手'+(!d.chases?' · 未被发现':'')+(!d.more?' · 全部搬空':'')+'　累计 '+trip.amount
    if(trip.phase==='finished')settle()
    else if(trip.phase==='checkpoint'){
      show('第 '+trip.stage+' 关 · 撤离点',summary+'<br>继续冒险，耗尽九命会失去本轮全部收益。',
        [['安全撤离',settle],['继续冒险',()=>{if(trip.continueRun())draft(summary)}]],false,report(d,true))
    }else draft(summary)
  }
  picker.onchange=()=>{if(trip)restart();else begin()}
  restart()
  return {
    get trip(){return trip},
    get level(){return layout},
    get objective(){return objective},
    get paused(){return panel.open},
    update(d){
      if(trip)return adventure(d)
      if(d.state && !picker.disabled)picker.disabled=true
      display('score','本关 '+(d.value+d.deposit))
      display('bank',(mode===6?'最佳 ':'已存 ')+total)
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
