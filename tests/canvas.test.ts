import assert from 'node:assert/strict'
import test from 'node:test'
import type { Kind, Mark } from '../src/core/types'
import {
  badge,
  bounds,
  camera,
  controls,
  distance,
  draw,
  focus,
  handleAt,
  hit,
  midpoint,
  move,
  navigate,
  resize,
  undoVertex,
  valid,
  vertex,
  wings,
} from '../src/canvas/geometry'
import { contrast } from '../src/canvas/painting'

const image = { width: 1000, height: 500 }
const frame = { width: 400, height: 300 }
const fit = { x: 0, y: 0, zoom: 0 }
const p = (x: number, y: number) => ({ x, y })
function mark(type: Kind, ...points: Mark['points']): Mark {
  return { type, points, id: 4, width: 3, color: '#DC2626', note: 'preserved' }
}

test('C11: fit centers without stretching; source positions round trip at all zooms', () => {
  const base = camera(image, frame, fit)
  assert.equal(base.scale, 0.4)
  assert.deepEqual(base.screen(p(0, 0)), p(0, 50))
  assert.deepEqual(base.screen(p(1000, 500)), p(400, 250))
  assert.ok(base.source(p(100, 10)).y < 0)
  for (const zoom of [0, 0.02, 1, 2.85, 32]) {
    const transform = camera(image, frame, { zoom, x: 63, y: -80 })
    for (const pt of [p(0, 0), p(213.5, 104.75), p(1000, 500)]) {
      assert.ok(distance(transform.source(transform.screen(pt)), pt) < 1e-8)
    }
  }
})

test('G04: pan, wheel and pinch anchor the gesture center and keep the image reachable', () => {
  const a = p(230, 160),
    b = p(260, 120)
  const anchor = camera(image, frame, fit).source(a)
  for (const [end, factor] of [
    [b, 1],
    [a, 1.25],
    [b, 2],
  ] as const) {
    const view = navigate(image, frame, fit, a, end, factor)
    assert.ok(distance(camera(image, frame, view).screen(anchor), end) < 1e-8)
  }
  const far = navigate(image, frame, fit, a, p(99999, -99999))
  const transform = camera(image, frame, far)
  assert.ok(transform.screen(p(0, 0)).x <= frame.width - 32)
  assert.ok(transform.screen(p(image.width, image.height)).y >= 32)
})

test('D05: focus centers a selected region and zooms out for a large one', () => {
  const large = mark('rect', p(140, 100), p(900, 450))
  const view = focus(image, frame, { x: 40, y: 50, zoom: 5 }, large)
  const transform = camera(image, frame, view)
  assert.ok(distance(transform.screen(p(520, 275)), p(200, 150)) < 1e-8)
  assert.ok(760 * transform.scale <= frame.width * 0.8)
  const pin = mark('pin', p(0, 0))
  assert.deepEqual(camera(image, frame, focus(image, frame, fit, pin)).screen(pin.points[0]), p(200, 150))
})

test('B02/C04: opposite rectangular corners survive reverse drags and crossings', () => {
  const start = p(130, 110)
  for (const end of [p(10, 20), p(250, 20), p(10, 200), p(250, 200)]) {
    const rect = draw(mark('rect', start), end, image)
    assert.deepEqual(rect.points, [start, end])
    assert.ok(valid(rect))
    assert.equal(controls(rect).length, 4)
    const moved = resize(rect, 2, p(-20, 900), image)
    assert.deepEqual(moved.points, [controls(rect)[0], p(0, 500)])
  }
})

test('B03/B04: circle stays round at boundaries; ellipse radii change independently', () => {
  const circle = draw(mark('circle', p(990, 490)), p(-20, 600), image)
  assert.deepEqual(circle.points, [p(990, 490), p(980, 500)])
  const original = mark('circle', p(100, 10), p(180, 90))
  const expanded = resize(original, 2, p(999, 60), image)
  const box = bounds(expanded.points)
  assert.equal(box.width, 100)
  assert.equal(box.height, 100)
  assert.deepEqual(midpoint(expanded.points[0], expanded.points[1]), p(140, 50))
  const ellipse = mark('ellipse', p(60, 20), p(140, 180))
  const wide = resize(ellipse, 0, p(5, 230), image)
  assert.deepEqual(wide.points, [p(5, 20), p(195, 180)])
  assert.deepEqual(resize(wide, 3, p(105, 300), image).points, [p(5, 0), p(195, 200)])
  assert.equal(handleAt(ellipse, p(138, 99), 8), 2)
  assert.equal(handleAt(ellipse, p(100, 100), 8), -1)
})

