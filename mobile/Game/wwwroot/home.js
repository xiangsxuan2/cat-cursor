import {places} from './journey.js?v=moon1'

const key='kitchen.home.v1'
const prizes=['绒布沙发','水族箱','皇家皇冠']
const validNumber=x=>Number.isSafeInteger(x)&&x>=0
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const maxStars=places.length*3
const starCount=ratings=>ratings.reduce((total,n)=>total+n,0)

function starBook(ratings){
  const count=starCount(ratings)
  const complete=count===maxStars
  return `
    <details class="home-stars${complete?' complete':''}">
      <summary>
        <span>集星册</span>
        ${complete?'<strong>✦ 九关满星 ✦</strong>':`<progress value="${count}" max="${maxStars}" aria-hidden="true"></progress>`}
        <span>★ ${count} / ${maxStars}</span>
      </summary>
      <ol>${ratings.map((n,i)=>`
        <li class="${n===3?'perfect':''}" aria-label="第 ${i+1} 关 ${places[i]}，${n?n+' 星':'暂无记录'}">
          <span>${i+1} ${places[i]}</span>
          <div aria-hidden="true">${'★'.repeat(n)}${'☆'.repeat(3-n)}</div>
        </li>`).join('')}</ol>
      <small>带回目标、全程没被发现、搬空食物各得一星。安全撤离时，记录每关单次最高星数。</small>
    </details>`
}

