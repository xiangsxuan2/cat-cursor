// Keep these bits and challenge IDs aligned with Guards.cs.
const rules = ['远视', '快步', '脚步引来主人', '频繁回头', '每6秒雷声掩护2秒']
const challenges = ['', '灵鼻猎犬', '远光手电', '高速扫描', '失眠 · 轻跑也会被听见', '疾速巡逻', '双人守窝']

export function guardInfo(g) {
  const [flags, challenge, partner,,,, dog,,,, camera] = g
  const info = []
  if (challenge) info.push('挑战 · ' + challenges[challenge])
  if (dog >= 0) info.push('犬嗅圈')
  if (partner >= 0) info.push('双岗')
  if (camera >= 0) info.push('监控')
  rules.forEach((name, i) => { if (flags & (1 << i)) info.push(name) })
  return info.join(' / ')
}

export function drawGuards(ctx, d, g) {
  const [flags,, x, y, angle, chase, dogX, dogY, scent, pursuit,
    camX, camY, aim, range, width, lock, freeze] = g
  const ink = '#243b41', ice = '#aadfff', alert = '#ef3b46'
  const paused = freeze > 0 || d.watch === 3
  ctx.save()
  function oval(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  function cone(x, y, r, a, h, active, color) {
    if (paused) return
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.arc(x, y, r, a - h, a + h)
    ctx.closePath()
    ctx.fillStyle = active ? alert + '55' : color + '35'
    ctx.fill()
    ctx.strokeStyle = active ? alert : color
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
  function mark(text, x, y, color, size = 19) {
    ctx.font = '900 ' + size + 'px system-ui'
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }

  if (camX >= 0) cone(camX, camY, range, aim, width, lock, '#8550cf')
  if (x >= 0) cone(x, y, d.range, angle, d.half, chase > 0, '#dc711b')
  if (dogX >= 0 && !paused) {
    ctx.save()
    ctx.strokeStyle = pursuit > 0 ? alert : '#ac5537'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 5])
    oval(dogX, dogY, scent, scent, '#be483415')
    ctx.stroke()
    ctx.restore()
  }
  if (camX >= 0) {
    ctx.save()
    ctx.translate(camX, camY)
    ctx.rotate(aim)
    oval(0, 0, 15, 15, ink)
    oval(0, 0, 13, 13, paused ? ice : '#b8aae8')
    ctx.fillStyle = ink
    ctx.fillRect(2, -8, 14, 16)
    oval(12, 0, 3, 5, lock ? alert : '#83caff')
    oval(-6, 0, 3, 3, lock ? alert : 'white')
    ctx.restore()
    if (lock) mark('！', camX+20, camY+4, alert)
  }
  if (x >= 0) {
    const ax = Math.cos(angle), ay = Math.sin(angle)
    oval(x, y+6, 21, 16, '#58344155')
    oval(x, y, 20, 18, ink)
    oval(x, y, 18, 16, paused ? ice : '#347d91')
    oval(x, y-7, 15, 15, '#594035')
    oval(x+3*ax, y-6+3*ay, 11, 11, '#ffcea6')
    for (const i of [-4, 4]) oval(x+i+4*ax, y-5+5*ay, 1.6, 2, ink)
    if (chase > 0 && !paused) mark('！', x, y-25, alert)
  }
  if (dogX >= 0) {
    ctx.save()
    ctx.translate(dogX, dogY)
    oval(0, 9, 18, 10, '#58344155')
    oval(0, 7, 14, 10, ink)
    oval(0, 7, 12, 8, paused ? ice : '#bb4936')
    oval(0, 12, 3, 3, '#ffdf67')
    oval(0, -5, 16, 15, ink)
    oval(0, -5, 14, 13, '#efa95d')
    for (const side of [-1, 1]) {
      oval(side*14, -7, 5, 11, '#713f31')
      oval(side*5, -7, 2, 2.4, ink)
    }
    oval(0, 1, 8, 6, '#fff2cc')
    oval(0, -1, 4, 3, ink)
    if (pursuit > 0 && !paused) mark('汪！', 4, -22, '#b43028', 14)
    ctx.restore()
  }
  if ((flags & 16) && d.elapsed % 6 < 2) mark('雷声掩护', 300, 515, ink, 12)
  ctx.restore()
}
