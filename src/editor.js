export default function editor(React, model, paint, adapter, css) {
  const { createElement: h, useState, useEffect, useRef, useReducer, useLayoutEffect } = React
  const paths = {
    select: 'M5 3l15 10-7 1-4 7z', rect: 'M3 5h18v14H3z',
    circle: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0', ellipse: 'M22 12a10 7 0 1 1-20 0 10 7 0 1 1 20 0',
    polygon: 'M3 10l8-7 10 6-3 11H7z', pen: 'M2 16C6 5 11 3 9 12S9 22 13 14s5-6 4-2-1 7 5 0',
    line: 'M4 20L20 4', arrow: 'M4 20L20 4M9 4h11v11', undo: 'M9 5l-6 6 6 6M3 11h11q7 0 7 8',
    redo: 'M15 5l6 6-6 6M21 11H10q-7 0-7 8', delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
    minus: 'M5 12h14', plus: 'M5 12h14M12 5v14', download: 'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5',
  }
  function button(label, action, options = {}, icon) {
    return h('button', { type: 'button', title: label, 'aria-label': label, onClick: action, ...options },
      icon ? h('svg', { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: paths[icon] })) : label)
  }
  function Editor({ ctx, source, signal, sessionId, t }) {
    const [image, setImage] = useState(null)
    const [error, setError] = useState('')
    const [attempt, retry] = useReducer(n => n+1, 0)
    useEffect(() => {
      const controller = new AbortController()
      const abort = () => controller.abort()
      let bitmap
      setError('')
      if (signal.aborted) return
      signal.addEventListener('abort', abort)
      adapter.load(ctx, sessionId, source, controller.signal).then(result => {
        if (controller.signal.aborted) return result.close()
        bitmap = result
        setImage(result)
      }).catch(e => { if (!controller.signal.aborted) setError(e.message === 'size' ? 'size' : 'loadError') })
      return () => { signal.removeEventListener('abort', abort); abort(); bitmap?.close() }
    }, [attempt, sessionId, source, signal, ctx])
    return h('section', { className: 'dia', 'aria-label': t('title') }, h('style', null, css),
      error ? h('div', { role: 'alert' }, t(error), button(t('retry'), retry))
        : image ? h(Workspace, { ctx, image, sessionId, signal, source, t })
          : h('div', { role: 'status' }, t('loading'), h('progress')))
  }
  function Workspace({ ctx, image, sessionId, signal, source, t }) {
    const [history, dispatch] = useReducer(model.history, { past: [], items: [], future: [] })
    const { items, past, future } = history
    const [tool, setTool] = useState('rect')
    const [color, setColor] = useState(model.colors[0])
    const [selected, select] = useState(null)
    const [pending, setPending] = useState(null)
    const [moving, setMoving] = useState(null)
    const [zoom, setZoom] = useState(1)
    const [status, setStatus] = useState('')
    const [busy, setBusy] = useState(false)
    const [name] = useState(() => `review-${Date.now().toString(36)}.png`)
    const [download, setDownload] = useState(null)
    const canvas = useRef(null), gesture = useRef(null), nextId = useRef(1), noteGroup = useRef(0)
    const alive = useRef(true)
    const current = items.find(m => m.id === selected)
    const polygon = pending?.type === 'polygon'
    const prompt = model.describe(name, image, items, t)
    const label = (source.name || source.path || t('title')).split(/[\\/]/).pop()
    const scale = () => image.width / Math.max(1, canvas.current.getBoundingClientRect().width)
    useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
    useEffect(() => () => { if (download) URL.revokeObjectURL(download) }, [download])
    useLayoutEffect(() => {
      const el = canvas.current
      function redraw() {
        if (!el.clientWidth || !image.width) return
        const ratio = Math.min(2, window.devicePixelRatio || 1, 4096/Math.max(el.clientWidth,el.clientHeight))
        const width = Math.max(1, Math.round(el.clientWidth * ratio)), height = Math.max(1, Math.round(el.clientHeight * ratio))
        if (el.width !== width || el.height !== height) { el.width = width; el.height = height }
        const marks = moving ? items.map(m => m.id === moving.id ? moving : m) : items
        paint.render(el, image, marks, scale(), selected, pending)
      }
      redraw()
      const observer = new ResizeObserver(redraw)
      observer.observe(el)
      return () => observer.disconnect()
    }, [image, items, moving, pending, selected, zoom])

    function reset() {
      gesture.current = null; setMoving(null); setPending(null)
    }
    function commit(next, group) {
      dispatch({ items: next, group }); setStatus(''); setDownload(null)
    }
    function change(mark, group) { commit(items.map(m => m.id === mark.id ? mark : m), group) }
    function remove() { commit(items.filter(m => m.id !== selected)); select(null) }
    function travel(type) {
      reset(); select(null); setDownload(null); setStatus(''); dispatch({ type })
    }
    function finish(mark) {
      if (!model.valid(mark, 2 * scale())) { setStatus('tooSmall'); return }
      nextId.current++
      commit([...items, mark]); select(mark.id); reset()
    }
    function getPoint(event) { return model.point(event, canvas.current.getBoundingClientRect(), image) }
    function down(event) {
      if (event.button !== 0 || !event.isPrimary || busy || gesture.current) return
      const p = getPoint(event)
      const mark = { id: nextId.current, type: tool, points: [p], color, note: '' }
      setStatus('')
      if (tool === 'polygon') {
        select(null)
        if (!polygon) return setPending(mark)
        if (pending.points.length >= 3 && model.distance(pending.points[0],p) < 10 * scale()) return finish(pending)
        if (model.distance(pending.points.at(-1),p) > scale()) setPending({ ...pending, points: [...pending.points,p] })
        return
      }
      if (tool === 'select') {
        const hit = paint.hit(canvas.current, image, items, p, scale())
        select(hit?.id ?? null)
        if (!hit) return
        gesture.current = { pointer: event.pointerId, origin: p, original: hit }
      } else {
        select(null)
        gesture.current = { pointer: event.pointerId, mark }
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    function motion(event, end) {
      const active = gesture.current
      if (!active || active.pointer !== event.pointerId) return
      const p = getPoint(event)
      if (active.original) {
        const shifted = model.move(active.original, active.origin, p, image)
        if (!end) return setMoving(shifted)
        if (shifted !== active.original) change(shifted)
      } else {
        active.mark = model.drag(active.mark, p)
        if (!end) return setPending(active.mark)
        finish(active.mark)
      }
      reset()
    }
    async function output(manual) {
      if (busy || !items.length || pending || gesture.current) return
      setBusy(true); setStatus('')
      try {
        const insert = manual ? null : adapter.prepare(ctx, sessionId, signal)
        const blob = await paint.encode(image, items)
        if (!alive.current || signal.aborted) return
        if (manual) {
          setDownload(URL.createObjectURL(blob)); setStatus('ready')
        } else {
          insert(new File([blob], name, { type: 'image/png' }), prompt)
          setStatus('success')
        }
      } catch (e) {
        setStatus(['stale', 'unsupported', 'busy'].includes(e.message) ? e.message : 'failed')
      } finally { setBusy(false) }
    }
    function keydown(e) {
      if (e.isComposing || busy || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'Escape') { reset(); select(null) }
      else if (e.key === 'Delete' && current) remove()
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') travel(e.shiftKey ? 'redo' : 'undo')
      else return
      e.preventDefault(); e.stopPropagation()
    }
    const icon = (key, action, options) => button(t(key), action, { key, ...options }, key)
    const blocked = !items.length || !!pending || !!moving || busy
    const hint = tool === 'polygon' ? 'polygonHint' : tool === 'select' ? 'selectHint' : 'drawHint'
    return h('div', { className: 'dia-body', onKeyDown: keydown },
      h('fieldset', { disabled: busy, className: 'dia-controls' },
        h('div', { className: 'dia-row' }, h('strong', { title: label }, label),
          h('small', null, `${image.width} × ${image.height}`),
          icon('undo', () => travel('undo'), { disabled: !past.length || !!pending }),
          icon('redo', () => travel('redo'), { disabled: !future.length || !!pending })),
        h('div', { className: 'dia-row', role: 'group', 'aria-label': t('tools') },
          model.tools.map(key => icon(key, () => { reset(); setTool(key); select(null); setStatus('') }, { 'aria-pressed': tool === key }))),
        h('div', { className: 'dia-row' }, h('small', null, current ? `#${current.id}` : t('ink')),
          model.colors.map(c => button(`${t('ink')} ${c}`, () => {
            if (current) change({ ...current, color: c })
            else { setColor(c); if (pending) setPending({ ...pending, color: c }) }
          }, { key: c, className: 'dia-swatch', style: { '--ink': c }, 'aria-pressed': (current?.color ?? color) === c })),
          h('span', { className: 'dia-spacer' }), icon('minus', () => setZoom(Math.max(0.5,zoom/1.5))),
          button(t('fit'), () => setZoom(1), { 'aria-pressed': zoom === 1 }), icon('plus', () => setZoom(Math.min(8,zoom*1.5)))),
        h('div', { className: 'dia-row' }, h('small', null, `${t(tool)} · ${t(hint)}`),
          polygon && button(t('finish'), () => finish(pending), { disabled: pending.points.length < 3 }),
          polygon && button(t('cancel'), reset)),
        h('div', { className: 'dia-viewport', tabIndex: 0, 'aria-label': t('viewport') },
          h('canvas', { ref: canvas, tabIndex: 0, 'aria-label': t(tool),
            style: { width: `${zoom*100}%`, aspectRatio: `${image.width}/${image.height}`, cursor: tool === 'select' ? 'move' : 'crosshair' },
            onPointerDown: down, onPointerMove: e => motion(e,false), onPointerUp: e => motion(e,true),
            onPointerCancel: reset, onLostPointerCapture: e => { if (gesture.current?.pointer === e.pointerId) reset() },
          })),
        items.length > 0 && h('div', { className: 'dia-list', 'aria-label': t('notes') },
          items.map(mark => button(`#${mark.id} ${t(mark.type)} · ${mark.note || t('empty')}`, () => {
            reset(); setTool('select'); select(mark.id)
          }, { key: mark.id, 'aria-pressed': selected === mark.id, style: { '--ink': mark.color } }))),
        current && h('div', { className: 'dia-note' },
          h('textarea', { rows: 2, placeholder: `#${selected} · ${t('note')}`, value: current.note,
            'aria-label': `#${selected} ${t('notes')}`, onFocus: () => noteGroup.current++,
            onChange: e => change({ ...current, note: e.target.value }, `${selected}-${noteGroup.current}`),
          }), icon('delete', remove))),
      h('div', { className: 'dia-footer' },
        busy ? h('progress', { 'aria-label': t('loading') }) : h('small', { role: 'status' }, t(status || 'privacy')),
        download && h('a', { href: download, download: name }, name),
        h('div', { className: 'dia-row' },
          h('details', null, h('summary', null, `${t('preview')} (${items.length})`),
            h('textarea', { readOnly: true, rows: 5, 'aria-label': t('preview'), value: prompt, onFocus: e => e.target.select() })),
          icon('download', () => output(true), { disabled: blocked }),
          button(t('insert'), () => output(false), { className: 'dia-primary', disabled: blocked }))))
  }
  return Editor
}