export function createHome(breeds){
  const validCat=id=>validNumber(id)&&id<breeds.length
  function validRun(run){
    return [3,6,9].includes(run?.stages)&&validNumber(run.amount)&&validCat(run.breed)
      &&validNumber(run.lives)&&run.lives>=1&&run.lives<=9&&validNumber(run.stars)
  }
  function validHouse(h){
    return validNumber(h?.total)&&Array.isArray(h.cats)&&h.cats[0]===0
      &&h.cats.length<=breeds.length&&h.cats.every(validCat)&&new Set(h.cats).size===h.cats.length
      &&Array.isArray(h.shelf)&&h.shelf.length<=prizes.length
      &&h.shelf.every((item,i)=>validNumber(item?.count)&&item.count>0
        &&[item.first,item.best].every(run=>validRun(run)&&run.stages>i*3))
  }
  let house={total:0,cats:[0],shelf:[],ratings:places.map(()=>0)}
  const pending=[]
  let saved=refresh()
  // Another tab may have banked since this page opened. Replay only our
  // unsaved cash-outs on top of the latest snapshot, never the old total.
  function refresh(){
    let raw,data
    try{raw=localStorage.getItem(key)}catch{return false}
    try{data=JSON.parse(raw)}catch{} // replace corrupt data on the next save
    if(validHouse(data)){
      house=data
      // Older saves only contain run totals. Leave unrecorded rooms blank.
      const scores=Array.isArray(data.ratings)&&data.ratings.length===places.length?data.ratings:[]
      house.ratings=places.map((_,i)=>validNumber(scores[i])&&scores[i]<=3?scores[i]:0)
      for(const run of pending)collect(run)
    }
    return true
  }

  // Only a successful cash-out enters the permanent collection. Keep two
  // memories per object, so the save stays small even after many adventures.
  function collect({ratings,...run}){
    const {stages,amount,breed}=run
    const rewards=[]
    house.total=Math.min(Number.MAX_SAFE_INTEGER,house.total+amount)
    for(let i=0;i<stages/3;i++){
      const item=house.shelf[i]
      if(!item){
        house.shelf.push({count:1,first:run,best:run})
        rewards.push(prizes[i])
      }else{
        item.count++
        if(amount>item.best.amount)item.best=run
      }
    }
    const newcomers=[breed,...breeds.keys()].filter(id=>!house.cats.includes(id))
    for(const id of [...new Set(newcomers)].slice(0,stages/3)){
      house.cats.push(id)
      rewards.push(breeds[id][0]+'入住')
    }
    if(ratings){
      const before=starCount(house.ratings)
      ratings.forEach((n,i)=>house.ratings[i]=Math.max(house.ratings[i],n))
      const after=starCount(house.ratings)
      if(after>before)rewards.push(after===maxStars?'★ 九关满星':'集星册 +'+(after-before)+' 星')
    }
    return rewards.join(' · ')||'已把这次冒险记进家园'
  }

  function bank({stages,amount,breed,lives,stars,ratings}){
    const run={stages,amount,breed,lives,stars}
    if(!validRun(run))throw new RangeError('无效的撤离记录')
    if(ratings!==undefined){
      if(!Array.isArray(ratings)||ratings.length!==stages)throw new RangeError('无效的关卡星数')
      run.ratings=[...ratings]
      if(!run.ratings.every(n=>Number.isInteger(n)&&n>=1&&n<=3)||starCount(run.ratings)!==stars)
        throw new RangeError('无效的关卡星数')
    }
    const readable=refresh()
    const summary=collect(run)
    pending.push(run)
    saved=false
    // A failed read must not overwrite a possibly newer save.
    if(readable)try{
      localStorage.setItem(key,JSON.stringify(house))
      pending.length=0
      saved=true
    }catch{}
    return summary
  }

  function open(release,onClose){
    release()
    saved=refresh()&&!pending.length
    const panel=document.getElementById('panel')
    panel.classList.add('home-page')
    panel.innerHTML=`
      <div class="home-head"><h2>猫咪家园</h2><span>${house.cats.length} 只猫 · ${house.total} 金币</span></div>
      <div class="home-room">
        <canvas width="720" height="600" aria-label="猫咪家园，拖动激光逗猫，轻点猫咪或展品"></canvas>
        <div class="home-album">
          <div class="home-prizes">${prizes.map((name,i)=>
            '<button>'+name+'<small>'+(house.shelf[i]?'带回 '+house.shelf[i].count+' 次':'第 '+3*(i+1)+' 关')+'</small></button>'
          ).join('')}</div>
          <div class="home-note" role="status"></div>
          ${starBook(house.ratings)}
        </div>
      </div>
      <div class="actions"><span>${saved?'家园保存在此浏览器':'无法存档，仅本页有效'}</span><button>返回</button></div>`
    const canvas=panel.querySelector('canvas')
    const note=panel.querySelector('.home-note')
    const book=panel.querySelector('.home-stars')
    book.ontoggle=()=>{
      if(book.open && panel.open)panel.scrollTop=panel.scrollHeight
    }
    const buttons=panel.querySelectorAll('.home-prizes button')
    function show(text,selected=-1){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',selected===i))
      note.textContent=text
    }
    function memory(run){
      return breeds[run.breed][0]+' · '+run.amount+' 金币 · '+run.stars+' 星 · 剩 '+run.lives+' 命'
    }
    function inspect(i){
      const item=house.shelf[i]
      show(item?'首获  '+memory(item.first)+'\n最佳  '+memory(item.best)
        :'到达第 '+(i+1)*3+' 关或更远后安全撤离\n'+['猫咪就有沙发睡了','带回小鱼，陪猫咪看泡泡','把皇冠放上荣誉架'][i],i)
    }
    buttons.forEach((button,i)=>button.onclick=()=>inspect(i))
    show('拖动红点逗猫，轻点猫咪或展品。\n'+(house.shelf.length?'下次撤离还能刷新收藏记录。':'第 3 关安全撤离，带回沙发和新伙伴。'))
    const stop=playRoom(canvas,house,breeds,inspect,show)
    function close(){
      stop()
      panel.classList.remove('home-page')
      panel.onclose=panel.oncancel=null
      panel.close()
      onClose?.()
    }
    panel.querySelector('.actions button').onclick=close
    panel.oncancel=e=>{e.preventDefault();close()}
    // A queued close event from the previous menu may arrive after showModal.
    panel.onclose=()=>{if(!panel.open)close()}
    panel.showModal()
    panel.scrollTop=0
  }
  return {open,bank,get total(){return house.total},get cleared(){return house.shelf.length===3},get saved(){return saved}}
}

