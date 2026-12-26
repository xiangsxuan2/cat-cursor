import {campaign,flags,level,home,evolution} from './run.js'
import {drawGuards,guardInfo} from './guards.js'
// Frame slots 63–72: quota, timer, alert, unloaded mask, small box, five rewards.
// Slots 73–89: guards. 90–94: skills. Skeleton starts at 95.
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const tip = document.querySelector('#tip')
ctx.scale(2,2)
const ink='#243b41', cream='#fff2cc'
function oval(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
  ctx.fill()
}
function box(x,y,w,h,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fill()
}
function label(str,x,y,size,color){
  ctx.font='900 '+size+'px system-ui'
  ctx.textAlign='center'
  ctx.fillStyle=color
  ctx.fillText(str,x,y)
}
function food(x,y,t,price){
  if(price===600){
    oval(x,y,22,22,'#fff195aa')
    box(x-16,y-11,32,24,5,ink)
    box(x-14,y-10,28,20,3,'#ffb425')
    oval(x,y-10,16,6,ink)
    oval(x,y-10,14,4,'#ffe571')
    oval(x,y-10,6,2,ink)
    label('★',x,y+7,14,cream)
    label('✦',x+17,y-12,16,'#fff')
    return
  }
  oval(x,y+12,16,4,'#244d452b')
  ctx.save()
  ctx.translate(x,y+Math.sin(t*4+x)*3)
  ctx.rotate(-.31)
  oval(0,0,23,23,'#fffbd357')
  for(const [c,r] of [[cream,3],[ink,1],[price===250?'#ff765c':'#84c3db',-1]]){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.moveTo(-5+r,0)
    ctx.lineTo(-17-r,-9-r)
    ctx.lineTo(-17-r,9+r)
    ctx.fill()
    oval(3,0,13+r,9+r,c)
  }
  if(price===250)for(let i=-4;i<=2;i+=6)box(i,-6,2,12,1,cream)
  oval(9,-1,1.9,2,ink)
  oval(2,-4,4,1.4,'#ffdf88')
  label('✦',19,-9,13,'#fff8c5')
  ctx.restore()
}
function robot(x,y){
  oval(x,y+6,23,20,'#243b4144')
  oval(x,y+2,22,21,ink)
  oval(x,y-2,20,19,'#536379')
  oval(x,y-4,17,15,'#8391a1')
  box(x-15,y-8,30,13,6,ink)
  for(const i of [-1,1]){
    ctx.save()
    ctx.translate(x+i*7,y-2)
    ctx.rotate(-i*.38)
    box(-4,-2,8,4,2,'#ff7567')
    ctx.restore()
  }
  oval(x,y-15,4,3,'#ff766d')
}
function kitchen(t,ready){
  for(let i=0;i<9;i++)for(let j=0;j<14;j++)
    box(i*40,j*40,40,40,2,(i+j)%2?'#a4cfb8':'#add7bf')
  // Kitchen counter, burners and cutting board
  box(0,-10,360,61,8,'#719985')
  box(0,-16,360,62,8,'#aa674c')
  box(0,-18,360,57,7,'#f2bb75')
  box(14,-12,96,46,7,ink)
  for(const x of [39,84]){
    oval(x,10,17,17,'#657782')
    oval(x,10,12,12,ink)
  }
  box(239,-8,80,41,8,'#c67e50')
  box(239,-10,80,40,8,'#ffdb92')
  for(let i=0;i<3;i++)oval(254+i*21,12,9,9,'#ea6650')
  label('第 '+level+' 关',173,24,15,'#76462f')
  oval(180,502,66,41,ready?'#fff473':'#497f72')
  oval(180,498,61,37,home.bed[0])
  oval(180,495,55,31,home.bed[1])
  oval(180,494,47,25,home.bed[2])
  label('回窝',180,511,13,cream)
}
// Frame layout: 11 core, 10 coordinates, 9 animation, 24 kitchen, 5 prices, 4 cup coordinates.
const breeds=[
  ['大橘','大胃王 · 容量多一半，步子慢','#cd692a'],
  ['黑猫','夜行客 · 上方阴影里隐身，避开光线',ink],
  ['狸花','急性子 · 快 25%，冲刺有声','#705342'],
  ['奶牛','拆家王 · 更易撞杯，每杯奖 100','#29353b'],
  ['布偶','爱撒娇 · 被抓可脱身一次','#a18975'],
  ['三花','寻宝迷 · 多一罐黄金，背包小','#b25836'],
  ['短腿','钻缝高手 · 能躲小箱，跳得低','#916044'],
  ['暹罗','话痨 · 每隔几秒在对面制造叫声','#63504c']
]
const picker=document.querySelector('select')
breeds.forEach(([name],i)=>picker.add(new Option(name,i)))
function crate(x,y,occupied,scale=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  if(occupied){
    ctx.strokeStyle=ink
    ctx.lineWidth=7
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.moveTo(15,4)
    ctx.quadraticCurveTo(38,6,31,-21+4*Math.sin(performance.now()/130))
    ctx.stroke()
  }
  box(-23,-16,46,36,4,'#8e492a')
  box(-21,-14,42,32,3,'#e19650')
  box(-20,-14,40,15,3,ink)
  box(-26,-20,52,6,2,'#ffd28c')
  box(-5,2,10,16,1,'#ffcf80')
  if(occupied)for(const i of [-8,8]){
    oval(i,-7,5,5,'#ffd464')
    oval(i,-7,2,4,ink)
  }
  ctx.restore()
}
function scene(d){
  const [,,x,y,a,watch,r,half,hidden,broken,nx,ny,noise,,jump,lx,ly]=d.slice(30,48)
  if(flags.talent&&picker.value==='1')box(0,51,360,79,0,'#15355055')
  if(flags.sun){oval(49,105,34,34,'#fff38588')
  label('☀',49,114,26,'#ffbc3b')}
  if(flags.water){oval(232,397,30,22,'#6ebcca')
  oval(222,390,10,3,'#d9f8f8')}
  if(flags.owner&&watch!==3&&d[89]<=0){
    ctx.fillStyle=watch===2?'#f1494977':'#ffad3866'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.arc(x,y,r,a-half,a+half)
    ctx.closePath()
    ctx.fill()
  }
  for(let i=0;flags.cups&&i<2;i++){
    const cx=d[59+i*2],cy=d[60+i*2]
    if(broken&(1<<i)){
      label('✧ ˚ ◇',cx,cy,14,'#fff')
    }else{
      oval(cx+9,cy,8,8,ink)
      oval(cx+9,cy,6,6,cream)
      box(cx-10,cy-9,21,22,5,ink)
      box(cx-8,cy-7,17,18,4,'#fff5e2')
      oval(cx,cy-6,8,4,'#945438')
    }
  }
  if(flags.mint&&!(broken&4))label('🌿',312,310,23,ink)
  if(flags.cucumber&&!(broken&8))label('🥒',109,169,23,ink)
  if(flags.yarn&&!(broken&16))label('🧶',51,364,24,ink)
  if(noise>0){
    ctx.strokeStyle='#fff5c5'
    ctx.lineWidth=3
    ctx.beginPath()
    ctx.arc(nx,ny,12+55*(1-noise),0,Math.PI*2)
    ctx.stroke()
    label('♪',nx,ny-20,20,ink)
  }
  if(flags.laser){oval(lx,ly,10,10,'#ff364655')
  oval(lx,ly,4,4,'#ff2a44')
  oval(lx,ly,2,2,'white')}
  const small=hidden && d[0]>180
  if(flags.boxes)crate(51,272,hidden&&!small)
  if(flags.boxes&&d[67])crate(319,151,small,.76)
  if(!flags.owner)return
  oval(x,y+6,21,16,'#58344155')
  oval(x,y,20,18,ink)
  oval(x,y,18,16,'#7765a4')
  oval(x,y-7,14,15,'#543436')
  oval(x+3*Math.cos(a),y-6+3*Math.sin(a),11,11,'#ffcca2')
  for(const i of [-4,4])oval(x+i+4*Math.cos(a),y-5+5*Math.sin(a),1.6,2,ink)
  label(['','？','！','♥'][watch],x,y-25,watch?21:11,watch>=2?'#d22e45':ink)
}