test('B05/G03: polygon ignores duplicate taps, needs area, and only closes after three vertices', () => {
  const a = p(0, 0),
    b = p(100, 0),
    c = p(0, 100)
  assert.equal(valid(mark('polygon', a, b)), false)
  assert.equal(valid(mark('polygon', a, b, p(150, 0))), false)
  assert.equal(valid(mark('polygon', a, b, c, a)), false)
  const points = [a, b]
  assert.equal(vertex(points, p(0.1, 0), 8), points)
  assert.deepEqual(vertex(points, c, 8), [a, b, c])
  assert.equal(vertex([a, b, c], p(3, 3), 8), 'close')
  const polygon = mark('polygon', a, b, c)
  assert.ok(valid(polygon))
  const undone = undoVertex(polygon)
  assert.deepEqual(undone?.points, [a, b])
  assert.deepEqual(undoVertex(undone)?.points, [a])
  assert.equal(undoVertex(undoVertex(undone)), null)
  assert.deepEqual(resize(polygon, 1, p(1500, 90), image).points, [a, p(1000, 90), c])
  assert.deepEqual(polygon.points, [a, b, c])
})

test('B06/B07/B08: a pen retains its path, line and arrow preserve ordered endpoints', () => {
  const a = p(300, 200),
    b = p(80, 300),
    c = p(90, 120)
  for (const type of ['pen', 'line', 'arrow'] as const) {
    const result = draw(draw(mark(type, a), b, image), c, image)
    assert.ok(valid(result))
    assert.deepEqual(result.points, type === 'pen' ? [a, b, c] : [a, c])
    assert.ok(hit([result], type === 'pen' ? b : midpoint(a, c), image, 2))
    if (type !== 'pen') assert.deepEqual(resize(result, 1, p(-5, 700), image).points, [a, p(0, 500)])
  }
  const arrow = mark('arrow', p(60, 100), p(260, 100))
  const [above, below] = wings(arrow)
  assert.ok(above.x < 260 && above.x > 230 && below.x < 260 && below.x > 230)
  assert.ok(Math.min(above.y, below.y) < 100 && Math.max(above.y, below.y) > 100)
  assert.equal(hit([arrow], above, image, 1), arrow)
})

test('B09: a pin retains its landing point and its number fits at image corners', () => {
  for (const target of [p(0, 0), p(0, 500), p(999, 1), p(1000, 500)]) {
    const pin = draw(mark('pin', target), p(120, 120), image)
    assert.ok(valid(pin))
    assert.deepEqual(pin.points, [target])
    const label = badge(pin, image)
    assert.ok(label.x >= label.radius && label.x <= image.width - label.radius)
    assert.ok(label.y >= label.radius && label.y <= image.height - label.radius)
    assert.ok(distance(target, label) > label.radius)
    assert.equal(hit([pin], target, image, 0), pin)
    assert.equal(hit([pin], label, image, 0), pin)
  }
})

test('B01: a group moves rigidly without changing ink, number, note or source geometry', () => {
  const polygon = mark('polygon', p(15, 25), p(35, 90), p(80, 55))
  const moved = move(polygon, p(-30, 550), image)
  assert.deepEqual(moved, { ...polygon, points: [p(0, 435), p(20, 500), p(65, 465)] })
  assert.deepEqual(polygon.points, [p(15, 25), p(35, 90), p(80, 55)])
  assert.equal(move(moved, p(-10, 15), image), moved)
})

test('B01: hit tests distinguish blank space, shape interiors, concavity and overlapping strokes', () => {
  const ellipse = mark('ellipse', p(100, 100), p(400, 260))
  const rect = mark('rect', p(80, 80), p(420, 280))
  assert.equal(hit([ellipse], p(100, 260), image, 3), undefined)
  assert.equal(hit([ellipse], p(250, 180), image, 3), ellipse)
  assert.equal(hit([ellipse, rect], p(250, 180), image, 3), rect)
  assert.equal(hit([ellipse, rect], p(400, 180), image, 3), ellipse)
  const l = mark('polygon', p(0, 0), p(300, 0), p(300, 50), p(50, 50), p(50, 300), p(0, 300))
  assert.equal(hit([l], p(25, 180), image, 3), l)
  assert.equal(hit([l], p(100, 100), image, 3), undefined)
  assert.equal(hit([l], p(1, 180), image, 3), l)
})

test('Badges avoid short arrow tips and stay clickable when scaled up in a small viewport', () => {
  const arrow = mark('arrow', p(240, 240), p(226, 226))
  for (const cssPixel of [0, 4]) {
    const pos = badge(arrow, image, cssPixel)
    assert.ok(distance(pos, arrow.points[1]) > pos.radius)
    assert.equal(hit([arrow], pos, image, 0, cssPixel), arrow)
    if (cssPixel) assert.ok(pos.radius / cssPixel >= 8)
  }
})

test('Number text stays legible over light and dark inks', () => {
  assert.equal(contrast('#ffff00'), '#000')
  assert.equal(contrast('#ffffff'), '#000')
  assert.equal(contrast('#000000'), '#fff')
  assert.equal(contrast('#DC2626'), '#fff')
})