const ink='#243b41', cream='#fff2cc', gold='#ffc649'
function brushes(c){
  function rect(x,y,w,h,r,color){
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function oval(x,y,w,h,color){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,2*Math.PI)
    c.fill()
  }
  function triangle(x,y,w,h,color){
    c.fillStyle=color
    c.beginPath()
    c.moveTo(x-w,y)
    c.lineTo(x,y-h)
    c.lineTo(x+w,y)
    c.fill()
  }
  return {c,rect,oval,triangle}
}

function crown({oval,rect,triangle},t){
  oval(180,42,31,26,'#ffea803e')
  for(const x of [165,180,195]){
    const h=x===180?29:22
    triangle(x,57,9,h,gold)
    oval(x,57-h,3.5,3.5,cream)
  }
  rect(158,50,44,13,3,'#db8234')
  rect(158,50,44,9,2,gold)
  oval(180,52,5,6,'#bc4155')
  oval(179,50,2,2,cream)
  oval(207,31,2,3+2*Math.sin(t*4),cream)
}

function room(paint,level,t,crownInUse){
  const {rect,oval}=paint
  // Striped wallpaper, moonlit window and planked floor.
  rect(0,0,360,108,0,'#83bdab')
  for(let x=0;x<360;x+=24)rect(x,0,12,108,0,'#98cbb2')
  rect(0,95,360,14,0,'#8a5240')
  rect(0,95,360,6,0,'#ffce8c')
  for(let i=0;i<7;i++){
    const y=108+30*i
    rect(0,y,360,30,0,i%2?'#edb878':'#f9c985')
    for(let x=i%2?28:110;x<360;x+=164){
      rect(x,y,2,30,1,'#bb764740')
      oval(x+18,y+10,10,1.5,'#bb764735')
    }
  }
  rect(24,12,94,59,8,cream)
  rect(28,16,86,51,5,'#20415b')
  oval(49,35,12,12,'#ffda88')
  oval(54,31,11,11,'#20415b')
  for(const x of [34,63,82,93,106])oval(x,25+(x*11)%31,1,1,cream)
  rect(69,13,4,55,1,cream)
  rect(18,66,106,7,3,'#b76c4b')

  // Mementos on the mantel. A portrait hangs here until the final heist.
  rect(139,68,82,9,3,'#8a5240')
  rect(136,64,88,7,3,'#ffd991')
  if(level===3&&!crownInUse){
    crown(paint,t)
  }else{
    rect(155,18,50,46,5,'#ab6543')
    rect(159,22,42,38,3,cream)
    oval(180,47,10,7,'#d57a49')
    for(let i=0;i<4;i++)oval(168+i*8,39-(i%3?5:0),3,4,'#d57a49')
  }
  rect(268,51,65,17,6,'#b76c4b')
  for(let i=0;i<5;i++)oval(276+i*12,42+(i-2)**2*2,10,20-i%2*7,i%2?'#559a68':'#347563')

  // Rug, basket, yarn.
  oval(181,208,128,58,'#a0664633')
  oval(181,202,127,57,'#347369')
  oval(181,202,121,51,'#ffde9a')
  oval(181,202,117,48,'#57a692')
  for(let i=0;i<40;i++)oval(181+108*Math.cos(i*.157),202+41*Math.sin(i*.157),2,1.6,'#b4dfb7')
  oval(55,256,37,22,'#8c483b')
  oval(55,252,36,21,'#ed835c')
  oval(55,251,29,15,'#b44e42')
  const yarn=306+6*Math.sin(t*2)
  oval(yarn,257,17,6,'#603c4538')
  oval(yarn,246,15,15,'#c34858')
  for(const y of [239,245,251])rect(yarn-10,y,21,3,2,'#fa8890')

  if(level>=1){
    oval(71,146,62,12,'#603c4538')
    rect(20,80,103,67,12,'#8e453e')
    rect(23,82,97,52,10,'#ee8062')
    for(const x of [33,77])rect(x,89,39,25,7,'#ffac79')
    rect(16,118,111,24,9,'#f99b65')
    for(const x of [12,112])rect(x,108,18,35,7,'#c75648')
  }
  if(level>=2){
    rect(247,107,97,40,7,'#995436')
    rect(251,119,89,22,5,'#bd7d4e')
    oval(296,129,4,4,gold)
    rect(245,65,101,51,6,ink)
    rect(249,69,93,43,4,'#68c8d1')
    rect(249,69,93,5,2,'#c0f5de')
    for(const x of [256,262,334])oval(x,106,4,9+x%6,'#208877')
    const phase=t*1.15, fish=296+22*Math.sin(phase)
    oval(fish,91,10,6,'#ff803b')
    oval(fish-Math.sign(Math.cos(phase))*10,91,3,6,gold)
    oval(fish+Math.sign(Math.cos(phase))*5,90,1.5,1.5,ink)
    for(let i=0;i<3;i++)oval(327+Math.cos(t+i)*2,107-(12*t+10*i)%30,2,2,'#ddfaff')
  }
}

