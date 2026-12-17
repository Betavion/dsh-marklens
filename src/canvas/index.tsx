import * as React from 'react'
import { composing } from '../core/interaction'
import type { CanvasHandle, CanvasProps, Mark, Point, View } from '../core/types'
import {
  camera,
  center,
  constrain,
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
} from './geometry'
import { preview } from './painting'

export { encode } from './painting'

type Pointer = React.PointerEvent<HTMLCanvasElement>
type Gesture =
  | { mode: 'pinch'; start: Point; view: View; span: number }
  | { mode: 'pan'; id: number; start: Point; view: View; deselect: boolean }
  | { mode: 'create'; id: number; mark: Mark }
  | { mode: 'edit'; id: number; start: Point; mark: Mark; handle: number }

function point(target: HTMLCanvasElement, event: MouseEvent | Pointer): Point {
  const rect = target.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

export const Canvas = React.forwardRef<CanvasHandle, CanvasProps>(function Canvas(props, ref) {
  const {
    image,
    marks,
    tool,
    ink,
    selected,
    visible,
    nextId,
    view,
    focusRequest,
    onView,
    onSelect,
    onCreate,
    onChange,
    onPending,
    t,
  } = props
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const gesture = React.useRef<Gesture | null>(null)
  const touches = React.useRef(new Map<number, Point>())
  const [frame, setFrame] = React.useState({ width: 1, height: 1 })
  const [space, setSpace] = React.useState(false)
  const [error, setError] = React.useState(false)
  const [polygon, setPolygon] = React.useState<Mark | null>(null)
  const [draft, setDraft] = React.useState<Mark | null>(null)
  const [moving, setMoving] = React.useState<Mark | null>(null)
  const transform = camera(image, frame, view)
  const current = marks.find((m) => m.id === selected)
  const pan = space || !visible || tool === 'pan'

  React.useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    function measure() {
      if (!el) return
      const { width, height } = el.getBoundingClientRect()
      if (width && height) setFrame({ width, height })
    }
    function release() {
      setSpace(false)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    window.addEventListener('blur', release)
    return () => {
      observer.disconnect()
      window.removeEventListener('blur', release)
    }
  }, [])

  React.useLayoutEffect(() => {
    if (!canvas.current) return
    const items = moving ? marks.map((m) => (m.id === moving.id ? moving : m)) : marks
    preview(
      canvas.current,
      frame,
      image,
      view,
      visible ? items : [],
      moving?.id ?? selected,
      visible ? (polygon ?? draft) : null,
      tool === 'select',
    )
  }, [image, frame, marks, view, visible, moving, selected, polygon, draft, tool])

  // A list click creates a new request, even for the previously selected mark.
  const lastFocus = React.useRef<CanvasProps['focusRequest']>(null)
  React.useLayoutEffect(() => {
    if (lastFocus.current === focusRequest || frame.width <= 1) return
    lastFocus.current = focusRequest
    const mark = marks.find((m) => m.id === focusRequest?.id)
    if (mark) onView(focus(image, frame, view, mark))
  }, [focusRequest, image, frame, view, marks, onView])

  // React's delegated wheel listener can be passive; consume wheel only on this canvas.
  React.useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    function wheel(e: WheelEvent) {
      if (!el) return
      e.preventDefault()
      e.stopPropagation()
      if (gesture.current) return
      const start = point(el, e)
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? frame.height : 1
      const dx = unit * e.deltaX,
        dy = unit * e.deltaY
      const end = e.shiftKey && !dx ? { x: start.x - dy, y: start.y } : { x: start.x - dx, y: start.y - dy }
      onView(
        e.ctrlKey || e.metaKey
          ? navigate(image, frame, view, start, start, Math.exp(-dy / 300))
          : navigate(image, frame, view, start, end),
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [image, frame, view, onView])

  function reset() {
    gesture.current = null
    touches.current.clear()
    setDraft(null)
    setMoving(null)
    setPolygon(null)
    setError(false)
    onPending(false)
  }

  function finish(mark: Mark, min = 0.01) {
    if (!valid(mark, min)) {
      setError(true)
      if (mark.type !== 'polygon') onPending(false)
      return
    }
    reset()
    onCreate(mark)
  }

  React.useImperativeHandle(ref, () => ({
    focus: () => canvas.current?.focus({ preventScroll: true }),
    cancel: reset,
    finish() {
      if (polygon) finish(polygon)
    },
    undoPoint() {
      const previous = undoVertex(polygon)
      if (previous) {
        setPolygon(previous)
        setError(false)
      } else reset()
    },
    zoom(value) {
      if (typeof value === 'number') onView({ zoom: value, x: 0, y: 0 })
      else onView(navigate(image, frame, view, center(frame), center(frame), value === 'in' ? 1.25 : 0.8))
    },
    anchor(mark) {
      return transform.screen(mark.points[mark.points.length - 1])
    },
  }))

  function down(e: Pointer) {
    if (e.button !== 0 && e.button !== 1) return
    const el = e.currentTarget,
      id = e.pointerId,
      start = point(el, e)
    if (gesture.current && (e.pointerType !== 'touch' || touches.current.size !== 1)) return
    e.preventDefault()
    el.focus({ preventScroll: true })
    el.setPointerCapture(id)
    setError(false)
    if (e.pointerType === 'touch') {
      touches.current.set(id, start)
      if (touches.current.size === 2) {
        // Abort any tentative first-finger edit; a second touch always means navigation.
        const [a, b] = [...touches.current.values()]
        setMoving(null)
        setDraft(null)
        onPending(!!polygon)
        gesture.current = { mode: 'pinch', start: midpoint(a, b), span: Math.max(1, distance(a, b)), view }
        return
      }
    }
    const p = transform.source(start),
      q = constrain(p, image)
    const tolerance = (e.pointerType === 'touch' ? 12 : 7) / transform.scale
    if (pan || e.button === 1) {
      gesture.current = { mode: 'pan', id, start, view, deselect: false }
      return
    }
    if (tool === 'select') {
      const handle = current ? handleAt(current, p, tolerance) : -1
      const mark = handle >= 0 ? current : hit(marks, p, image, tolerance, 1 / transform.scale)
      if (mark) {
        gesture.current = { mode: 'edit', id, start, mark, handle }
        onPending(true)
      } else gesture.current = { mode: 'pan', id, start, view, deselect: true }
      return
    }
    if (distance(p, q) > 0) {
      gesture.current = { mode: 'pan', id, start, view, deselect: false }
      return
    }
    const mark: Mark = { ...ink, type: tool, id: nextId, note: '', points: [q] }
    gesture.current = { mode: 'create', id, mark }
    onPending(true)
  }

  function motion(e: Pointer, end: boolean) {
    const g = gesture.current
    if (!g) return
    const pos = point(e.currentTarget, e)
    if (g.mode === 'pinch') {
      if (!touches.current.has(e.pointerId)) return
      touches.current.set(e.pointerId, pos)
      const [a, b] = [...touches.current.values()]
      if (end) {
        touches.current.delete(e.pointerId)
        const [[id, start]] = [...touches.current]
        gesture.current = { mode: 'pan', id, start, view, deselect: false }
      } else onView(navigate(image, frame, g.view, g.start, midpoint(a, b), distance(a, b) / g.span))
      return
    }
    if (g.id !== e.pointerId) return
    if (touches.current.has(g.id)) touches.current.set(g.id, pos)
    if (end) {
      gesture.current = null
      touches.current.delete(g.id)
      setMoving(null)
      setDraft(null)
    }
    const touch = e.pointerType === 'touch'
    const threshold = touch ? 6 : 2
    if (g.mode === 'pan') {
      if (end && g.deselect && distance(g.start, pos) < threshold) onSelect(null)
      else if (!end) onView(navigate(image, frame, g.view, g.start, pos))
      return
    }
    const p = transform.source(pos)
    if (g.mode === 'edit') {
      const delta = { x: (pos.x - g.start.x) / transform.scale, y: (pos.y - g.start.y) / transform.scale }
      const handle = controls(g.mark)[g.handle]
      const next =
        distance(pos, g.start) < threshold
          ? g.mark
          : handle
            ? resize(g.mark, g.handle, { x: handle.x + delta.x, y: handle.y + delta.y }, image)
            : move(g.mark, delta, image)
      if (!end) {
        setMoving(next)
        return
      }
      onPending(false)
      onSelect(g.mark.id)
      if (next !== g.mark && valid(next)) onChange(next)
      return
    }
    const mark = g.mark
    if (mark.type === 'polygon') {
      if (!end) return
      onSelect(null)
      if (!polygon) {
        setPolygon(mark)
        return
      }
      const points = vertex(polygon.points, mark.points[0], (touch ? 15 : 9) / transform.scale)
      if (points === 'close') finish(polygon)
      else setPolygon({ ...polygon, points })
      return
    }
    if (mark.type === 'pen' && !end) {
      for (const sample of e.nativeEvent.getCoalescedEvents?.() ?? []) {
        g.mark = draw(g.mark, transform.source(point(e.currentTarget, sample)), image)
      }
    }
    g.mark = draw(g.mark, p, image)
    if (!end) {
      setDraft(g.mark)
      return
    }
    finish(g.mark, Math.min(1, threshold / transform.scale))
  }

  function abort(e: Pointer) {
    const g = gesture.current
    if (!g || (g.mode === 'pinch' ? !touches.current.has(e.pointerId) : g.id !== e.pointerId)) return
    gesture.current = null
    touches.current.clear()
    setMoving(null)
    setDraft(null)
    onPending(!!polygon)
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={`${t('viewport')} · ${t(tool)}`}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          touchAction: 'none',
          userSelect: 'none',
          cursor: pan ? 'grab' : tool === 'select' ? 'default' : 'crosshair',
        }}
        onPointerDown={down}
        onPointerMove={(e) => motion(e, false)}
        onPointerUp={(e) => motion(e, true)}
        onPointerCancel={abort}
        onLostPointerCapture={abort}
        onKeyDown={(e) => {
          if (e.code === 'Space' && !composing(e.nativeEvent) && !e.ctrlKey && !e.altKey && !e.metaKey) {
            e.preventDefault()
            e.stopPropagation()
            setSpace(true)
          }
        }}
        onKeyUp={(e) => {
          if (e.code === 'Space') setSpace(false)
        }}
        onBlur={() => setSpace(false)}
      />
      {visible && error && (
        <div
          role="status"
          style={{
            position: 'absolute',
            inset: 'auto 8px 8px',
            pointerEvents: 'none',
            background: 'var(--dsw-alias-bg-layer-1)',
            padding: '4px 8px',
            borderRadius: 6,
          }}
        >
          {t('tooSmall')}
        </div>
      )}
    </div>
  )
})
