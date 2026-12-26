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
  const [tilt,puff,pupil,tongue,spark,peek,boxTime,jump,wash]=take(9)
  const props=Array.from({length:data[offset++]},()=>{
    const [art,x,y,r,price,mass,taken,broken,hidden,paw]=take(10)
    return {art,x,y,r,price,mass,taken,broken,hidden,paw}
  })
  const owners=Array.from({length:data[offset++]},()=>{
    const [x,y,angle,mode,count]=take(5)
    return {x,y,angle,mode,fan:take(count*2)}
  })
  const bones=[]
  while(offset<data.length)bones.push(take(9))
  return {state,deposit,lost,more,value,weight,x,y:cy+22,safe,nx,ny,noise,hx,hy,fx,fz,
    open,eyes,mouth,sleeping,t,px,py,contact,tilt,puff,pupil,tongue,spark,peek,boxTime,jump,wash,props,owners,bones,load:Math.min(1.2,weight/10)}
}
