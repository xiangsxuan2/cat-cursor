// Coordinates are in the same 360 × 560 space as the simulation. The normal
// touch offset leaves the dot visible, but a direct press on an action should
// work too, especially near the edge of a small phone.
export function laserAim(x,y,touch,frame){
  const house=frame?.house
  if(touch && frame?.props){
    if(house && Math.abs(y-385)<=35){
      if(x>=322 && house.room+1<house.count)return {x:337,y:385}
      if(x<=38 && house.room>0)return {x:23,y:385}
    }
    const bed=Math.hypot((x-180)/58,(y-496)/44)<=1
    const bedLabel=Math.abs(x-180)<=24 && y>=523 && y<=543
    if(!house?.room && (bed || bedLabel))return {x:180,y:496}
    // A finger on the price tag or control name means the same thing as a
    // finger on its icon. Prefer a nearby physical object over an adjacent tag.
    let tag,nearest,dist=Infinity
    for(const b of frame.props){
      if(b.taken || b.broken || b.art===5 || b.art===6)continue
      const dx=Math.abs(x-b.x),dy=y-b.y,range=Math.hypot(dx,dy)
      if(range<=b.r+7 && range<dist){
        nearest=b
        dist=range
      }
      if((b.art<=2 || b.art>=7) && dy>=14 && dy<=35 &&
         dx<=(b.art===house?.target?34:21))tag=b
    }
    const match=nearest??tag
    if(match)return {x:match.x,y:match.y}
  }
  return {
    x:Math.max(23,Math.min(337,x-(touch?Math.min(40,(360-x)*.65):0))),
    y:Math.max(72,Math.min(533,y-(touch?Math.min(58,(560-y)*.7):0)))
  }
}
