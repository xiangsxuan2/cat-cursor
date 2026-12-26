import {score} from './music.js?v=acting2'
import {decodeFrame} from './frame.js?v=acting2'
import {campaign,breeds} from './run.js?v=acting2'
import {drawVision} from './guards.js?v=acting2'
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
function laser(x,y,now){
  const pulse=Math.sin(now*.009)
  ctx.save()
  ctx.shadowColor='#ff103e'
  ctx.shadowBlur=18
  oval(x,y,12+pulse,12+pulse,'#ff244633')
  oval(x,y,7,7,'#ff163f88')
  oval(x,y,4.6,4.6,'#ed002c')
  ctx.shadowBlur=0
  oval(x,y,2.2,2.2,'#fff7e9')
  ctx.strokeStyle='#ff214c99'
  ctx.lineWidth=1.2
  ctx.beginPath()
  ctx.arc(x,y,10+pulse*1.5,0,2*Math.PI)
  ctx.stroke()
  ctx.restore()
}
function kitchen(level,ready){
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
  oval(180,498,61,37,'#743f3f')
  oval(180,495,55,31,'#df7d55')
  oval(180,494,47,25,'#b75446')
  label('回窝',180,511,13,cream)
}
const picker=document.querySelector('select')
breeds.forEach(([name],i)=>picker.add(new Option(name,i)))
function crate(x,y,occupied,d){
  ctx.save()
  ctx.translate(x,y)
  const coat=breeds[picker.selectedIndex][2], t=d.boxTime
  if(d.jump && Math.hypot(d.x-x,d.y-22-y)<85)ctx.rotate(.16*d.jump)
  if(occupied && t<.8){
    ctx.strokeStyle=coat
    ctx.lineWidth=7
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.moveTo(9,4)
    const reach=Math.min(1,(.8-t)*3)
    ctx.quadraticCurveTo(9+29*reach,6,9+23*reach,4-reach*(27+5*Math.sin(t*17)))
    ctx.stroke()
  }
  box(-23,-16,46,36,4,'#8e492a')
  box(-21,-14,42,32,3,'#e19650')
  box(-20,-14,40,15,3,ink)
  box(-26,-20,52,6,2,'#ffd28c')
  box(-5,2,10,16,1,'#ffcf80')
  if(occupied){
    ctx.save()
    ctx.beginPath()
    ctx.rect(-20,-50,40,50)
    ctx.clip()
    if(t<.45){
      const y=-14+24*t
      oval(0,y,16,13,coat)
      for(const i of [-1,1])oval(i*9,y-7+i*5*Math.sin(t*34),5,7,cream)
    }else{
      const y=17-37*d.peek
      for(const i of [-1,1]){
        ctx.fillStyle=coat
        ctx.beginPath()
        ctx.moveTo(i*16,y-4)
        ctx.lineTo(i*13,y-22)
        ctx.lineTo(i*3,y-8)
        ctx.fill()
      }
      oval(0,y,18,15,coat)
      if(y<0)oval(0,y+6,2,1.6,'#ffa28e')
      for(const i of [-8,8]){
        oval(i,Math.min(-7,y),4,5,'#ffd464')
        oval(i,Math.min(-7,y),2.5,4,ink)
      }
    }
    ctx.restore()
  }
  ctx.restore()
}
function prop(b,d,time){
  const {x,y,r,art,price,taken,paw,hidden,broken}=b
  if(price){
    if(paw && !taken){
      const u=Math.min(1,d.t/d.contact)
      food(x+(d.x+.79*(d.px-120)-x)*u,y+(d.y-.79*(d.py-58)-y)*u-10*Math.sin(Math.PI*u),0,price)
    }else if(!taken){
      food(x,y,time,price)
      box(x-18,y+16,36,16,8,ink)
      label(price,x,y+28,11,cream)
    }
    return
  }
  if(art===3)return crate(x,y,hidden,d)
  if(broken)return label('✧ ˚ ◇',x,y,14,'#fff')
  oval(x,y+5,r+2,r,'#244d452d')
  if(art===4){
    oval(x+9,y,8,8,ink)
    oval(x+9,y,6,6,cream)
    box(x-10,y-9,21,22,5,ink)
    box(x-8,y-7,17,18,4,'#fff5e2')
    oval(x,y-6,8,4,'#945438')
  }else{
    oval(x,y+3,r,r,ink)
    oval(x,y,r-2,r-2,'#a45835')
    oval(x,y-3,r-3,r-3,'#ecad6a')
    oval(x,y-3,r-7,r-7,'#d98b51')
    if(art===5){
      oval(x,y-5,24,24,cream)
      oval(x,y-5,19,19,'#f0d8a6')
      for(const [a,b,c] of [[-9,0,'#b4ba48'],[9,0,'#ec8736'],[0,-11,'#dc493a']]){
        oval(x+a,y+b,9,9,c)
        oval(x+a-3,y+b-3,2,2,'#fff3bf')
      }
    }
  }
}
function owner({x,y,angle:a,mode}){
  oval(x,y+6,21,16,'#58344155')
  oval(x,y,20,18,ink)
  oval(x,y,18,16,'#7765a4')
  oval(x,y-7,14,15,'#543436')
  oval(x+3*Math.cos(a),y-6+3*Math.sin(a),11,11,'#ffcca2')
  for(const i of [-4,4])oval(x+i+4*Math.cos(a),y-5+5*Math.sin(a),1.6,2,ink)
  label(['','♪','！','？'][mode],x,y-25,20,mode===2?'#d22e45':ink)
}

