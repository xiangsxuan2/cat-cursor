import {canvas,tip} from './cat.js'
import {Run,breeds,skills} from './run.js'
import {draw} from './room.js'

const $=id=>document.getElementById(id)
const panel=$('panel'),pause=$('pause'),picker=document.querySelector('select')
breeds.forEach(([name],i)=>picker.add(new Option(name,i)))
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')
let audio,tap
function sound(){
  if(!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    fetch('./tap.wav').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b))
      .then(buffer=>tap=buffer).catch(console.warn)
  }
  if(audio.state==='suspended')audio.resume().catch(console.warn)
}
function playTap(rate){
  if(!tap)return
  const source=audio.createBufferSource()
  source.buffer=tap
  source.playbackRate.value=rate
  source.connect(audio.destination)
  source.start()
}
async function start(){
  const {dotnet}=await import('./_framework/dotnet.js')
  const runtime=await dotnet.create()
  const {Game}=await runtime.getAssemblyExports('Game.dll')
  let g,pose,pointer,target,last=performance.now(),effects=[]
  function release(){pointer=null;target=null}
  function aim(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left)*360/r.width,y=(e.clientY-r.top)*560/r.height
    target={x:Math.max(25,Math.min(335,x-Math.min(38,(360-x)*.65))),
      y:Math.max(83,Math.min(524,y-Math.min(55,(560-y)*.7)))}
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!['ready','play'].includes(g.mode))return
    pointer=e.pointerId
    canvas.setPointerCapture(pointer)
    aim(e)
    g.mode='play'
    picker.disabled=true
    pause.disabled=false
    sound()
  }
  canvas.onpointermove=e=>{if(e.pointerId===pointer)aim(e)}
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointer===e.pointerId)release()
  }
  function reset(){
    release()
    effects=[]
    g=new Run(picker.selectedIndex)
    Game.Reset(g.breed)
    $('trait').textContent=breeds[g.breed][1]
    panel.hidden=true
    picker.disabled=false
    pause.disabled=true
  }
  function button(title,action,detail){
    const b=document.createElement('button')
    b.textContent=title
    if(detail)b.append(Object.assign(document.createElement('small'),{textContent:detail}))
    b.onclick=()=>{panel.hidden=true;action()}
    panel.append(b)
  }
  function menu(title,body){
    release()
    pause.disabled=true
    panel.replaceChildren()
    for(const [tag,textContent] of [['h2',title],['p',body]])
      panel.append(Object.assign(document.createElement(tag),{textContent}))
    panel.hidden=false
  }
  pause.onclick=window.onblur=()=>{
    if(g.mode!=='play')return
    g.mode='paused'
    menu('中场舔毛','已拆 '+g.broken+' 件 · 最高 '+g.record+' 连拆')
    button('继续拆家',()=>{g.mode='play';pause.disabled=false})
    button('重新选猫',reset)
  }
  document.onvisibilitychange=()=>{if(document.hidden)pause.onclick()}
  picker.onchange=reset
  function result(){
    if(g.mode==='choice'){
      menu('升级！ Lv.'+(g.level+1),'挑一个新本领，追兵已暂停')
      for(const i of g.options){
        const rank=i===6?'':'  Lv.'+(g.skills[i]+1)
        button(skills[i][0]+rank,()=>{
          g.choose(i)
          pause.disabled=false
          playTap(1.6)
        },skills[i][1])
      }
    }else if(g.mode==='over'){
      let best=g.score
      try{
        best=Math.max(best,Number(localStorage.getItem('rampageBest'))||0)
        localStorage.setItem('rampageBest',best)
      }catch{}
      menu(g.broken>=80?'移动拆迁办':g.broken>=30?'客厅终结者':'手欠小猫',
        '损失 ¥'+g.score.toLocaleString()+'  ·  Lv.'+g.level+'\n拆坏 '+g.broken+' 件  ·  最高 '+g.record+' 连拆\n坚持 '+clock(g.time)+'  ·  通缉 '+g.enemies.length+' 星\n历史最高 ¥'+best.toLocaleString())
      button('再来一局',reset)
    }
  }
  function frame(now){
    const dt=Math.min(.04,(now-last)/1000)
    last=now
    if(g.mode==='ready'||g.mode==='play'){
      g.step(dt,target)
      pose=Game.RampagePose(dt,g.x,g.y,g.heading,g.speed,g.mode==='over'?-1:g.swipe)
      for(const e of effects)e.u+=dt/(e.type==='alert'?1.45:e.type==='tap'?.16:.56)
      effects=effects.filter(e=>e.u<1)
      for(const e of g.events)effects.push({...e,u:0})
      if(g.events.some(e=>e.type==='hurt'))playTap(.5)
      else if(g.events.some(e=>e.type==='break'))playTap(1+Math.min(8,g.combo)*.07)
      else if(g.swipe)playTap(.85)
      draw(g,pose,effects)
      $('clock').textContent=clock(g.time)
      $('bill').textContent='¥'+g.score.toLocaleString()
      tip.textContent=g.mode==='ready'?'选只猫，拖动开始 · 无倒计时':
        '已拆 '+g.broken+' 件 · 再拆 '+Math.max(0,g.need-g.xp)+' 件升级'
      result()
    }
    requestAnimationFrame(frame)
  }
  reset()
  frame(last)
}
start().catch(e=>{tip.textContent='加载失败，请刷新页面';console.error(e)})
