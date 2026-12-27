// Coordinates are in the same 360 × 560 space as the simulation. The normal
// touch offset leaves the dot visible, but a direct press on an action should
// work too, especially near the edge of a small phone.
export function laserAim(x,y,touch,frame){
  const house=frame?.house
  if(touch && house){
    if(Math.abs(y-385)<=35){
      if(x>=322 && house.room+1<house.count)return {x:337,y:385}
      if(x<=38 && house.room>0)return {x:23,y:385}
    }
    if(house.room===0 && Math.hypot((x-180)/56,(y-496)/34)<=1)return {x:180,y:496}
    for(const b of frame.props){
      if(b.taken || b.broken || b.art===5 || b.art===6)continue
      if(Math.hypot(x-b.x,y-b.y)<=b.r+6)return {x:b.x,y:b.y}
    }
  }
  return {
    x:Math.max(23,Math.min(337,x-(touch?Math.min(40,(360-x)*.65):0))),
    y:Math.max(72,Math.min(533,y-(touch?Math.min(58,(560-y)*.7):0)))
  }
}
