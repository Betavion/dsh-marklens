export default function painting(model) {
  const closed = ['rect', 'circle', 'ellipse', 'polygon']
  function shape(mark, unit, pending) {
    const { points, type } = mark
    const path = new Path2D()
    const { x, y, w, h } = model.bounds(points)
    const [a, b] = points
    if (type === 'rect') path.rect(x, y, w, h)
    else if (type === 'circle' || type === 'ellipse') {
      path.ellipse(x + w/2, y + h/2, w/2, h/2, 0, 0, Math.PI*2)
    } else {
      path.moveTo(a.x, a.y)
      for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y)
      if (type === 'polygon' && !pending) path.closePath()
      if (type === 'arrow' && b) {
        const theta = Math.atan2(b.y-a.y, b.x-a.x)
        const d = Math.min(model.distance(a,b) * 0.42, unit * 14)
        for (const angle of [theta-0.5, theta+0.5]) {
          path.moveTo(b.x, b.y)
          path.lineTo(b.x - d*Math.cos(angle), b.y - d*Math.sin(angle))
        }
      }
    }
    return path
  }
  function badge(mark, image, u) {
    const radius = Math.min(u * (String(mark.id).length > 2 ? 14 : 11), image.width/2, image.height/2)
    const anchor = ['rect','ellipse','circle'].includes(mark.type) ? model.bounds(mark.points) : mark.points[0]
    return {
      x: model.clamp(anchor.x - radius*0.6, radius, image.width - radius),
      y: model.clamp(anchor.y - radius*0.6, radius, image.height - radius), radius,
    }
  }
  function hit(canvas, image, marks, p, unit) {
    const ctx = canvas.getContext('2d')
    ctx.save()
    ctx.resetTransform()
    ctx.lineWidth = unit * 14
    const stack = [...marks].reverse()
    const result = stack.find(m => model.distance(badge(m,image,unit), p) <= badge(m,image,unit).radius)
      ?? stack.find(m => ctx.isPointInStroke(shape(m,unit), p.x, p.y))
      ?? stack.find(m => closed.includes(m.type) && ctx.isPointInPath(shape(m,unit), p.x, p.y))
    ctx.restore()
    return result
  }
  // The drawing unit is expressed in source pixels, independent of device pixel ratio.
  function render(canvas, image, marks, unit, selected, pending) {
    const ctx = canvas.getContext('2d')
    ctx.setTransform(canvas.width/image.width, 0, 0, canvas.height/image.height, 0, 0)
    ctx.clearRect(0, 0, image.width, image.height)
    ctx.drawImage(image, 0, 0)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const mark of pending ? [...marks, pending] : marks) {
      const path = shape(mark, unit, mark === pending)
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5 * unit
      ctx.stroke(path)
      ctx.strokeStyle = mark.color; ctx.lineWidth = 3 * unit
      ctx.stroke(path)
      if (mark.id === selected && closed.includes(mark.type)) {
        ctx.fillStyle = mark.color + '1C'; ctx.fill(path)
      }
      if (mark === pending && mark.type === 'polygon') {
        ctx.fillStyle = mark.color
        for (const p of mark.points) {
          ctx.beginPath(); ctx.arc(p.x,p.y,4*unit,0,Math.PI*2); ctx.fill()
        }
      }
    }
    for (const mark of marks) {
      const { x, y, radius } = badge(mark, image, unit)
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI*2)
      ctx.fillStyle = mark.color; ctx.fill()
      ctx.strokeStyle = '#fff'; ctx.lineWidth = unit*1.5; ctx.stroke()
      if (mark.id === selected) {
        ctx.beginPath(); ctx.arc(x,y,radius+unit*3,0,Math.PI*2)
        ctx.strokeStyle = mark.color; ctx.stroke()
      }
      ctx.font = `bold ${radius * 1.2}px sans-serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'
      ctx.fillText(String(mark.id), x, y + radius*0.06, radius*1.7)
    }
  }
  async function encode(image, marks) {
    const canvas = document.createElement('canvas')
    const longest = Math.max(image.width, image.height)
    const scale = model.clamp(1280/longest, 1, 4) * Math.min(1, 4096/longest)
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    try {
      render(canvas, image, marks, longest/900)
      return await new Promise((resolve, reject) => canvas.toBlob(blob => {
        if (blob) resolve(blob)
        else reject(new Error('PNG encoding failed'))
      }, 'image/png'))
    } finally { canvas.width = canvas.height = 0 }
  }
  return { render, hit, encode }
}
