// Decode Game.Step once. Only this adapter depends on the packed WASM layout.
export function decodeFrame(data){
  let offset=0
  function take(n){
    const start=offset
    offset+=n
    return data.slice(start,offset)
  }
  const [x,y,elapsed,state,mask,rx,hx,hy,fx,fz,open]=take(11)
  const fish=take(10)
  const [id,t,px,py,heading,eyes,mouth,contact,sleeping]=take(9)
  const [value,load,ownerX,ownerY,angle,watch,range,half,hidden,broken,nx,ny,noise,
    boost,jump,lx,ly,laser,wet,sun,riding,capacity,weight]=take(23)
  const prices=take(5), cups=take(4)
  const [target,deadline,alert,trip,smallBox,available]=take(6)
  const rewards=take(5), guards=take(17), skill=take(5)
  const [, ,cloak,freeze,lives]=skill
  if(offset>data.length||(data.length-offset)%9)throw new Error('Invalid game frame')
  const bones=[]
  while(offset<data.length)bones.push(take(9))
  return {x,y,elapsed,state,mask,rx,hx,hy,fx,fz,open,fish,id,t,px,py,heading,eyes,mouth,
    contact,sleeping,value,load,ownerX,ownerY,angle,watch,range,half,hidden,broken,nx,ny,
    noise,boost,jump,lx,ly,laser,wet,sun,riding,capacity,weight,prices,cups,target,deadline,
    alert,trip,smallBox,available,rewards,guards,skill,cloak,freeze,lives,bones}
}
