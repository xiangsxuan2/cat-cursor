const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const tip = document.querySelector('#tip')
ctx.scale(2,2)
const ink='#243b41', cream='#fff2cc'
function oval(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
  ctx.fill()
}
function box(x,y,w,h,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fill()
}
function label(str,x,y,size,color){
  ctx.font='900 '+size+'px system-ui'
  ctx.textAlign='center'
  ctx.fillStyle=color
  ctx.fillText(str,x,y)
}
function kitten(d,breed,coat){
  const [x,y,,,,,hx,hy,fx,fz,open]=d
  oval(x,y,27,8,'#26564f55')
  ctx.save()
  ctx.translate(x,y-Math.max(0,d[44])*110)
  ctx.scale(.79,-.79)
  ctx.translate(-120,-58)
  const bones=[]
  for(let i=63;i<d.length;i+=9)bones.push(d.slice(i,i+9))
  bones.sort((a,b)=>a[3]+a[7]-b[3]-b[7])
  for(const outline of [true,false]){
    for(const [part,a,b,,r,c,e,,s] of bones){
      const patch=(breed===3 && (part===0||part===3)) || (breed===5 && part===1)
      const dark=(breed===5 && part===9) || (breed===7 && part===8)
      const color=outline?cream:part===7||patch?'#ffe8bf':dark?ink:coat
      const pad=outline?2:0
      const n=Math.max(1,Math.ceil(Math.hypot(a-c,b-e)/3))
      for(let i=0;i<=n;i++){
        const u=i/n, size=(r+(s-r)*u)*(part===0?1+d[31]*.85:1)+pad
        oval(a+(c-a)*u,b+(e-b)*u,size,size,color)
      }
    }
    oval(hx,hy,outline?27:25,outline?23:21,outline?cream:coat)
  }
  if(fz>-.24){
    if(breed===0||breed===2)for(const i of [-1,0,1])
      oval(hx+fx*8+7*i,hy+15,2,5,'#50291c77')
    if(breed===5||breed===3)oval(hx-10,hy+11,8,6,breed===5?ink:cream)
    if(breed===4||breed===7)oval(hx+fx*10,hy,15,11,'#503935')

    for(const i of [-1,1]){
      const offset=fx*13+i*10
      if(Math.abs(offset)>20)continue
      if(d[26]!==0){
        labelEye(d[26],hx+offset,hy)
        continue
      }
      oval(hx+offset,hy,5,6*open+.5,'#ffc957')
      oval(hx+offset,hy,2,4*open,ink)
      oval(hx+offset-1,hy+2,1,open,'white')
    }
    oval(hx+fx*15,hy-6,2.8,1.9,'#ffa28e')
    if(d[27]>.1)oval(hx+fx*15,hy-11,3,4*d[27],'#ffa28e')
  }
  ctx.restore()
}
function labelEye(mode,x,y){
  ctx.strokeStyle='#ffc957'
  ctx.lineWidth=2
  ctx.beginPath()
  if(mode===3){
    ctx.moveTo(x-3,y-3);ctx.lineTo(x+3,y+3)
    ctx.moveTo(x-3,y+3);ctx.lineTo(x+3,y-3)
  }else{
    ctx.moveTo(x-4,y)
    ctx.quadraticCurveTo(x,y+(mode===1?7:-3),x+4,y)
  }
  ctx.stroke()
}
export {canvas,ctx,tip,ink,cream,oval,box,label,kitten}
