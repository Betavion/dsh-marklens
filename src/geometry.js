export default function geometry() {
  const tools = ['select', 'rect', 'circle', 'ellipse', 'polygon', 'pen', 'line', 'arrow']
  const colors = ['#DC2626', '#EA7308', '#15803D', '#0369C6', '#8435D2', '#DB2777']
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  function point(client, rect, image) {
    return {
      x: clamp((client.clientX - rect.left) / rect.width, 0, 1) * image.width,
      y: clamp((client.clientY - rect.top) / rect.height, 0, 1) * image.height,
    }
  }
  function bounds(points) {
    let x = Infinity, y = Infinity, r = -Infinity, b = -Infinity
    for (const p of points) {
      x = Math.min(x, p.x); y = Math.min(y, p.y)
      r = Math.max(r, p.x); b = Math.max(b, p.y)
    }
    return { x, y, r, b, w: r - x, h: b - y }
  }
  function drag(mark, end) {
    const [start] = mark.points
    if (mark.type === 'pen') {
      if (distance(mark.points.at(-1), end) < 0.25) return mark
      return { ...mark, points: [...mark.points, end] }
    }
    if (mark.type === 'circle') {
      const dx = end.x - start.x, dy = end.y - start.y
      const size = Math.min(Math.abs(dx), Math.abs(dy))
      end = { x: start.x + Math.sign(dx) * size, y: start.y + Math.sign(dy) * size }
    }
    return { ...mark, points: [start, end] }
  }
  function valid({ type, points }, min) {
    const box = bounds(points)
    if (type === 'polygon') {
      if (points.length < 3) return false
      const [a, b] = points
      return points.some(p => Math.abs((b.x-a.x)*(p.y-a.y) - (b.y-a.y)*(p.x-a.x)) >= min * min)
    }
    return ['line', 'arrow', 'pen'].includes(type)
      ? Math.hypot(box.w, box.h) >= min : Math.min(box.w, box.h) >= min
  }
  function move(mark, origin, end, image) {
    const box = bounds(mark.points)
    const dx = clamp(end.x - origin.x, -box.x, image.width - box.r)
    const dy = clamp(end.y - origin.y, -box.y, image.height - box.b)
    if (!dx && !dy) return mark
    return { ...mark, points: mark.points.map(p => ({ x: p.x + dx, y: p.y + dy })) }
  }
  function history(state, action) {
    const { past, items, future } = state
    if (action.type === 'undo') return past.length ? {
      past: past.slice(0, -1), items: past.at(-1), future: [items, ...future],
    } : state
    if (action.type === 'redo') return future.length ? {
      past: [...past, items], items: future[0], future: future.slice(1),
    } : state
    // Consecutive keystrokes in the same textarea form a single undo step.
    const merge = action.group && action.group === state.group
    return { past: merge ? past : [...past.slice(-49), items], items: action.items, future: [], group: action.group }
  }
  function describe(name, image, items, t) {
    const { width, height } = image
    const px = ({ x, y }) => `(${Math.round(x)},${Math.round(y)})`
    const pct = ({ x, y }) => `(${(100*x/width).toFixed(1)}%,${(100*y/height).toFixed(1)}%)`
    const rows = [`${name} · ${width}×${height} px · ${t('axes')}`]
    for (const { id, type, color, points, note } of items) {
      const { x, y, r, b } = bounds(points)
      const from = { x, y }, to = { x: r, y: b }
      let where = `${t('bounds')} ${px(from)}–${px(to)} ${pct(from)}–${pct(to)}`
      if (type === 'arrow' || type === 'line') {
        const [a, z] = points
        where = `${px(a)} → ${px(z)} ${pct(a)} → ${pct(z)}`
        if (type === 'arrow') where += ` · ${t('target')} ${px(z)}`
      }
      if (type === 'polygon') where += ` · ${t('vertices')} ${points.map(px).join(' ')}`
      rows.push(`#${id} ${t(type)} ${color} · ${where} : ${note.trim().replace(/\n/g, '\n    ') || t('empty')}`)
    }
    return rows.join('\n')
  }
  return { tools, colors, clamp, point, distance, bounds, drag, valid, move, history, describe }
}
