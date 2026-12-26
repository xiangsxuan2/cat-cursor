export const breeds=[
  ['大橘','重爪 · 每次多打 1 点','#cd692a'],
  ['黑猫','隐身 · 挨抓后多 1 秒无敌','#243b41'],
  ['狸花','跑酷 · 移速快 25%','#705342'],
  ['奶牛','拆家王 · 自带连锁爆破','#29353b'],
  ['布偶','撒娇 · 多两颗心','#a18975'],
  ['三花','招财 · 账单多 50%','#b25836'],
  ['短腿','踩奶 · 出爪快 25%','#916044'],
  ['暹罗','大嗓门 · 自带震退声波','#63504c']
]
export const skills=[
  ['猫猫拳','每爪伤害 +1，拍得更快','拳'],
  ['巨橘化','体型变大，拍击范围 +10','胖'],
  ['毛线球','多一颗弹射拆家的毛线球','球'],
  ['连环炸','拆碎家具时炸伤周围家具','爆'],
  ['河东狮喵','定时震退追兵，震碎家具','喵'],
  ['九条命','生命上限 +1，立即恢复 2 心','心']
]
export const foes=['拖鞋主人','看门狗','保安','捕猫队','暴走扫地机','闪电狗']
export const props=[
  ['杯子',1,80,'#63bcd1'],['花盆',2,160,'#60ba80'],['台灯',2,290,'#ffb943'],
  ['电视',4,1800,'#6172a4'],['沙发',5,2400,'#ef8063'],['鱼缸',3,680,'#59b8d5']
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const random=n=>Math.floor(Math.random()*n)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export class Run {
  constructor(breed){
    this.breed=breed
    this.mode='ready'
    this.x=180
    this.y=338
    this.heading=-1.6
    this.hp=this.maxHP=breed===4?7:5
    this.level=1
    this.xp=this.score=this.time=this.broken=this.combo=this.record=0
    this.cool=this.shield=this.roar=this.speed=this.streak=0
    this.skills=[0,0,0,+(breed===3),+(breed===7),0]
    this.enemies=[]
    this.balls=[]
    this.events=[]
    this.items=[]
    const layout=[1,3,0,2, 0,4,1,5, 3,2,0,1, 5,0,2,4, 1,4,5,0, 2,0,3,1]
    layout.forEach((kind,i)=>{
      const p={x:46+89*(i%4),y:99+82*Math.floor(i/4)}
      this.spawn(p,kind)
      this.items.push(p)
    })
  }
  get need(){return Math.min(24,4+(this.level-1)*2)}
  get radius(){return 48+10*this.skills[1]}
  spawn(p,kind){
    p.kind=kind
    p.hp=p.max=props[kind][1]+Math.floor(this.broken/95)
    p.wait=p.flash=0
  }
  hit(p,power,depth=0){
    if(!p.hp)return
    p.hp=Math.max(0,p.hp-power)
    p.flash=.15
    if(p.hp)return
    this.broken++
    this.combo=this.streak>0?this.combo+1:1
    this.record=Math.max(this.combo,this.record)
    this.streak=2
    const price=Math.round(props[p.kind][2]*(this.breed===5?1.5:1)*(1+.1*Math.min(10,this.combo-1)))
    this.score+=price
    this.xp++
    p.wait=3+Math.random()*2
    this.events.push({...p,type:'break',price})
    if(this.skills[3] && depth<2){
      const r=96+this.skills[3]*5
      this.events.push({...p,type:'ring',r})
      for(const q of this.items)if(q.hp && distance(p,q)<r)this.hit(q,this.skills[3],depth+1)
    }
  }
  offer(){
    this.mode='choice'
    const pool=this.skills.flatMap((v,i)=>v<4||i===0||i===5?[i]:[])
    this.options=[]
    while(this.options.length<3 && pool.length)this.options.push(...pool.splice(random(pool.length),1))
    if(this.options.length<3)this.options.push(6)
  }
  choose(i){
    if(this.mode!=='choice'||!this.options.includes(i))return
    this.xp-=this.need
    this.level++
    if(this.level%5===0)this.hp=Math.min(this.maxHP,this.hp+1)
    if(i===6)this.score+=50000
    else this.skills[i]++
    if(i===2)this.balls.push({x:this.x,y:this.y,vx:165+random(70),vy:random(2)?213:-213,last:null})
    if(i===4)this.roar=0
    if(i===5)this.hp=Math.min(++this.maxHP,this.hp+2)
    this.shield=Math.max(this.shield,1.6)
    this.mode='play'
  }
  push(e){
    const a=Math.atan2(e.y-this.y,e.x-this.x)
    e.x=clamp(e.x+105*Math.cos(a),19,341)
    e.y=clamp(e.y+105*Math.sin(a),76,537)
    e.stun=1
    e.dash=e.warn=0
  }
  chase(dt){
    const rank=[5,26,65,115,180,260].filter(n=>this.broken>=n).length
    if(rank>this.enemies.length){
      const id=this.enemies.length
      const e={id,x:this.x>180?26:334,y:this.y>280?83:524,stun:.8,dash:0,warn:0,cool:2+id*.2}
      this.enemies.push(e)
      this.events.push({...e,type:'alert'})
    }
    for(const e of this.enemies){
      if((e.stun-=dt)>0)continue
      const d=distance(this,e)||1
      let speed=[65,104,76,85,72,125][e.id]+Math.min(140,this.broken*.21)
      if(e.warn>0){
        e.warn-=dt
        if(e.warn<=0)e.dash=.38
        continue
      }
      if(e.dash>0){
        e.dash-=dt
        speed=440
        if(e.dash<=0)e.stun=.75
      }else{
        const a=Math.atan2(this.y-e.y,this.x-e.x)+(e.id===2 ? .65 : e.id===3 ? -.65 : 0)*Math.min(1,d/100)
        e.dx=Math.cos(a)
        e.dy=Math.sin(a)
        if(e.id%2===1||e.id===4){
          if((e.cool-=dt)<=0 && d<215){e.warn=.62;e.cool=3.4;continue}
        }
      }
      e.x=clamp(e.x+e.dx*speed*dt,17,343)
      e.y=clamp(e.y+e.dy*speed*dt,72,540)
      if(this.shield<=0 && distance(e,this)<29){
        this.hp--
        this.shield=this.breed===1?4:3
        this.events.push({type:'hurt',x:this.x,y:this.y})
        this.push(e)
        if(!this.hp){this.mode='over';return}
      }
    }
  }
  step(dt,target){
    this.events=[]
    this.swipe=0
    if(this.mode!=='play')return
    this.time+=dt
    this.shield-=dt
    this.streak-=dt
    this.cool-=dt
    this.roar-=dt
    const dx=target?target.x-this.x:0,dy=target?target.y-this.y:0
    const gain=Math.min(13,(this.breed===2?400:320)/Math.max(1,Math.hypot(dx,dy)))
    this.x+=dx*gain*dt
    this.y+=dy*gain*dt
    this.speed=Math.hypot(dx,dy)*gain
    if(this.speed>20)this.heading=Math.atan2(-dy,dx)
    let nearest,range=this.radius
    for(const p of this.items){
      p.flash-=dt
      const d=distance(this,p)
      if(!p.hp && (p.wait-=dt)<=0 && d>this.radius+8)this.spawn(p,random(props.length))
      if(p.hp && d<range){nearest=p;range=d}
    }
    if(nearest && this.cool<=0){
      this.cool=Math.max(.11,.36/(1+this.skills[0]*.23))*(this.breed===6?.8:1)
      this.swipe=this.skills[0]>=3?3:1+random(2)
      this.heading=Math.atan2(this.y-nearest.y,nearest.x-this.x)
      this.events.push({...nearest,type:'tap'})
      this.hit(nearest,1+this.skills[0]+(this.breed===0?1:0))
    }
    for(const ball of this.balls){
      ball.x+=ball.vx*dt
      ball.y+=ball.vy*dt
      if(ball.x<10||ball.x>350)ball.vx*=-1
      if(ball.y<65||ball.y>550)ball.vy*=-1
      const p=this.items.find(p=>p.hp && distance(ball,p)<29)
      if(p && p!==ball.last)this.hit(p,1+Math.floor(this.skills[2]/2))
      ball.last=p
    }
    const voice=this.skills[4]
    if(voice && this.roar<=0){
      this.roar=5-voice*.65
      const r=95+voice*20
      this.events.push({type:'meow',x:this.x,y:this.y,r})
      for(const e of this.enemies)if(distance(this,e)<r)this.push(e)
      for(const p of this.items)if(distance(this,p)<r)this.hit(p,voice)
    }
    this.chase(dt)
    if(this.hp && this.xp>=this.need)this.offer()
  }
}
skills.push(['天价账单','立即增加 50,000 元损失','财'])