function kitten(d){
  const {x,y,hx,hy,fx,fz,open,bones}=d
  oval(x,y,27,8,'#26564f55')
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(.79,-.79)
  ctx.translate(-120,-58)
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
        const u=i/n, size=(r+(s-r)*u)*(part===0?1+d.load*.85:part===9?1+d.puff:1)+pad
        oval(a+(c-a)*u,b+(e-b)*u,size,size,color)
      }
    }
    oval(hx,hy,outline?27:25,outline?23:21,outline?cream:coat)
  }
  if(fz>-.24){
    ctx.save()
    ctx.translate(hx,hy)
    ctx.rotate(d.tilt)
    ctx.translate(-hx,-hy)
    if(breed===0||breed===2)for(const i of [-1,0,1])
      oval(hx+fx*8+7*i,hy+15,2,5,'#50291c77')
    if(breed===5||breed===3)oval(hx-10,hy+11,8,6,breed===5?ink:cream)
    if(breed===4||breed===7)oval(hx+fx*10,hy,15,11,'#503935')

    for(const i of [-1,1]){
      const offset=fx*13+i*10
      if(Math.abs(offset)>20)continue
      if(d.eyes!==0){
        labelEye(d.eyes,hx+offset,hy)
        continue
      }
      oval(hx+offset,hy,5,6*open+.5,'#ffc957')
      oval(hx+offset,hy,2+2*d.pupil,4*open,ink)
      oval(hx+offset-1,hy+2,1,open,'white')
    }
    oval(hx+fx*15,hy-6,2.8,1.9,'#ffa28e')
    if(d.mouth>.1)oval(hx+fx*15,hy-12,3+d.mouth,4*d.mouth,'#ffa28e')
    if(d.tongue>.05)oval(hx+fx*15+4*d.tongue,hy-10,3,5*d.tongue,'#ff8195')
    ctx.restore()
    if(d.wash)oval(d.px,d.py+4,7,7,cream)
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
export async function start(){
  tip.textContent='加载游戏引擎'
  const {dotnet}=await import('./_framework/dotnet.js?v=acting2')
  tip.textContent='启动游戏引擎'
  const runtime=await dotnet.create()
  tip.textContent='加载关卡'
  const {Game}=await runtime.getAssemblyExports('Game.dll')
  const input={x:-1,y:0}
  let audio,tap,previousCount=0
  let muted=false,alert=false
  const sound=document.getElementById('sound')
  function status(){
    sound.textContent=muted?'声音关':audio?.state==='running'?'声音开':'开启声音'
  }
  function syncSound(){
    if(muted||document.hidden){
      audio?.suspend().catch(console.warn)
      status()
      return
    }
    try{
      if(!audio||audio.state==='closed'){
        const Context=window.AudioContext||window.webkitAudioContext
        audio=new Context()
        audio.onstatechange=status
        score(audio,()=>alert)
        const context=audio
        fetch('./tap.wav').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
          .then(buffer=>tap=buffer).catch(console.warn)
      }
      // Call resume in the gesture itself, including after iOS interruptions.
      audio.resume().then(status).catch(console.warn)
      status()
    }catch(error){
      sound.textContent='声音不可用'
      console.warn(error)
    }
  }
  sound.onclick=()=>{
    muted=!muted&&audio?.state==='running'
    syncSound()
  }
  function unlock(){
    if(!muted&&audio?.state!=='running')syncSound()
  }
  canvas.addEventListener('touchend',unlock)
  canvas.addEventListener('click',unlock)
  // Offset touch only, so the fingertip never hides the laser while aiming.
  function aim(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left-canvas.clientLeft)*360/canvas.clientWidth
    const y=(e.clientY-r.top-canvas.clientTop)*560/canvas.clientHeight
    const touch=e.pointerType==='touch'
    input.x=Math.max(23,Math.min(337,x-(touch?Math.min(40,(360-x)*.65):0)))
    input.y=Math.max(72,Math.min(533,y-(touch?Math.min(58,(560-y)*.7):0)))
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
    unlock()
  }
  document.onpointermove=e=>{if(e.pointerId===pointer)aim(e)}
  document.onpointerup=document.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId===pointer){
      if(e.type==='pointerup')unlock()
      release()
    }
  }
  window.onblur=release
  const run=campaign(Game,picker,release)
  document.addEventListener('visibilitychange',()=>{if(audio)syncSound()})
  let previousNoise=0
  function chime(frequency){
    if(muted||!audio)return
    const osc=audio.createOscillator(), gain=audio.createGain()
    osc.frequency.value=frequency
    gain.gain.value=.09
    gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.32)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime+.33)
  }
  const hints=['按住拖动激光红点 · 带一件食物回窝就能撤离',
      '纸箱旁松手藏身，按住拖动出来','碰碎杯子，响声会引来主人',
      '碰杯引开主人，从另一边绕过去','绕到餐桌背后，甩开追捕',
      '凳子能挡住视线，碰到它会发出响声','两个纸箱都能藏身，靠近后松手',
      '两名主人各自巡逻，留意交叉视野','等主人转身，再沿桌边穿过厨房','黄金罐头很重，记得规划回家的路']
  let last=performance.now()
  function frame(now){
    if(run.paused){last=now;requestAnimationFrame(frame);return}
    const d=decodeFrame(Game.Step((now-last)/1000,input.x,input.y))
    last=now
    const {props,owners,value,weight,state,noise,nx,ny}=d
    alert=owners.some(o=>o.mode===2)
    const hidden=props.some(b=>b.hidden)
    kitchen(run.level,value>0)
    drawVision(ctx,owners)
    for(const b of props)prop(b,d,now/1000)
    if(noise>0){
      ctx.strokeStyle='#fff5c5'
      ctx.lineWidth=3
      ctx.beginPath()
      ctx.arc(nx,ny,13+60*(.8-noise),0,Math.PI*2)
      ctx.stroke()
      label('♪',nx,ny-19,19,ink)
    }
    for(const person of owners)owner(person)
    if(!hidden){
      kitten(d)
      if(d.spark>.25)label('✦',d.x+19,d.y-52,11+8*d.spark,'#fff08c')
      if(d.sleeping)label('Z',d.x+18,d.y-64,16,ink)
      const caught=props.find(b=>b.paw&&b.taken)
      if(caught)label('+'+caught.price,d.x,Math.max(65,d.y-65),16,ink)
    }
    if(input.x>=0&&state===1)laser(input.x,input.y,now)
    const count=props.filter(b=>b.taken).length
    if(!muted&&count>previousCount&&tap){
      const source=audio.createBufferSource()
      source.buffer=tap
      source.connect(audio.destination)
      source.start()
    }
    if(noise>previousNoise)chime(1090)
    previousCount=count
    previousNoise=noise
    if(weight){
      box(8,521,79,26,10,ink)
      label('负重 '+weight,47,538,13,cream)
    }
    tip.textContent=!state?hints[(run.level-1)%hints.length]:
      hidden?'藏好了，拖动离开纸箱':alert?'被发现了！躲到家具后面':
      noise>0?'响声会引来附近的主人':d.safe?'猫窝安全 · 拖动红点出发':
      value?'带回猫窝，或继续拿 · 越重跑得越慢':
      props.some(b=>b.art===3)?'纸箱旁松手藏身 · 碰杯引开主人':'把红点停在食物上，猫咪会伸爪拾取'
    run.update(d)
    requestAnimationFrame(frame)
  }
  tip.textContent='绘制小猫'
  frame(last)
}
