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
    const chase=mode===2
    const beam=ctx.createRadialGradient(x,y,0,x,y,140)
    beam.addColorStop(0,chase?'#ff7155df':'#ffed93e0')
    beam.addColorStop(1,chase?'#ff354758':'#ffab3b42')
    ctx.fillStyle=beam
    ctx.strokeStyle=chase?'#ff6d6f':'#ffdf8bc9'
    ctx.lineWidth=chase?2:1.25
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}
