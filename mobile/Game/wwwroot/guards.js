// The simulation clips the rays against the same obstacles used by detection.
export function drawVision(ctx,owners){
  for(const {x,y,fan,mode} of owners){
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,52,360,508)
    ctx.clip()
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let i=0;i<fan.length;i+=2)ctx.lineTo(fan[i],fan[i+1])
    ctx.closePath()
    ctx.fillStyle=mode===2?'#ed484b72':'#ffaf367d'
    ctx.strokeStyle=mode===2?'#c53436':'#de8b28'
    ctx.lineWidth=1
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}