function kitten(paint,cat,coat,time){
  const {c,rect,oval,triangle}=paint
  const {x,y,id,direction,moving,sleeping,playing}=cat
  const t=time+id*2, bob=moving?Math.abs(Math.sin(t*10))*4:Math.sin(t*3)
  oval(x,y,23,5,'#23464042')
  c.save()
  c.translate(x,y-bob+(sleeping?2:0))
  c.scale(direction,id===6?.8:1)
  c.lineCap='round'
  for(const edge of [true,false]){
    const pad=edge?2:0, fur=edge?cream:coat
    c.strokeStyle=fur
    c.lineWidth=6+pad*2
    c.beginPath()
    c.moveTo(-11,-9)
    c.quadraticCurveTo(-32,-6,-26,-20+6*Math.sin(t*4))
    c.stroke()
    oval(-6,-10,14+pad,10+pad,fur)
    for(const x of [-13,6])oval(x,-3,5+pad,3+pad,edge||id===3?cream:fur)
    const y=sleeping?-12:-21
    for(const x of [-4,15]){
      triangle(x,y-5,6+pad,11+pad*1.8,fur)
      if(!edge)triangle(x,y-6,3,7,'#ffa28e')
    }
    oval(6,y,16+pad,12+pad,fur)
  }
  c.translate(6,sleeping?-12:-21)
  if(id===0||id===2)for(const x of [-5,0,5])oval(x,-8,1.6,3.5,'#60332b99')
  if(id===3||id===5)oval(-7,-6,6,5,id===3?cream:ink)
  if(id===4||id===7)oval(0,0,12,9,'#503935')
  for(const x of [-5,8]){
    if(sleeping||t%3<.11)rect(x-3,-1,6,2,1,gold)
    else{
      oval(x,0,3.5,4,gold)
      oval(x+1,0,1.8,3,ink)
      oval(x,-1,1,1,'white')
    }
  }
  oval(2,4,2,1.5,'#ffa28e')
  if(playing)oval(9,12+4*Math.sin(t*9),5,4,cream)
  if(cat.washing)oval(8,6+4*Math.sin(t*6),4,5,cream)
  if(cat.crowned){
    c.save()
    c.scale(.5,.5)
    c.translate(-180,-82)
    crown(paint,t)
    c.restore()
  }
  if(sleeping||cat.petted>time){
    c.scale(direction,1)
    c.fillStyle=cat.petted>time?'#bb2d4c':ink
    c.font='bold 16px system-ui'
    c.fillText(cat.petted>time?'♥':'z',-22,-16+2*Math.sin(t*3))
  }
  c.restore()
}

