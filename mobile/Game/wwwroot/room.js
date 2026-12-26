import {ctx,box,oval,label,ink,cream,kitten} from './cat.js'
import {breeds,props,foes} from './run.js'

const gold='#ffdb65', red='#e44b49'
function ring(x,y,r,color,width=2){
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke()
}
function floor(){
  ctx.fillStyle='#b87b54'
  ctx.fillRect(0,0,360,560)
  for(let j=0;j<20;j++)for(let i=-1;i<4;i++){
    const x=i*112+j%2*56,y=j*29
    box(x,y,111,28,2,['#ebbb87','#efc792','#f4cb97'][(i+j+1)%3])
    box(x+18,y+7,38,2,1,'#b87b5426')
    oval(x+72,y+17,7,2,'#b87b5426')
  }
  box(63,180,234,234,35,'#ae6946')
  box(63,175,234,234,35,'#398687')
  box(70,182,220,220,30,'#ffe9ae')
  box(74,186,212,212,27,'#61b0a3')
  for(let i=0;i<17;i++)for(const x of [57,295])box(x,196+i*12,9,5,2,cream)
  for(const r of [82,74,38])ring(180,292,r,'#d6f5c459',4)
  for(const x of [92,268])for(const y of [204,380])label('✦',x,y+6,19,cream)
}
function item(p){
  const {x,y,kind,hp,max,flash}=p
  if(!hp){
    if(p.wait<.6)ring(x,y,18,'#fff4cc96')
    else for(let i=-1;i<=1;i++)box(x+11*i,y+i*i*5,6,4,1,'#87573d55')
    return
  }
  ctx.save()
  ctx.translate(x+Math.sin(flash*80)*flash*21,y)
  oval(1,15,kind===4?32:22,7,'#582a2750')
  const color=props[kind][3]
  const tile=(x,y,w,h,r,c)=>{box(x-2,y-2,w+4,h+4,r+2,ink);box(x,y,w,h,r,c)}
  switch(kind){
    case 0:
      ring(10,0,8,ink,7)
      ring(10,0,8,cream,3)
      tile(-12,-9,23,23,6,cream)
      oval(-1,-8,12,5,ink)
      oval(-1,-8,10,3,'#a05c3a')
      label('♥',0,10,12,red)
      break
    case 1:
      for(let i=-1;i<=1;i++){
        ctx.save()
        ctx.rotate(i*.94)
        oval(0,-14,8,15,ink)
        oval(0,-14,6,13,i?'#46ac7b':'#8ac950')
        ctx.restore()
      }
      tile(-13,-1,26,18,5,'#dc7149')
      tile(-16,-5,32,7,2,'#ffad72')
      box(-8,5,4,7,2,'#ffca91')
      break
    case 2:
      oval(0,0,30,30,'#fff5a154')
      tile(-12,10,24,6,3,'#ad6b48')
      tile(-2,-8,4,18,1,gold)
      tile(-15,-22,30,22,7,color)
      tile(-19,-6,38,7,3,gold)
      box(-10,-19,5,10,2,cream)
      break
    case 3:
      for(const i of [-15,15])box(i-3,9,6,10,2,ink)
      tile(-26,-20,52,33,5,'#41455f')
      box(-22,-16,36,25,4,color)
      label('><',-4,1,14,cream)
      for(const y of [-10,-1])oval(20,y,2,2,gold)
      break
    case 4:
      tile(-28,-20,56,31,9,color)
      for(const i of [-1,1]){
        tile(i*14-12,-16,24,20,6,'#ff9c79')
        tile(i*26-6,-5,12,21,5,color)
      }
      tile(-20,0,40,17,5,color)
      box(-18,2,36,6,2,'#ffb089')
      break
    case 5:
      tile(-21,-18,42,34,6,'#b9f3f6')
      box(-19,-10,38,24,4,color)
      oval(1,2,9,6,'#ff902b')
      oval(-9,2,4,6,gold)
      oval(5,1,1.5,1.5,ink)
      oval(12,-6,3,3,cream)
      box(-23,-21,46,6,2,ink)
  }
  if(hp<max){
    box(-16,20,32,5,2,ink)
    box(-15,21,30*hp/max,3,1,gold)
  }
  ctx.restore()
}
function enemy(e,t){
  const {id,x,y,warn,dx,dy}=e
  if(warn>0){
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+dx*168,y+dy*168)
    ctx.lineWidth=22
    ctx.strokeStyle='#e9384055'
    ctx.stroke()
    ctx.lineWidth=2
    ctx.strokeStyle='#fff2cc'
    ctx.stroke()
  }
  oval(x,y+13,18,6,'#57271755')
  const dog=id%2 && id!==3, bot=id===4
  const color=['#ad5174','#bc7545','#3979b5','#614a93','#688592','#714738'][id]
  const b=y+Math.sin(t*13)*2
  ring(x,b,18,red,4)
  oval(x,b,17,17,ink)
  oval(x,b,15,15,color)
  if(dog)for(const s of [-1,1])oval(x+s*14,b-9,6,11,'#5b342d')
  oval(x,b,12,bot?6:11,bot?ink:dog?'#ffdfa9':'#ffc294')
  if(!dog&&!bot){
    box(x-15,b-15,30,10,5,id===0?'#693e3d':ink)
    if(id)label('★',x,b-6,10,gold)
    else label('🩴',x+15,b+12,17,cream)
  }
  for(const s of [-1,1])oval(x+s*5,b,2,3,bot?red:ink)
  if(dog)oval(x,b+5,3,2,ink)
  if(e.stun>0||warn>0)label(warn>0?'!!':'✦',x,b-19,16,warn>0?red:gold)
}
export function draw(g,pose,effects){
  floor()
  for(const p of g.items)item(p)
  for(const e of g.enemies)enemy(e,g.time)
  for(const b of g.balls)label('🧶',b.x,b.y+8,23,ink)
  if(g.shield>0)ring(g.x,g.y,35,'#fffbea',3)
  if(g.skills[1])ring(g.x,g.y,g.radius,'#fffbe981')
  pose[31]=g.skills[1]*.27
  kitten(pose,g.breed,breeds[g.breed][2])
  for(const e of effects){
    const {x,y,type,u}=e
    ctx.save()
    ctx.globalAlpha=1-u*u
    if(type==='break'){
      for(let i=0;i<7;i++){
        const a=i*2.4
        box(x+Math.cos(a)*u*42,y+Math.sin(a)*u*36+u*u*38,6,6,2,i%2?cream:props[e.kind][3])
      }
      const h=y-12-u*32
      box(x-24,h-13,48,18,8,ink)
      label('+'+e.price,x,h,12,gold)
    }else if(type==='tap')label('✴',x,y+6,28,cream)
    else if(type==='hurt'){
      ring(x,y,28+40*u,red,5)
      label('−1 ♥',x,y-26-26*u,19,red)
    }else if(type==='alert'){
      box(84,58,192,28,14,ink)
      label(foes[e.id]+' 来了！',180,77,15,gold)
    }else{
      ring(x,y,e.r*u,type==='ring'?gold:cream,5*(1-u))
      if(type==='meow')label('喵！',x,y-40,24,ink)
    }
    ctx.restore()
  }
  box(0,0,360,54,0,ink)
  label('♥ '+g.hp+' / '+g.maxHP,43,23,15,'#ff928a')
  label('Lv.'+g.level,111,23,15,cream)
  label('通缉',196,23,12,cream)
  for(let i=0;i<6;i++)label('★',226+22*i,24,19,i<g.enemies.length?gold:'#506469')
  box(13,34,334,11,5,'#122a34')
  box(14,35,Math.min(1,g.xp/g.need)*332,9,4,'#7ee4b3')
  if(g.mode==='ready'){
    box(63,253,234,55,16,ink)
    label('按住拖动，靠近就拍！',180,276,17,gold)
    label('拆 4 件升级  ·  躲开红圈追兵',180,296,12,cream)
  }else if(g.streak>0 && g.combo>1){
    box(135,55,90,24,12,ink)
    label(g.combo+' 连拆！',180,72,14,gold)
  }
}
