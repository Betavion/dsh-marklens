import type { Mark, Point, Size, View } from '../core/types'

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const center = ({ width, height }: Size) => ({ x: width / 2, y: height / 2 })
export const constrain = (p: Point, image: Size) => ({
  x: clamp(p.x, 0, image.width),
  y: clamp(p.y, 0, image.height),
})

// The view and the interactive hit slop are in CSS pixels. Neither uses devicePixelRatio.
export function camera(image: Size, frame: Size, view: View) {
  const fit = Math.min(frame.width / image.width, frame.height / image.height)
  const scale = view.zoom || fit
  const axis = (space: number, length: number, offset: number) => {
    const extent = (space + length) / 2 - Math.min(32, space / 2, length / 2)
    const shift = clamp(offset, -extent, extent)
    return { shift, start: (space - length) / 2 + shift }
  }
  const h = axis(frame.width, image.width * scale, view.x)
  const v = axis(frame.height, image.height * scale, view.y)
  return {
    fit,
    scale,
    view: { zoom: view.zoom, x: h.shift, y: v.shift },
    screen: (p: Point) => ({ x: h.start + p.x * scale, y: v.start + p.y * scale }),
    source: (p: Point) => ({ x: (p.x - h.start) / scale, y: (p.y - v.start) / scale }),
  }
}

// Pan, wheel zoom and pinch all keep a source point under the moving gesture center.
export function navigate(image: Size, frame: Size, view: View, from: Point, to: Point, factor = 1): View {
  const start = camera(image, frame, view)
  const target = start.source(from)
  const zoom =
    factor === 1
      ? view.zoom
      : clamp(start.scale * factor, Math.min(start.fit / 4, 1), Math.max(start.fit, 32))
  const scale = zoom || start.fit
  return camera(image, frame, {
    zoom,
    x: to.x - frame.width / 2 - (target.x - image.width / 2) * scale,
    y: to.y - frame.height / 2 - (target.y - image.height / 2) * scale,
  }).view
}

export function bounds(points: Point[]) {
  let x = Infinity,
    y = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const p of points) {
    x = Math.min(x, p.x)
    y = Math.min(y, p.y)
    right = Math.max(right, p.x)
    bottom = Math.max(bottom, p.y)
  }
  return { x, y, right, bottom, width: right - x, height: bottom - y }
}

export function focus(image: Size, frame: Size, view: View, mark: Mark): View {
  const box = bounds(mark.points)
  const current = camera(image, frame, view)
  const scale = Math.min(current.scale, (frame.width * 0.8) / box.width, (frame.height * 0.8) / box.height)
  return camera(image, frame, {
    zoom: scale === current.scale ? view.zoom : scale,
    x: (image.width / 2 - box.x - box.width / 2) * scale,
    y: (image.height / 2 - box.y - box.height / 2) * scale,
  }).view
}

export function draw(mark: Mark, p: Point, image: Size): Mark {
  const { type, points } = mark
  const a = points[0]
  let b = constrain(p, image)
  if (type === 'pin' || type === 'polygon') return mark
  if (type === 'pen') {
    if (distance(points[points.length - 1], b) < 0.1) return mark
    return { ...mark, points: [...points, b] }
  }
  if (type === 'circle') {
    const dx = b.x - a.x,
      dy = b.y - a.y
    const sx = Math.sign(dx) || (a.x <= image.width / 2 ? 1 : -1)
    const sy = Math.sign(dy) || (a.y <= image.height / 2 ? 1 : -1)
    const side = Math.min(
      Math.max(Math.abs(dx), Math.abs(dy)),
      sx > 0 ? image.width - a.x : a.x,
      sy > 0 ? image.height - a.y : a.y,
    )
    b = { x: a.x + sx * side, y: a.y + sy * side }
  }
  return { ...mark, points: [a, b] }
}

export function valid({ type, points }: Mark, min = 0.01) {
  if (type === 'pin') return points.length === 1
  if (points.length < 2) return false
  if (type === 'polygon') {
    if (points.length < 3 || new Set(points.map((p) => `${p.x}:${p.y}`)).size !== points.length) return false
    const [a, b] = points
    return points.some((p) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) >= min * min)
  }
  const box = bounds(points)
  return type === 'line' || type === 'arrow' || type === 'pen'
    ? Math.hypot(box.width, box.height) >= min
    : Math.min(box.width, box.height) >= min
}

export function vertex(points: Point[], p: Point, radius: number): Point[] | 'close' {
  if (points.length >= 3 && distance(points[0], p) <= radius) return 'close'
  return points.some((q) => distance(q, p) < radius / 5) ? points : [...points, p]
}

export function undoVertex(polygon: Mark | null): Mark | null {
  return polygon && polygon.points.length > 1 ? { ...polygon, points: polygon.points.slice(0, -1) } : null
}

export function handleAt(mark: Mark, p: Point, radius: number): number {
  let best = -1
  controls(mark).forEach((q, i) => {
    const d = distance(p, q)
    if (d <= radius) {
      best = i
      radius = d
    }
  })
  return best
}

export function move(mark: Mark, delta: Point, image: Size): Mark {
  const box = bounds(mark.points)
  const dx = clamp(delta.x, -box.x, image.width - box.right)
  const dy = clamp(delta.y, -box.y, image.height - box.bottom)
  if (!dx && !dy) return mark
  return { ...mark, points: mark.points.map((p) => constrain({ x: p.x + dx, y: p.y + dy }, image)) }
}