function reaction(d){
  const [x,y,elapsed,state,mask,,hx,hy]=d
  const [id,t,px,py,heading,,,,contact,sleeping]=d.slice(21,30)
  const headX=x+.79*(hx-120), top=y-.79*(hy-58)-25
  if(id>=0){
    const ax=x+.79*(px-120), ay=y-.79*(py-58)
    const sx=d[11+2*id], sy=d[12+2*id]
    if(!(mask & (1<<id))){
      const u=t/contact
      food(sx+(ax-sx)*u,sy+(ay-sy)*u-10*Math.sin(Math.PI*u),0,d[54+id])
      return
    }
    const k=Math.min(1,(t-contact)/.3)
    ctx.save()
    ctx.globalAlpha=1-k*k
    ctx.lineCap='round'
    const angle=Math.atan2(-Math.sin(heading)*.42,Math.cos(heading))
    for(let i=-2;i<=2;i++){
      const a=angle+i*.5, r=7+k*13
      ctx.beginPath()
      ctx.moveTo(ax+r*Math.cos(a),ay+r*Math.sin(a))
      ctx.lineTo(ax+(r+9)*Math.cos(a),ay+(r+9)*Math.sin(a))
      for(const [color,width] of [[ink,4],['#ffdb68',2]]){
        ctx.strokeStyle=color
        ctx.lineWidth=width
        ctx.stroke()
      }
    }
    const badgeY=Math.max(5,Math.min(sy-46,top-26)-k*22)
    box(sx-23,badgeY,46,22,11,ink)
    label('+'+d[68+id],sx,badgeY+16,15,'#ffdb68')
    ctx.restore()
  }
  if(sleeping){
    const u=t%1
    label('Z',headX+14+u*8,top-15*u,12+6*u,ink)
  }else if(state===2){
    label('♥',headX+18,top-6*Math.sin(t*5),22,'#e44c57')
  }else if(state===3 && (!d[64]||elapsed<d[64])){
    for(let i=0;i<3;i++){
      const a=t*5+i*2*Math.PI/3
      label('★',headX+21*Math.cos(a),top+6*Math.sin(a),16,'#ffdf54')
    }
  }
}
function kitten(d){
  const [x,y,,,,,hx,hy,fx,fz,open]=d
  oval(x,y,27,8,'#26564f55')
  ctx.save()
  ctx.translate(x,y-Math.max(0,d[44])*110)
  ctx.scale(.79,-.79)
  ctx.translate(-120,-58)
  const bones=[]
  for(let i=95;i<d.length;i+=9)bones.push(d.slice(i,i+9))
  bones.sort((a,b)=>a[3]+a[7]-b[3]-b[7])
  const breed=picker.selectedIndex, coat=breeds[breed][2]
  for(const outline of [true,false]){
    for(const [part,a,b,,r,c,e,,s] of bones){
      const patch=(breed===3 && (part===0||part===3)) || (breed===5 && part===1)
      const dark=(breed===5 && part===9) || (breed===7 && part===8)
      const color=outline?cream:part===7||patch?'#ffe8bf':dark?ink:coat
      const pad=outline?2:0
      const n=Math.max(1,Math.ceil(Math.hypot(a-c,b-e)/3))
      for(let i=0;i<=n;i++){
        const u=i/n, size=(r+(s-r)*u)*(part===0?1+d[31]*.85:1)+pad
        oval(a+(c-a)*u,b+(e-b)*u,size,size,color)
      }
    }
    oval(hx,hy,outline?27:25,outline?23:21,outline?cream:coat)
  }
  if(fz>-.24){
    if(breed===0||breed===2)for(const i of [-1,0,1])
      oval(hx+fx*8+7*i,hy+15,2,5,'#50291c77')
    if(breed===5||breed===3)oval(hx-10,hy+11,8,6,breed===5?ink:cream)
    if(breed===4||breed===7)oval(hx+fx*10,hy,15,11,'#503935')

    for(const i of [-1,1]){
      const offset=fx*13+i*10
      if(Math.abs(offset)>20)continue
      if(d[26]!==0){
        labelEye(d[26],hx+offset,hy)
        continue
      }
      oval(hx+offset,hy,5,6*open+.5,'#ffc957')
      oval(hx+offset,hy,2,4*open,ink)
      oval(hx+offset-1,hy+2,1,open,'white')
    }
    oval(hx+fx*15,hy-6,2.8,1.9,'#ffa28e')
    if(d[27]>.1)oval(hx+fx*15,hy-11,3,4*d[27],'#ffa28e')
  }
  ctx.restore()
}
function labelEye(mode,x,y){
  ctx.strokeStyle='#ffc957'
  ctx.lineWidth=2
  ctx.beginPath()
  if(mode===3){
    ctx.moveTo(x-3,y-3);ctx.lineTo(x+3,y+3)
    ctx.moveTo(x-3,y+3);ctx.lineTo(x+3,y-3)
  }else{
    ctx.moveTo(x-4,y)
    ctx.quadraticCurveTo(x,y+(mode===1?7:-3),x+4,y)
  }
  ctx.stroke()
}
async function start(){
  const {dotnet}=await import('./_framework/dotnet.js')
  const runtime=await dotnet.create()
  const {Game}=await runtime.getAssemblyExports('Game.dll')
  const input={x:-1,y:0}
  let audio,tap,previousMask=0
  function enableSound(){
    if(!flags.sound||!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      fetch('./tap.wav').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b))
        .then(buffer=>tap=buffer).catch(console.warn)
    }
    if(audio.state==='suspended')audio.resume().catch(console.warn)
  }
  // Keep the target above and left of the finger, tapering at the far edges.
  function aim(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left-canvas.clientLeft)*360/canvas.clientWidth
    const y=(e.clientY-r.top-canvas.clientTop)*560/canvas.clientHeight
    input.x=Math.max(27,Math.min(333,x-Math.min(40,(360-x)*.65)))
    input.y=Math.max(93,Math.min(535,y-Math.min(58,(560-y)*.7)+22))
  }
  let pointer=null
  function release(){
    pointer=null
    input.x=-1
  }
  canvas.onpointerdown=e=>{
    if(run.paused || !e.isPrimary || e.button!==0)return
    pointer=e.pointerId
    canvas.setPointerCapture(pointer)
    aim(e)
    enableSound()
  }
  document.onpointermove=e=>{if(e.pointerId===pointer)aim(e)}
  document.onpointerup=document.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId===pointer)release()
  }
  window.onblur=release
  let previousBroken=0
  const run=campaign(Game,picker,breeds,release,()=>{
    previousBroken=previousMask=0
  })
  function chime(frequency){
    if(!flags.sound||!audio)return
    const osc=audio.createOscillator(), gain=audio.createGain()
    osc.frequency.value=frequency
    gain.gain.value=.09
    gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.32)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime+.33)
  }
  let last=performance.now()
  function frame(now){
    if(run.paused){last=now;requestAnimationFrame(frame);return}
    const d=Game.Step((now-last)/1000,input.x,input.y)
    last=now
    const [,,elapsed,state,mask,rx]=d
    const [value,,,,,watch,,,hidden,broken,,,,boost,jump,,,laser,wet,sun,energy,riding,capacity,weight]=d.slice(30,54)
    const [target,deadline,alert,trip]=d.slice(63,67)
    const g=d.slice(73,90)
    const ready=mask!==trip&&value>=target
    kitchen(now/1000,ready)
    scene(d)
    drawGuards(ctx,d,g)
    if(flags.robot)robot(rx,320)
    for(let i=0;i<5;i++){
      if(mask&(1<<i)||i===d[21])continue
      const x=d[11+2*i],y=d[12+2*i]
      food(x,y,now/1000,d[54+i])
      const tooHeavy=weight+(d[54+i]===600?4:d[54+i]===250?2:1)>capacity
      box(x-16,y+17,32,16,8,tooHeavy?'#ad3c42':ink)
      label(tooHeavy?'超重':d[68+i],x,y+29,11,cream)
    }
    if(input.x>=0 && state===1){
      oval(input.x,input.y-22,6,6,'#ffffffb0')
      oval(input.x,input.y-22,3,3,ink)
    }
    if(!hidden){
      ctx.save()
      if(d[92]>0)ctx.globalAlpha=.55
      kitten(d)
      ctx.restore()
      if(evolution)label('✦',d[0]+17,d[1]-50,16,'#ffea66')
      reaction(d)
    }
    if(flags.sound && (mask & ~previousMask) && tap){
      const source=audio.createBufferSource()
      source.buffer=tap
      source.connect(audio.destination)
      source.start()
    }
    if((broken & ~previousBroken)&3){chime(1090);chime(1720)}
    if((broken & ~previousBroken)&16)chime(420)
    previousBroken=broken
    previousMask=mask
    if(flags.load||flags.stamina)box(7,522,92,31,10,ink)
    if(flags.load)label('负重 '+weight+' / '+capacity,53,flags.stamina?537:542,12,cream)
    if(flags.stamina){
      const line=flags.load?549:541
      label('体力',27,line,9,cream)
      box(40,line-6,48,4,2,'#526f70')
      box(40,line-6,48*energy,4,2,'#8af2bd')
    }
    if(flags.alert){
      box(260,8,94,24,10,ink)
      label('警觉 '+Math.floor(alert),307,21,11,cream)
      box(269,25,76,3,2,'#537371')
      box(269,25,alert*.76,3,2,alert>65?'#ff7154':'#ffcb56')
    }
    document.querySelector('#time').textContent=deadline?Math.max(0,Math.ceil(deadline-elapsed))+' 秒':'不限时'
    document.querySelector('#score').textContent=target?value+' / '+target:'收益 '+value
    const full=mask!==0&&d.slice(54,59).every((price,i)=>(mask&(1<<i))||weight+(price===600?4:price===250?2:1)>capacity)
    tip.textContent=!state?(guardInfo(g)||'按住拖动 · 猫跟在指尖左上方'):
      d[92]>0?'隐身 '+Math.ceil(d[92])+' 秒':d[93]>0?'敌人暂停 '+Math.ceil(d[93])+' 秒':
      hidden?'藏好了，等敌人走远再出发':watch===3?'撒娇成功！快溜':
      watch===2||g[5]>0||g[9]>0?'被追上了！快跑':g[15]?'摄像头发现你了！':jump>0?'吓一跳！':laser>0?'抓红点！':
      riding?'松手搭便车，按住下车':wet?'踩水啦，慢一点':sun&&flags.stamina?'晒太阳恢复体力':
      boost>0?'猫薄荷加速 '+Math.ceil(boost)+' 秒':d[42]>0?'有响声！小心敌人靠近':
      ready?'目标达成，回窝撤离':trip===mask&&trip?'已卸货，再拿一件回窝':
      full?(flags.again?'装不下了，回窝卸货':'无法达标，回窝放回食物再选'):
      mask?(flags.again?'还差 '+(target-value)+' · 可回窝卸货':'还差 '+(target-value)+' · 留意负重'):'按住拖动，带食物回窝'
    if(!state){
      const sub=[home.best?'最佳 '+home.best+' 关':'',home.daily?'今日 · '+home.daily:''].filter(Boolean).join('  /  ')
      box(39,211,282,sub?61:44,16,ink)
      label(target?'偷够 '+target+' 金币后回窝':'偷到一件就能回窝',180,238,16,cream)
      if(sub)label(sub,180,258,11,'#ffdb68')
    }
    run.update(d)
    requestAnimationFrame(frame)
  }
  frame(last)
}
start().catch(e=>{tip.textContent='加载失败，请刷新页面';console.error(e)})