function playRoom(canvas,house,breeds,inspect,show){
  const paint=brushes(canvas.getContext('2d'))
  paint.c.scale(2,2)
  const level=house.shelf.length
  const spots=[
    [175,211,'在地毯上伸懒腰'],[91,191,'正在洗脸'],
    [70,130,level?'在沙发上打盹':'在晒月亮'],[174,132,'在看收藏架'],
    [277,162,level>=2?'盯着鱼缸里的小鱼':'在闻盆栽'],
    [269,254,'在拨毛线球'],[163,275,'正在巡视家园'],[54,256,'在猫窝里打盹']
  ]
  const cats=house.cats.map((id,i)=>{
    const start=[0,2,4,7,5,3,1,6][i]
    const [x,y]=spots[start]
    return {id,start,x,y,direction:1,petted:0}
  })
  let pointer,laser,frame,time=0,last=performance.now()
  function point(e){
    const r=canvas.getBoundingClientRect()
    return {x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*300/r.height}
  }
  function tap({x,y}){
    const cat=cats.find(cat=>Math.hypot(cat.x-x,cat.y-17-y)<25)
    if(cat){
      cat.petted=time+1
      show(breeds[cat.id][0]+cat.activity+'。\n拖动红点，叫大家过来玩。')
    }else if(level&&x<130&&y>78&&y<150)inspect(0)
    else if(level>=2&&x>240&&y>60&&y<150)inspect(1)
    else if(x>132&&x<224&&y<80)inspect(2)
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointer={...point(e),id:e.pointerId}
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer?.id)return
    const {x,y}=point(e)
    if(!laser&&Math.hypot(x-pointer.x,y-pointer.y)<6)return
    const touch=e.pointerType==='touch'
    laser={x:clamp(x-(touch?25:0),12,348),y:clamp(y-(touch?40:0),12,288)}
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId!==pointer?.id)return
    if(e.type==='pointerup'&&!laser)tap(pointer)
    pointer=laser=null
  }
  function draw(now){
    const dt=clamp((now-last)/1000,0,.06)
    time+=dt
    last=now
    cats.forEach((cat,i)=>{
      // Stagger the walk around the room; reserve a separate spot for each cat.
      const index=(cat.start+Math.floor((time+i*.25)/5))%spots.length
      let [x,y,activity]=spots[index]
      if(laser){
        const angle=i*2*Math.PI/cats.length, r=7*cats.length
        x=clamp(laser.x,r+31,329-r)+r*Math.cos(angle)
        y=clamp(laser.y+15,r+50,285-r)+r*Math.sin(angle)
      }
      const dx=x-cat.x, dy=y-cat.y, distance=Math.hypot(dx,dy)
      const step=Math.min(1,dt*(laser?175:55)/Math.max(1,distance))
      cat.x+=dx*step
      cat.y+=dy*step
      if(Math.abs(dx)>1)cat.direction=Math.sign(dx)
      cat.moving=distance>1
      if(!cat.moving)cat.direction=laser&&laser.x<cat.x?-1:1
      cat.sleeping=!laser&&!cat.moving&&(index===7||(index===2&&level))
      cat.playing=laser||(!cat.moving&&index===5)
      cat.washing=!laser&&!cat.moving&&index===1
      cat.crowned=level===3&&!laser&&!cat.moving&&index===3&&time%5>2
      cat.activity=cat.moving?'在散步':cat.crowned?'戴着皇冠巡视领地':activity
    })
    room(paint,level,time,cats.some(cat=>cat.crowned))
    for(const cat of [...cats].sort((a,b)=>a.y-b.y))kitten(paint,cat,breeds[cat.id][2],time)
    if(laser){
      const {x,y}=laser
      paint.oval(x,y,12,12,'#ff204657')
      paint.oval(x,y,5,5,'#ed002c')
      paint.oval(x,y,2,2,cream)
    }
    frame=requestAnimationFrame(draw)
  }
  draw(last)
  return ()=>cancelAnimationFrame(frame)
}
