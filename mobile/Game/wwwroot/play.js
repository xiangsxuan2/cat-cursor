import {score} from './music.js?v=moon1'
import {mixer} from './mixer.js?v=moon1'
import {decodeFrame} from './frame.js?v=moon1'
import {campaign,breeds,detour} from './run.js?v=moon1'
import {places,sets,collected} from './journey.js?v=moon1'
import {laserAim} from './laser.js?v=moon1'
import {drawVision} from './guards.js?v=moon1'
import {floor,paint,halo,tracks,sparkle} from './scene.js?v=moon1'
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const tip = document.querySelector('#tip')
ctx.scale(2,2)
const ink='#243b41', cream='#fff2cc'
function oval(...args){ellipse(ctx,...args)}
function ellipse(ctx,x,y,w,h,color){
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
  const gold=price===600
  const cy=y+Math.sin(t*3.4+x)*2.1
  oval(x,y+12,16,4,'#09293756')
  if(paint(ctx,gold?2:price===250?1:0,x,cy,gold?38:43,gold?34:30)){
    label('✦',x+16,cy-10,12+2*Math.sin(t*4+x),'#fff5c0')
    return
  }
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
function plainFloor(house){
  for(let i=0;i<9;i++)for(let j=0;j<14;j++)
    box(i*40,j*40,40,40,2,(i+j)%2?'#a4cfb8':'#add7bf')
  if(house?.room===1)box(0,0,360,560,0,'#5d87bc44')
  if(house?.room===2)box(0,0,360,560,0,'#ffbb6644')
  if(house?.dark)box(0,0,360,560,0,'#10365f9c')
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
}
function kitchen(level,ready,house,time){
  if(!floor(ctx,level,house,time))plainFloor(house)
  if(house){
    box(10,13,85,26,12,'#101c26d6')
    label('第 '+level+' / 9 关',52,31,13,cream)
    label(places[level-1],level<7?174:180,30,13,house.dark?cream:'#492211')
    box(265,13,85,26,12,'#101c26d6')
    label(['入口','过道','内室'][house.room===house.count-1 && house.room>0?2:house.room]+'  '+(house.room+1)+'/'+house.count,307,31,13,cream)
    if(house.room>0)door(false,house.acquired)
    if(house.room+1<house.count)door(true,!house.acquired)
    if(house.room>0)return
  }else label('第 '+level+' 关',178,30,14,'#492211')
  if(ready){
    halo(ctx,180,496,89,'#ffc24cee')
    ctx.strokeStyle='#ffe480'
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.ellipse(180,496,61+Math.sin(time*5)*3,43+Math.sin(time*5)*3,0,0,Math.PI*2)
    ctx.stroke()
  }
  if(paint(ctx,10,180,496,116,88)){
    box(156,523,48,20,9,ready?'#ffda74':'#132733ed')
    label('回窝',180,537,12,ready?'#5a300e':cream)
    return
  }
  oval(180,502,66,41,ready?'#fff473':'#497f72')
  oval(180,498,61,37,'#743f3f')
  oval(180,495,55,31,'#df7d55')
  oval(180,494,47,25,'#b75446')
  label('回窝',180,511,13,cream)
}
function door(right,lit){
  const x=right?341:19, key=lit?'#ffda58':cream
  box(x-18,350,36,70,10,ink)
  box(x-15,353,30,64,8,lit?'#187261':'#49645e')
  label(right?'➜':'←',x,387,22,key)
  label(right?'前往':'返回',x,404,11,key)
}
function device({x,y,art,charge,cooldown}){
  const color=art===7?'#ffce4f':art===8?'#9fafff':'#7fe5d4'
  oval(x,y+6,19,15,'#253b4140')
  oval(x,y,18,18,ink)
  oval(x,y,15,15,cooldown?'#91aea9':color)
  if(art===9){
    box(x-11,y-4,22,10,5,ink)
    for(const dx of [-5,5])oval(x+dx,y+1,2,2,cream)
    oval(x,y-9,3,2,cream)
  }else if(art===8)label('ϟ',x,y+8,24,ink)
  else if(!paint(ctx,7,x,y,30,28)){
    oval(x,y+9,3,3,ink)
    oval(x,y-2,7,8,ink)
    box(x-10,y+3,20,4,2,ink)
    oval(x,y-10,2,2,ink)
  }
  if(!cooldown)oval(x+11,y-11,3,3,'#ed002c')
  if(charge){
    ctx.beginPath()
    ctx.arc(x,y,22,-Math.PI/2,2*Math.PI*charge-Math.PI/2)
    ctx.strokeStyle=cream
    ctx.lineWidth=4
    ctx.stroke()
  }
  const name=art===7?'响铃':art===8?'关灯':'撞杯'
  box(x-18,y+17,36,15,6,ink)
  label(cooldown?Math.ceil(cooldown)+'s':name,x,y+28,11,cream)
}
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
  oval(0,18,27,9,'#0b253a69')
  if(!paint(ctx,3,0,0,62,53)){
    box(-23,-16,46,36,4,'#8e492a')
    box(-21,-14,42,32,3,'#e19650')
    box(-20,-14,40,15,3,ink)
    box(-26,-20,52,6,2,'#ffd28c')
    box(-5,2,10,16,1,'#ffcf80')
  }
  if(occupied)for(const i of [-8,8]){
    const t=performance.now()/1000, blink=t%3<.12
    oval(i,-3,5,blink?1:5,'#ffd464')
    if(!blink)oval(i+2*Math.sin(t*3),-3,2,4,ink)
  }
  ctx.restore()
}
function prop(b,d,time){
  const {x,y,r,art,price,taken,paw,hidden,broken}=b
  if(art>=7)return device(b)
  if(price){
    if(paw && !taken){
      const u=Math.min(1,d.t/d.contact)
      food(x+(d.x+.79*(d.px-120)-x)*u,y+(d.y-.79*(d.py-58)-y)*u-10*Math.sin(Math.PI*u),0,price)
    }else if(!taken){
      const goal=art===d.house?.target
      if(goal){
        halo(ctx,x,y,52,'#fff07ab3')
        ctx.strokeStyle='#ffe896'
        ctx.lineWidth=1.5
        ctx.beginPath()
        ctx.arc(x,y,27+Math.sin(time*4)*1.5,0,Math.PI*2)
        ctx.stroke()
        label('▼',x,y-29+Math.sin(time*4)*2,14,'#ffe896')
      }
      food(x,y,time,price)
      box(x-(goal?33:18),y+16,goal?66:36,18,9,goal?'#ffda74':'#102835e6')
      label(goal?'目标 '+price:price,x,y+29,12,goal?'#492211':cream)
    }
    return
  }
  if(art===3)return crate(x,y,hidden)
  if(broken)return label('✧ ˚ ◇',x,y,14,'#fff')
  oval(x,y+5,r+2,r,'#08182d5c')
  if(art===4){
    if(!paint(ctx,4,x+2,y,28,24)){
      oval(x+9,y,8,8,ink)
      oval(x+9,y,6,6,cream)
      box(x-10,y-9,21,22,5,ink)
      box(x-8,y-7,17,18,4,'#fff5e2')
      oval(x,y-6,8,4,'#945438')
    }
    if(d.house && picker.selectedIndex===7){
      oval(x+10,y-10,3,3,'#ed002c')
      if(b.charge)label('♪',x,y-18,17,ink)
    }
  }else{
    if(paint(ctx,art,x,y-2,2*r+4,2*r+5))return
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
function owner({x,y,angle:a,mode},time){
  const vx=Math.cos(a),vy=Math.sin(a),chase=mode===2
  const step=Math.sin(time*(chase?19:10))
  const cx=x+vx*3,cy=y-6+vy*3+Math.abs(step)*1.5
  oval(x,y+11,21,11,'#130e2c66')
  for(const side of [-1,1]){
    oval(x+8*side,y+13+step*side*3,6,5,'#3c2431')
    oval(x+8*side,y+11+step*side*3,6,4,'#a87562')
  }
  oval(x,y,20,18,'#362039')
  oval(x,y,18,16,chase?'#d75253':'#8672bc')
  oval(x+vx*5,y+4,11,9,'#ded7f4')
  oval(x,y-9,16.5,16.5,'#39233a')
  oval(x-6,y-22,8,7,'#582c32')
  oval(x-7,y-24,5,3,'#854036')
  oval(x,y-10,15,14,'#6c3736')
  oval(cx,cy,12.5,11.5,'#ffbb86')
  oval(cx,cy-1,11.8,10,'#ffdaab')
  oval(cx-5,cy-10,8,4,'#693636')
  oval(cx+4,cy-10,5,4,'#693636')
  for(const i of [-1,1]){
    oval(cx+8*i,cy+4,2.7,1.6,'#f69376')
    oval(cx+5*i+vx*2,cy+vy*2,1.7,2.6,ink)
    if(chase)oval(cx+5*i+vx*2,cy-4+vy*2,3,1,ink)
  }
  // A lamp on the leading edge also shows facing direction in a blackout.
  oval(x+18*vx,y+18*vy,7,7,'#513240')
  oval(x+19*vx,y+19*vy,5.2,5.2,'#ee9840')
  oval(x+20*vx,y+20*vy,4,4,'#fff7bd')
  if(mode){
    oval(x+16,y-25,11,11,chase?'#bf2441':'#244757')
    label(['','♪','!','?'][mode],x+16,y-19,16,cream)
  }
}


function reactions(){
  let prev, heading, jump=0, snack=0, skid=0, marks=[]
  return (d,hidden)=>{
    const t=d.elapsed, dt=t-(prev?.elapsed??0)
    if(!prev || dt<=0 || d.state!==1 || hidden || prev.hidden){
      heading=null
      if(dt<=0)prev=null
      jump=snack=skid=0
      marks=[]
    }
    const vx=prev?(d.x-prev.x)/dt:0, vy=prev?(d.y-prev.y)/dt:0
    const speed=Math.hypot(vx,vy)
    if(d.chases>(prev?.chases??0) && d.state===1 && !hidden)jump=t+.38
    if(!hidden && d.cargo.length>(prev?.cargo.length??0) && d.cargo.at(-1)===250)snack=t+.75
    if(heading?.speed>140 && speed>30 && (vx*heading.vx+vy*heading.vy)<.75*speed*heading.speed && t>skid){
      skid=t+.28
      const a=Math.atan2(heading.vy,heading.vx)
      for(let i=0;i<4;i++)marks.push({t,x:d.x-10*i*Math.cos(a),y:d.y-10*i*Math.sin(a),a})
    }
    marks=marks.filter(m=>t-m.t<.65)
    for(const m of marks){
      ctx.save()
      ctx.translate(m.x,m.y)
      ctx.rotate(m.a)
      ctx.globalAlpha=.45*(1-(t-m.t)/.65)
      oval(0,0,3,3.5,ink)
      for(const y of [-3,0,3])oval(4,y,1.3,1.3,ink)
      ctx.restore()
    }
    // Compare over a short interval so fast displays can also trigger skids.
    if(!heading || t-heading.t>.09)heading={vx,vy,speed,t}
    prev={x:d.x,y:d.y,elapsed:t,cargo:d.cargo,chases:d.chases,hidden}
    d.puff=Math.sin(Math.PI*Math.max(0,jump-t)/.38)
    d.yum=snack>t
    d.lean=(skid>t ? .24*Math.sin((skid-t)*12):0)+d.load*Math.min(speed/100,1)*.14*Math.sin(t*14)
  }
}
function stack(d){
  const items=d.cargo
  if(!items.length)return
  ctx.save()
  ctx.translate(d.x-d.fx*19,Math.max(20+items.length*10,d.y-41-18*d.puff))
  ctx.rotate(d.lean*1.8)
  items.forEach((price,i)=>{
    ctx.save()
    ctx.translate(i%2?3:-2,-10*i)
    ctx.scale(.54,.54)
    food(0,0,0,price)
    ctx.restore()
  })
  ctx.restore()
}
function kitten(d,ctx){
  const oval=(...args)=>ellipse(ctx,...args)
  const {x,y,hx,hy,fx,fz,open,bones}=d
  oval(x,y,27,8,'#13233466')
  ctx.save()
  ctx.translate(x,y-18*(d.puff||0))
  ctx.rotate(d.lean||0)
  ctx.scale(.79,-.79)
  ctx.translate(-120,-58)
  bones.sort((a,b)=>a[3]+a[7]-b[3]-b[7])
  const breed=picker.selectedIndex, coat=breeds[breed][2]
  const top=['#ffba56','#637483','#bc9572','#687580','#f6d7ad','#fcaf71','#d69b72','#be967a'][breed]
  const fur=ctx.createLinearGradient(0,55,0,hy+24)
  fur.addColorStop(0,'#ffe8ce')
  fur.addColorStop(.14,coat)
  fur.addColorStop(1,top)
  const face=ctx.createRadialGradient(hx-9,hy+11,2,hx,hy,27)
  face.addColorStop(0,top)
  face.addColorStop(.76,coat)
  face.addColorStop(1,breed===0?'#a6411c':'#342333')
  for(const outline of [true,false]){
    for(const [part,a,b,,r,c,e,,s] of bones){
      const patch=(breed===3 && (part===0||part===3)) || (breed===5 && part===1)
      const dark=(breed===5 && part===9) || (breed===7 && part===8)
      const color=outline?cream:part===7||patch?'#ffefd3':dark?ink:fur
      const pad=outline?2:0
      const n=Math.max(1,Math.ceil(Math.hypot(a-c,b-e)/3))
      ctx.beginPath()
      for(let i=0;i<=n;i++){
        const u=i/n, size=(r+(s-r)*u)*(part===0?1+d.load*.5:part===9?1+1.4*(d.puff||0):1)+pad
        const x=a+(c-a)*u,y=b+(e-b)*u
        ctx.moveTo(x+size,y)
        ctx.arc(x,y,size,0,Math.PI*2)
      }
      ctx.fillStyle=color
      ctx.fill()
      if(!outline && part===8 && s<5 && fz>0){
        ctx.fillStyle='#fa967d'
        ctx.beginPath()
        ctx.moveTo(a-4,b-3)
        ctx.lineTo(c+(a-c)*.2,e+(b-e)*.2)
        ctx.lineTo(a+4,b-3)
        ctx.fill()
      }
    }
    oval(hx,hy,outline?29:27,outline?25:23,outline?cream:face)
  }
  if(fz>-.24){
    if(breed===0||breed===2)for(const i of [-1,0,1])
      oval(hx+fx*8+7*i,hy+15,2,5,'#50291c77')
    if(breed===5||breed===3)oval(hx-10,hy+11,8,6,breed===5?ink:cream)
    if(breed===4||breed===7)oval(hx+fx*10,hy,15,11,'#503935')

    const nose=hx+fx*15
    for(const i of [-1,1]){
      const offset=fx*12+i*10.5
      if(Math.abs(offset)>21)continue
      oval(nose+4.5*i,hy-9,6.3,5.6,breed===1?'#67717c':'#ffebcb')
      ctx.strokeStyle='#fff8d5d9'
      ctx.lineWidth=1.1
      ctx.beginPath()
      for(const side of [-1,1]){
        ctx.moveTo(hx+fx*8+i*15,hy-8+side*2)
        ctx.lineTo(hx+i*32,hy-9+side*4)
      }
      ctx.stroke()
      if(d.eyes!==0 || d.yum){
        labelEye(ctx,d.yum?1:d.eyes,hx+offset,hy)
        continue
      }
      oval(hx+offset,hy+1,6.8,7.7*open+.55,'#3b2027')
      oval(hx+offset,hy+.5,6,7*open,breed===4||breed===7?'#7bdeff':'#ffcc56')
      oval(hx+offset+fx,hy+1.5,4.8,6*open,'#251a24')
      oval(hx+offset-1.6,hy+4,1.85,1.85*open,'white')
      oval(hx+offset+1.6,hy-1,1,open,'#fff8d1')
    }
    oval(nose,hy-6,3.1,2.3,'#73303b')
    oval(nose,hy-5.5,2.6,1.4,'#ff9388')
    if(d.yum || d.lick){
      const side=d.lick?8:0
      if(d.lick)oval(hx+side,hy-17,6,6,cream)
      oval(hx+fx*15+side*.6,hy-11,3,4+2*Math.sin(d.elapsed*26),'#ff7390')
    }else if(d.mouth>.1)oval(hx+fx*15,hy-11,3,4*d.mouth,'#ffa28e')
  }
  ctx.restore()
}
function labelEye(ctx,mode,x,y){
  ctx.strokeStyle='#ffdfa0'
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
  const {dotnet}=await import('./_framework/dotnet.js?v=moon1')
  tip.textContent='启动游戏引擎'
  const runtime=await dotnet.create()
  tip.textContent='加载关卡'
  const {Game}=await runtime.getAssemblyExports('Game.dll')
  const input={x:-1,y:0}
  let audio,tap,homeCue,previousCount=0
  let muted=false,alert=false,hiding=false
  const sound=document.getElementById('sound')
  function status(){
    sound.querySelector('span').textContent=muted?'声音关':audio?.state==='running'?'声音开':'开启声音'
    sound.setAttribute('aria-pressed',!muted && audio?.state==='running')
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
        const live=()=>displayed?.state===1 && !run.paused
        homeCue=score(audio,
          ()=>studio.scene===null?live() && (alert||run.trip?.lives===1):studio.scene===1,
          studio.mix,
          ()=>studio.scene===null?live() && hiding:studio.scene===2,
          ()=>studio.scene===null?live() && (displayed.house?displayed.house.acquired:displayed.value>0):studio.scene===3)
        const context=audio
        fetch('./tap.wav').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
          .then(buffer=>tap=buffer).catch(console.warn)
      }
      // Call resume in the gesture itself, including after iOS interruptions.
      audio.resume().then(status).catch(console.warn)
      status()
    }catch(error){
      sound.querySelector('span').textContent='声音不可用'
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
  let displayed
  let lastTouch
  function aim(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left-canvas.clientLeft)*360/canvas.clientWidth
    const y=(e.clientY-r.top-canvas.clientTop)*560/canvas.clientHeight
    const touch=e.pointerType==='touch'
    // When an icon disappears under a resting thumb, tiny position changes
    // must not turn that same press into a sprint towards the offset cursor.
    if(touch && lastTouch && Math.hypot(x-lastTouch.x,y-lastTouch.y)<5)return
    lastTouch=touch?{x,y}:null
    Object.assign(input,laserAim(x,y,touch,displayed))
  }
  let pointer=null
  function release(){
    pointer=null
    lastTouch=null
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
  const studio=mixer(release,()=>{muted=false;syncSound()})
  const run=campaign(Game,picker,release)
  document.addEventListener('visibilitychange',()=>{if(audio)syncSound()})
  let previousNoise=0,previousRoom=0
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
  let react=reactions()
  let pickup
  let portraitTime=0
  function portrait(canvas,dt){
    portraitTime+=Math.min(.06,dt)
    const d=decodeFrame(Game.Step(dt,-1,0))
    const c=canvas.getContext('2d')
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,120,96)
    const won=d.state===2
    kitten({...d,x:60,y:82,elapsed:portraitTime,lick:won && portraitTime>3.25},c)
    c.fillStyle='#ffda86'
    c.font='bold 22px system-ui'
    c.fillText(won?'♥':'?',88,26+3*Math.sin(portraitTime*5))
  }
  let last=performance.now()
  function frame(now){
    if(document.hidden){
      last=now
      requestAnimationFrame(frame)
      return
    }
    if(run.paused){
      const card=document.getElementById('portrait')
      if(card && portraitTime<6)portrait(card,(now-last)/1000)
      last=now
      requestAnimationFrame(frame)
      return
    }
    portraitTime=0
    const d=decodeFrame(Game.Step((now-last)/1000,input.x,input.y))
    if(d.state===2 && displayed?.state!==2 && !muted && audio?.state==='running')homeCue?.()
    if(d.state!==1 || displayed?.house?.room!==d.house?.room)pickup=null
    else if(d.cargo.length>displayed?.cargo.length)
      pickup={x:d.x,y:d.y-22,at:now,price:d.cargo.at(-1),prize:d.house?.acquired && !displayed.house.acquired}
    displayed=d
    last=now
    const {props,owners,value,weight,state,noise,nx,ny,house}=d
    alert=owners.some(o=>o.mode===2)
    const hidden=props.some(b=>b.hidden)
    hiding=hidden
    if((house?.room??0)!==previousRoom){
      react=reactions()
      previousRoom=house?.room??0
    }
    const time=now/1000
    kitchen(run.level,house?house.acquired:value>0,house,time)
    if(house && run.level===1 && !hidden)tracks(ctx,d,time)
    drawVision(ctx,owners)
    for(const b of props)prop(b,d,time)
    if(noise>0){
      ctx.strokeStyle='#fff5c5'
      ctx.lineWidth=3
      ctx.beginPath()
      ctx.arc(nx,ny,13+60*(.8-noise),0,Math.PI*2)
      ctx.stroke()
      label('♪',nx,ny-19,19,ink)
    }
    react(d,hidden)
    for(const person of owners)owner(person,d.elapsed)
    if(!hidden){
      if(house?.ghost)ctx.globalAlpha=.56
      kitten(d,ctx)
      ctx.globalAlpha=1
      stack(d)
      if(d.puff>.1)label('!',d.x+23,Math.max(46,d.y-65),23,'#be3926')
      if(d.yum)label('♥',d.x-24,Math.max(46,d.y-56),18,'#c53953')
      if(d.sleeping)label('Z',d.x+18,d.y-64,16,cream)
    }
    if(pickup && now-pickup.at<650){
      const age=(now-pickup.at)/650
      sparkle(ctx,pickup.x,pickup.y,age)
      const x=Math.max(50,Math.min(310,pickup.x)),y=Math.max(65,pickup.y-47-22*age)
      ctx.globalAlpha=Math.min(1,(1-age)*4)
      box(x-45,y-15,90,21,10,'#162536db')
      label((pickup.prize?'得手 ':'')+'+'+pickup.price,x,y,14,'#ffdf7e')
      ctx.globalAlpha=1
    }
    if(input.x>=0&&state===1&&!house?.entering)laser(input.x,input.y,now)
    const count=house?.taken??props.filter(b=>b.taken).length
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
    let message
    if(house){
      const status=house.entering?'移开红点':hidden?'藏好了':house.scale<1?'慢动作 '+Number((house.scale*100).toFixed(1))+'%':
        house.ghost?'隐身':alert?'被发现了':''
      if(status){
        box(240,521,112,26,10,alert?'#a73538':ink)
        label(status,296,539,13,cream)
      }
      if(house.dark){
        box(8,54,78,24,10,ink)
        label('熄灯 '+Math.ceil(house.dark)+' 秒',47,70,12,cream)
      }
      message=adventureHint(d,run.trip,hidden,alert)
    }else message=!state?hints[(run.level-1)%hints.length]:
      hidden?'藏好了，拖动离开纸箱':alert?'被发现了！躲到家具后面':
      noise>0?'响声会引来附近的主人':d.safe?'猫窝安全 · 拖动红点出发':
      value?'带回猫窝，或继续拿 · 越重跑得越慢':
      props.some(b=>b.art===3)?'纸箱旁松手藏身 · 碰杯引开主人':'把红点停在食物上，猫咪会伸爪拾取'
    run.update(d)
    if(run.objective)message=run.objective+'\n'+(state?message:'拖动红点出发 · 松手停下')
    if(tip.textContent!==message)tip.textContent=message
    requestAnimationFrame(frame)
  }
  tip.textContent='绘制小猫'
  frame(last)
}

function adventureHint(d,trip,hidden,alert){
  const h=d.house
  const {stage,mask}=trip
  const target=['小鱼干','三文鱼','黄金罐头'][h.target]
  const goal=h.acquired?(h.room?'走左门，原路返回':'按住猫窝，带'+target+'回家'):
    h.room===h.count-1?'按住'+target+'，等猫伸爪':'走右门，去偷'+target
  const task=goal+'  ·  本关 '+(d.value+d.deposit)
  const device=d.props.find(b=>b.charge>0)
  const hint=h.entering?'已过门，移动红点继续':hidden?(h.cache?'本室藏箱已得 '+h.cache+' · 拖动离开':'纸箱里时间正常，拖动离开'):
    device?'保持红点不动，等圆环充满':alert?'绕到桌后，或在纸箱旁松手':
    h.acquired?(stage===1?(h.taken===2?'厨房搬空啦，快回窝！':'还可以去偷三文鱼，搬空多得一星'):'松手可以放慢时间，留意巡逻路线'):
    stage===1?'拖动红点带猫走 · 拿到鱼后回窝':
    h.room && detour(trip)?detour(trip):
    stage===2?(h.room?'按住铃铛引开主人，绕开扇形视野':'先按住铃铛，可引开隔壁主人'):
    stage===3?'按住闪电关灯'+(collected(sets[3],mask)>=2?' · 金罐已消音':' · 金罐落袋会响'):
    d.props.some(b=>b.art===9)?'红点停在扫地机上，它会向右撞杯':
    '红点停在机关上触发 · 纸箱旁松手躲藏'
  return task+'\n'+hint
}