export function controls(mark: Mark): Point[] {
  const { type, points } = mark
  if (type === 'pin' || type === 'pen') return []
  if (type === 'line' || type === 'arrow' || type === 'polygon') return points
  const { x, y, right, bottom } = bounds(points)
  if (type === 'rect')
    return [
      { x, y },
      { x: right, y },
      { x: right, y: bottom },
      { x, y: bottom },
    ]
  const c = midpoint(points[0], points[1])
  return [
    { x, y: c.y },
    { x: c.x, y },
    { x: right, y: c.y },
    { x: c.x, y: bottom },
  ]
}

export function resize(mark: Mark, index: number, target: Point, image: Size): Mark {
  const p = constrain(target, image)
  const handles = controls(mark)
  if (!handles[index]) return mark
  if (mark.type === 'rect') return { ...mark, points: [handles[(index + 2) % 4], p] }
  if (mark.type === 'circle' || mark.type === 'ellipse') {
    const [a, b] = mark.points
    const c = midpoint(a, b)
    const limitX = Math.min(c.x, image.width - c.x),
      limitY = Math.min(c.y, image.height - c.y)
    let rx = Math.min(Math.abs((index % 2 ? a : p).x - c.x), limitX)
    let ry = Math.min(Math.abs((index % 2 ? p : a).y - c.y), limitY)
    if (mark.type === 'circle') rx = ry = Math.min(index % 2 ? ry : rx, limitX, limitY)
    return {
      ...mark,
      points: [
        { x: c.x - rx, y: c.y - ry },
        { x: c.x + rx, y: c.y + ry },
      ],
    }
  }
  return { ...mark, points: mark.points.map((q, i) => (i === index ? p : q)) }
}

// The editor keeps numbers readable at fit zoom; the export is source-sized.
// Both hit testing and rendering use the same layout, avoiding an arrow's tip.
export function badge(mark: Mark, image: Size, cssPixel = 0) {
  const unit = Math.max(0.5, Math.max(image.width, image.height) / 900, cssPixel * 0.8)
  const radius = Math.min(unit * (String(mark.id).length > 2 ? 14 : 11), image.width / 2, image.height / 2)
  const a = ['rect', 'ellipse', 'circle'].includes(mark.type) ? bounds(mark.points) : mark.points[0]
  const axis = (v: number, length: number, direction: number) =>
    clamp(v + direction * radius, radius, length - radius)
  const x = a.x < radius * 2.2 ? 1.2 : -1.2
  const y = a.y < radius * 2.2 ? 1.2 : -1.2
  const place = (dx: number, dy: number) => ({
    x: axis(a.x, image.width, dx),
    y: axis(a.y, image.height, dy),
    radius,
  })
  const preferred = place(x, y)
  if (mark.type !== 'arrow' && mark.type !== 'line') return preferred
  const b = mark.points[1]
  const clear = (p: Point) => segment(p, a, b) > radius + mark.width / 2 && distance(p, b) > radius * 1.5
  return [preferred, place(-x, y), place(x, -y), place(-x, -y), place(x * 2, y * 2)].find(clear) ?? preferred
}

export function wings(mark: Mark): Point[] {
  const [a, b] = mark.points
  const angle = Math.atan2(a.y - b.y, a.x - b.x)
  const d = Math.min(distance(a, b) * 0.45, Math.max(10, mark.width * 5))
  return [angle - 0.5, angle + 0.5].map((t) => ({ x: b.x + Math.cos(t) * d, y: b.y + Math.sin(t) * d }))
}

function segment(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    y = b.y - a.y
  const t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1)
  return distance(p, { x: a.x + x * t, y: a.y + y * t })
}

// Two passes for geometry: strokes stay reachable through larger enclosing areas.
function contains(mark: Mark, p: Point, tolerance: number, fill: boolean) {
  const { type, points } = mark
  const r = tolerance + mark.width / 2
  if (type === 'pin') return distance(points[0], p) <= r + Math.max(2, mark.width)
  if (type === 'rect' || type === 'circle' || type === 'ellipse') {
    const { width, height } = bounds(points)
    const c = midpoint(points[0], points[1]),
      rx = width / 2,
      ry = height / 2
    const x = Math.abs(p.x - c.x),
      y = Math.abs(p.y - c.y)
    const inside = (w: number, h: number) =>
      type === 'rect' ? x <= w && y <= h : Math.hypot(x / w, y / h) <= 1
    return inside(rx + r, ry + r) && (fill || rx <= r || ry <= r || !inside(rx - r, ry - r))
  }
  if (type === 'arrow' && wings(mark).some((q) => segment(p, q, points[1]) <= r)) return true
  let inside = false
  for (let i = type === 'polygon' ? 0 : 1; i < points.length; i++) {
    const a = points[(i || points.length) - 1]
    const b = points[i]
    if (segment(p, a, b) <= r) return true
    if (fill && a.y > p.y !== b.y > p.y && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y))
      inside = !inside
  }
  return inside
}

export function hit(marks: Mark[], p: Point, image: Size, tolerance: number, cssPixel = 0): Mark | undefined {
  const top = [...marks].reverse()
  return (
    top.find((m) => {
      const label = badge(m, image, cssPixel)
      return distance(label, p) <= label.radius
    }) ??
    top.find((m) => contains(m, p, tolerance, false)) ??
    top.find(
      (m) => ['rect', 'circle', 'ellipse', 'polygon'].includes(m.type) && contains(m, p, tolerance, true),
    )
  )
}
