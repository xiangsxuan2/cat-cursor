export const places=[
  '午夜住宅','深夜厨房','豪华别墅','高级餐厅','大型超市',
  '五星酒店','皇家博物馆','神秘城堡','首富金库'
]
const rates=[1,1.2,1.5,2,3,5,8,12,20]

// The array index is the bit number passed to the game engine.
export const perks=[
  {name:'飞毛腿',description:'移动速度提高 18%'},
  {name:'轻装上阵',description:'负重造成的减速减半'},
  {name:'夜行猫',description:'主人视距缩短 25%'},
  {name:'探宝爪',description:'伸爪距离增加 16'},
  {name:'纸箱达人',description:'藏身距离增加 18'},
  {name:'无声肉垫',description:'碰撞声传播距离减半'},
  {name:'慢镜头',description:'松手后时间流速再减半'},
  {name:'灵敏激光',description:'触发机关所需时间减半'},
  {name:'长夜',description:'关灯持续时间翻倍'},
  {name:'金蝉脱壳',description:'每间房首次被抓时脱身并隐身 2 秒'},
  {name:'熄灯行动',description:'偷到目标时全屋熄灯 5 秒'},
  {name:'纸箱幻影',description:'离开纸箱后隐身 2 秒'}
]

// Card ids match the perk bits in House. A third card still grants its
// normal ability, but each bonus is awarded only once.
export const sets=[
  {name:'顺爪',cards:[0,1,3],bonus:'路过就能拿零食，目标仍需停下'},
  {name:'月影',cards:[2,8,10],bonus:'首次进入新房自动熄灯 2.5 秒'},
  {name:'寻宝',cards:[4,9,11],bonus:'每间房首次藏进纸箱多得 150 金币'},
  {name:'消音',cards:[5,6,7],bonus:'冲刺和偷目标金罐都不会发声'}
]
export function collected(set,mask){
  return set.cards.filter(id=>mask & (1<<id)).length
}

export class Journey {
  constructor(breed,seed=0){
    this.breed=breed
    this.seed=seed
    this.stage=1
    this.lives=9
    this.amount=0
    this.stars=0
    this.ratings=[]
    this.reward=0
    this.stageStars=0
    this.mask=0
    this.offers=[]
    this.phase='playing'
  }
  get multiplier(){
    return rates[this.stage-1]
  }
  lose(){
    if(this.phase!=='playing')return false
    this.lives--
    if(this.lives){
      this.phase='retry'
    }else{
      this.phase='failed'
      this.amount=0
      this.stars=0
      this.ratings=[]
      this.mask=0
    }
    return true
  }
  retry(){
    if(this.phase!=='retry')return false
    this.phase='playing'
    return true
  }
  win(value,chases,all){
    if(this.phase!=='playing' || !Number.isSafeInteger(value) || value<=0)return false
    const reward=Math.round(value*this.multiplier*(this.lives===1?1.5:1))
    if(!Number.isSafeInteger(this.amount+reward))return false
    this.reward=reward
    this.amount+=reward
    this.stageStars=1+(chases===0?1:0)+(all?1:0)
    this.stars+=this.stageStars
    this.ratings.push(this.stageStars)
    if(this.stage===places.length)this.phase='finished'
    else if(this.stage%3===0)this.phase='checkpoint'
    else this.#draft()
    return true
  }
  continueRun(){
    if(this.phase!=='checkpoint')return false
    this.#draft()
    return true
  }
  #draft(){
    this.phase='draft'
    // Give players a chance to complete an existing pair, then offer as
    // many different paths as possible before repeating any one family.
    const pick=list=>list[Math.floor(Math.random()*list.length)]
    const available=sets.map(set=>set.cards.filter(id=>!(this.mask & (1<<id))))
    const used=new Set()
    while(this.offers.length<3){
      let choices=available.filter(group=>group.length && !used.has(group))
      if(!choices.length){used.clear();continue}
      const pairs=choices.filter(group=>group.length===2)
      const group=pick(!this.offers.length && pairs.length?pairs:choices)
      const id=pick(group)
      this.offers.push(id)
      group.splice(group.indexOf(id),1)
      used.add(group)
    }
  }
  choose(id){
    if(this.phase!=='draft' || !this.offers.includes(id))return false
    this.mask|=1<<id
    this.offers=[]
    this.stage++
    this.reward=0
    this.stageStars=0
    this.phase='playing'
    return true
  }
  bank(){
    if(this.phase!=='checkpoint' && this.phase!=='finished')return null
    this.phase='banked'
    return {stages:this.stage,amount:this.amount,breed:this.breed,lives:this.lives,stars:this.stars,ratings:[...this.ratings]}
  }
}
