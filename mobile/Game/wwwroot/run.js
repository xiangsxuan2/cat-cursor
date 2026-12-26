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
const $=id=>document.getElementById(id)
export function campaign(Game,picker,release,syncSound){
  const panel=$('panel')
  let level=1,total=0,muted=false
  function close(){panel.close()}
  function show(title,desc,buttons,cancel){
    release()
    panel.innerHTML='<h2>'+title+'</h2><p>'+desc+'</p><div class="actions"></div>'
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
    Game.Begin(picker.selectedIndex,level)
  }
  function bank(d){
    Game.Decide(false)
    total+=d.deposit
    level++
    begin()
  }
  $('sound').onclick=()=>{
    muted=!muted
    $('sound').textContent=muted?'声音关':'声音开'
    syncSound()
  }
  $('help').onclick=()=>show('午夜厨房',
    '按住拖动激光红点，猫咪会追着光跑。松手停下。把光点停在食物上，或靠近后松手拾取。<br><br>避开扇形视野，绕到家具背后甩开主人。纸箱旁松手藏身，再亮起光点就会出来。碰碎杯子或碰到凳子会引来附近的主人。<br><br>拿得越多跑得越慢。回窝可撤离，或卸货再偷。被抓会丢掉本关所有收益，已撤离的金币保留到刷新页面。', [['继续',()=>{}]],true)
  $('reset').onclick=()=>show('重玩本关？','清空本关收益，已撤离的金币保留。',
    [['取消',()=>{}],['重玩',begin]],true)
  picker.onchange=begin
  begin()
  return {
    get level(){return level},
    get paused(){return panel.open},
    get muted(){return muted},
    update(d){
      picker.disabled=d.state!==0
      $('score').textContent='本关 '+(d.value+d.deposit)
      $('bank').textContent='已存 '+total
      if(d.state===2){
        const choices=[]
        if(d.more)choices.push(['再偷一趟',()=>Game.Decide(true)])
        choices.push(['安全撤离',()=>bank(d)])
        show('带回 '+d.deposit+' 金币',d.more?'卸货再出发，至少再带一件回来。被抓会丢掉本关全部收益。':'厨房搬空了！撤离后进入下一关。',choices)
      }
      if(d.state===3)show('被抓住了！','本关丢失 '+d.lost+' 金币，已存 '+total+' 金币。',[['再试一次',begin]])
    }
  }
}
