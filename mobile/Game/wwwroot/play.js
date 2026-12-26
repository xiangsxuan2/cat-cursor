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
function fish(x,y,t){
  oval(x,y+12,16,4,'#244d452b')
  ctx.save()
  ctx.translate(x,y+Math.sin(t*4+x)*3)
  ctx.rotate(-.31)
  oval(0,0,23,23,'#fffbd357')
  for(const [c,r] of [[cream,3],[ink,1],['#ff9149',-1]]){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.moveTo(-5+r,0)
    ctx.lineTo(-17-r,-9-r)
    ctx.lineTo(-17-r,9+r)
    ctx.fill()
    oval(3,0,13+r,9+r,c)
  }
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
  for(const y of [168,320]){
    box(0,y-20,360,40,0,'#41756b22')
    for(let x=10;x<360;x+=21)box(x,y,10,2,1,'#f7ffd895')
  }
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
  label('午夜厨房',173,24,15,'#76462f')
  oval(180,502,66,41,ready?'#fff473':'#497f72')
  oval(180,498,61,37,'#e58d61')
  oval(180,495,55,31,'#ffca87')
  oval(180,494,47,25,'#b66b50')
  label('回窝',180,511,13,cream)
}
// Game.Step returns 11 gameplay values, 5 fish positions, 9 animation values, then bones.
function reaction(d){
  const [x,y,elapsed,state,mask,,hx,hy]=d
  const [id,t,px,py,heading,,,,contact,sleeping]=d.slice(21,30)
  const headX=x+.79*(hx-120), top=y-.79*(hy-58)-25
  if(id>=0){
    const ax=x+.79*(px-120), ay=y-.79*(py-58)
    const sx=d[11+2*id], sy=d[12+2*id]
    if(!(mask & (1<<id))){
      const u=t/contact
      fish(sx+(ax-sx)*u,sy+(ay-sy)*u-10*Math.sin(Math.PI*u),0)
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
    box(sx-16,badgeY,32,22,11,ink)
    label('+1',sx,badgeY+16,15,'#ffdb68')
    ctx.restore()
  }
  if(sleeping){
    const u=t%1
    label('Z',headX+14+u*8,top-15*u,12+6*u,ink)
  }else if(state===2){
    label('♥',headX+18,top-6*Math.sin(t*5),22,'#e44c57')
  }else if(state===3 && elapsed<45){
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
  ctx.translate(x,y)
  ctx.scale(.79,-.79)
  ctx.translate(-120,-58)
  const bones=[]
  for(let i=30;i<d.length;i+=9)bones.push(d.slice(i,i+9))
  bones.sort((a,b)=>a[3]+a[7]-b[3]-b[7])
  for(const outline of [true,false]){
    for(const [part,a,b,,r,c,e,,s] of bones){
      const color=outline?cream:part===7?'#ffe8bf':ink
      const pad=outline?2:0
      const n=Math.max(1,Math.ceil(Math.hypot(a-c,b-e)/3))
      for(let i=0;i<=n;i++){
        const u=i/n, size=r+(s-r)*u+pad
        oval(a+(c-a)*u,b+(e-b)*u,size,size,color)
      }
    }
    oval(hx,hy,outline?27:25,outline?23:21,outline?cream:ink)
  }
  if(fz>-.24){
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
    if(!window.AudioContext)return
    if(!audio){
      audio=new AudioContext()
      fetch('./tap.wav').then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b))
        .then(buffer=>tap=buffer).catch(console.warn)
    }
    if(audio.state==='suspended')audio.resume().catch(console.warn)
  }
  function aim(e){
    const rect=canvas.getBoundingClientRect()
    input.x=Math.max(0,(e.clientX-rect.left-4)*360/canvas.clientWidth)
    input.y=(e.clientY-rect.top-4)*560/canvas.clientHeight+22
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    aim(e)
    enableSound()
  }
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))aim(e)}
  canvas.onlostpointercapture=()=>input.x=-1
  window.onblur=()=>input.x=-1
  document.querySelector('button').onclick=()=>{input.x=-1; Game.Reset()}
  let last=performance.now()
  Game.Reset()
  function frame(now){
    const d=Game.Step((now-last)/1000,input.x,input.y)
    last=now
    const [,,elapsed,state,mask,rx]=d
    kitchen(now/1000,mask===31)
    let count=0
    for(let i=0;i<5;i++){
      if(mask&(1<<i))count++
      else if(i!==d[21])fish(d[11+2*i],d[12+2*i],now/1000)
    }
    robot(rx,320)
    robot(360-rx,168)
    kitten(d)
    reaction(d)
    if((mask & ~previousMask) && tap){
      const source=audio.createBufferSource()
      source.buffer=tap
      source.connect(audio.destination)
      source.start()
    }
    previousMask=mask
    document.querySelector('#time').textContent=Math.max(0,Math.ceil(45-elapsed))+' 秒'
    document.querySelector('#score').textContent='鱼干 '+count+'/5'
    tip.textContent=state>=2?'点右侧按钮再来一局':mask===31?'收齐啦！快回橙色猫窝':'拖动小猫捡鱼干，躲开机器人'
    if(!state || state>=2){
      const msg=!state?'按住拖动 · 捡齐回窝':state===2?'满载而归！':elapsed>=45?'天亮啦！':'被机器人抓住啦！'
      box(82,215,196,42,21,ink)
      label(msg,180,242,17,cream)
    }
    requestAnimationFrame(frame)
  }
  frame(last)
}
start().catch(e=>{tip.textContent='加载失败，请刷新页面';console.error(e)})
