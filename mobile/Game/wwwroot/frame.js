export function decodeFrame(data){
  let offset=0
  function take(n){
    const start=offset
    offset+=n
    if(offset>data.length)throw new Error('Incomplete game frame')
    return data.slice(start,offset)
  }
  const [state,deposit,lost,more,value,weight,x,cy,safe,nx,ny,noise,hx,hy,fx,fz,open,
    eyes,mouth,sleeping,t,px,py,contact]=take(24)
  let house=null
  if(data[offset]===-1){
    const [,room,count,target,acquired,scale,dark,ghost,taken,broken,entering,cache]=take(12)
    house={room,count,target,acquired,scale,dark,ghost,taken,broken,entering,cache}
  }
  const props=Array.from({length:data[offset++]},()=>{
    const [art,x,y,r,price,mass,taken,broken,hidden,paw]=take(10)
    const [charge,cooldown]=house?take(2):[0,0]
    return {art,x,y,r,price,mass,taken,broken,hidden,paw,charge,cooldown}
  })
  const owners=Array.from({length:data[offset++]},()=>{
    const [x,y,angle,mode,count]=take(5)
    return {x,y,angle,mode,fan:take(count*2)}
  })
  const [elapsed,chases,escapes,count]=take(4)
  const cargo=take(count)
  const bones=[]
  while(offset<data.length)bones.push(take(9))
  return {house,state,deposit,lost,more,value,weight,x,y:cy+22,safe,nx,ny,noise,hx,hy,fx,fz,
    open,eyes,mouth,sleeping,t,px,py,contact,props,owners,bones,elapsed,chases,escapes,cargo,
    load:Math.min(1.2,weight/10)}
}
