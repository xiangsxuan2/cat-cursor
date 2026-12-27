// The floor and props are painted at different resolutions. All coordinates
// returned to the game stay in its 360 x 560 simulation space.
const atlas=new Image()
atlas.src='./art/props.png'
const floors=[]
function backdrop(id){
  if(floors[id])return floors[id]
  const image=new Image()
  image.decoding='async'
  image.src='./art/'+['kitchen','hotel','vault'][id]+'.jpg'
  return floors[id]=image
}
// Tight source rectangles, named by game Art id (bed = 10).
const sprites=[
  [13,33,188,137],[214,36,198,131],[436,29,172,152],
  [205,210,213,196],[10,443,185,164],[6,211,191,201],
  [433,214,175,190],[431,439,179,167],null,null,[203,437,212,176]
]
export function paint(ctx,art,x,y,w,h){
  if(!atlas.complete || !atlas.naturalWidth)return false
  ctx.drawImage(atlas,...sprites[art],x-w/2,y-h/2,w,h)
  return true
}

export function halo(ctx,x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,color)
  light.addColorStop(1,'transparent')
  ctx.fillStyle=light
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

export function floor(ctx,level,house,time){
  const chapter=house?Math.floor((level-1)/3):0
  const image=backdrop(chapter)
  if(house && (level===3 || level===6))backdrop(chapter+1)
  if(!image.complete || !image.naturalWidth)return false
  ctx.drawImage(image,0,0,360,560)
  if(house?.room){
    ctx.fillStyle=house.room===1?'#526ec42b':'#ffc06621'
    ctx.fillRect(0,52,360,508)
  }
  if(house?.dark){
    ctx.fillStyle='#00132fa8'
    ctx.fillRect(0,0,360,560)
  }
  // Dust lit by the window. Use the clock rather than spawning particles.
  ctx.save()
  ctx.fillStyle='#fff4c4'
  for(let i=0;i<18;i++){
    const phase=i*41+time*.75
    const x=26+(i*113)%290+5*Math.sin(phase*.6)
    const y=72+(i*73)%458+9*Math.cos(phase*.4)
    ctx.globalAlpha=.28+.26*Math.sin(phase)
    ctx.beginPath()
    ctx.arc(x,y,i%3===0?1.15:.65,0,Math.PI*2)
    ctx.fill()
  }
  ctx.restore()
  return true
}

// A short burst in real time stays readable even if the player immediately
// releases the laser and the simulation slows down.
export function sparkle(ctx,x,y,age){
  ctx.save()
  for(let i=0;i<9;i++){
    const angle=i*2*Math.PI/9
    const distance=18+(i%2?26:37)*Math.sqrt(age)
    const size=(i%3?3.2:5)*(1-age)
    ctx.fillStyle=i%2?'#fffacf':'#ffcf5a'
    ctx.beginPath()
    const cx=x+Math.sin(angle)*distance,cy=y+Math.cos(angle)*distance-10*age
    ctx.moveTo(cx-size,cy)
    ctx.lineTo(cx,cy-1.65*size)
    ctx.lineTo(cx+size,cy)
    ctx.lineTo(cx,cy+1.65*size)
    ctx.fill()
  }
  ctx.restore()
}

// The first mission has an unobstructed path between the nest and the fish.
// Never suggest a straight line through furniture on the later maps.
export function tracks(ctx,d,time){
  const h=d.house
  const fish=d.props.find(b=>b.art===h.target)
  if(!fish || d.state>1 || d.chases || d.x<92 || d.x>232 || d.y<fish.y-10)return
  const fromX=h.acquired?fish.x:180,fromY=h.acquired?fish.y:496
  const dx=(h.acquired?180:fish.x)-fromX,dy=(h.acquired?496:fish.y)-fromY
  ctx.save()
  ctx.translate(fromX,fromY)
  ctx.rotate(Math.atan2(dy,dx)+Math.PI/2)
  const distance=Math.hypot(dx,dy)
  const traveled=((d.x-fromX)*dx+(d.y-22-fromY)*dy)/distance
  ctx.fillStyle='#fff2bd'
  for(let j=0;j<5;j++){
    const along=distance*(.28+.11*j)
    if(along<traveled+25)continue
    ctx.globalAlpha=.48+.33*Math.sin(time*4-j*1.1)
    const x=j%2?5:-5
    ctx.beginPath()
    ctx.ellipse(x,-along,4.1,3.3,0,0,2*Math.PI)
    for(const side of [-1,0,1]){
      ctx.moveTo(x+side*3.9,-along-5)
      ctx.arc(x+side*3.9,-along-6+Math.abs(side)*1.4,1.6,0,Math.PI*2)
    }
    ctx.fill()
  }
  ctx.restore()
}
