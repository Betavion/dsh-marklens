import * as React from 'react'
import type { Access } from '../export/limits'
import { Canvas } from '../canvas'
import type { CanvasHandle, Draft, Ink, Mark, Original, T, Tool } from '../core/types'
import { type Action, type Timeline, edit, fresh } from '../core/history'
import type { Controller } from '../integrations/dsh/controller'
import { Icon, Tools, colors, keys } from './Toolbar'
import {
  composing,
  listHeight,
  listMinimum,
  listMaximum,
  revealRow,
  selection,
  selectForTool,
} from '../core/interaction'
import { Preview } from './Preview'

type Props = {
  access: Access
  tabId: string
  controller: Controller
  original: Original
  docKey: string
  t: T
  signal: AbortSignal
  visible: boolean
}
export function Editor(props: Props) {
  const { controller, docKey, signal, t, tabId } = props
  // Opening the same content address should focus, not replace live edits.
  const original = React.useRef(props.original).current
  const [ready, set] = React.useState<{ image: ImageBitmap; draft: Draft }>()
  const [error, fail] = React.useState('')
  const [attempt, retry] = React.useReducer((n) => n + 1, 0)
  React.useEffect(() => {
    const detach = controller.attach(docKey, original.sessionId, tabId)
    let live = true,
      image: ImageBitmap | undefined
    async function load() {
      fail('')
      const stored = await controller.restore(docKey).catch(() => {
        throw Error('recoverError')
      })
      if (!live || signal.aborted) return
      const draft = stored ? { ...stored, original } : fresh(original, docKey)
      const bitmap = await createImageBitmap(original.blob)
      if (!live || signal.aborted) return bitmap.close()
      if (bitmap.width !== original.width || bitmap.height !== original.height) {
        bitmap.close()
        throw Error('size')
      }
      image = bitmap
      if (!stored) controller.queue(draft)
      set({ image, draft })
    }
    void load().catch((e) => {
      if (live) fail(e.message === 'recoverError' ? 'recoverError' : 'loadError')
    })
    return () => {
      live = false
      detach()
      image?.close()
    }
  }, [attempt, controller, docKey, signal, original, tabId])
  if (error)
    return (
      <div role="alert">
        {t(error)}{' '}
        <button type="button" onClick={retry}>
          {t('retry')}
        </button>
        {error === 'recoverError' && (
          <button
            type="button"
            onClick={() => {
              controller.temporary(docKey)
              retry()
            }}
          >
            {t('temporary')}
          </button>
        )}
      </div>
    )
  if (!ready)
    return (
      <div role="status">
        {t('loading')}
        <progress />
      </div>
    )
  return <Workspace {...props} {...ready} />
}

function Workspace({
  controller,
  access,
  signal,
  visible,
  image,
  t,
  draft: initial,
}: Props & { image: ImageBitmap; draft: Draft }) {
  const timeline = React.useRef<Timeline>({ past: [], future: [], draft: initial })
  const [history, setHistory] = React.useState(timeline.current)
  const { draft, past, future } = history
  const { marks, view, original } = draft
  const [tool, setTool] = React.useState<Tool>('rect')
  const [ink, setInk] = React.useState<Ink>({
    color: colors[0],
    width: Math.max(2, Math.min(64, Math.round(Math.max(image.width, image.height) / 400))),
  })
  const [request, select] = React.useState(() => selection(null))
  const selected = request.id
  const [pending, plot] = React.useState(false)
  const [shown, show] = React.useState(true)
  const [focusRequest, focus] = React.useState<{ id: number } | null>(null)
  const [inline, pop] = React.useState(false)
  const [preview, review] = React.useState(false)
  const [message, say] = React.useState('')
  const [expanded, expand] = React.useState(true)
  const [height, resize] = React.useState(134)
  const group = React.useRef(0)
  const canvas = React.useRef<CanvasHandle>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<{ y: number; h: number } | null>(null)
  const current = marks.find((m) => m.id === selected)
  const status = React.useSyncExternalStore(controller.subscribe, () => controller.status(draft.key))
  const polygon = pending && tool === 'polygon'
  React.useEffect(() => {
    if (!visible) {
      review(false)
      void controller.flush(draft.key)
    }
  }, [visible, controller, draft.key])
  React.useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!row || !list.current) return
    const parent = list.current
    parent.scrollTop = revealRow(row.offsetTop, row.offsetHeight, parent.scrollTop, parent.clientHeight)
  }, [request, expanded, height, marks.length, preview])

  function apply(action: Action) {
    const next = edit(timeline.current, action)
    if (next === timeline.current) return
    next.draft.updated = Date.now()
    timeline.current = next
    setHistory(next)
    controller.queue(next.draft, action.type === 'view' ? 250 : 'group' in action && action.group ? 800 : 0)
    if (action.type !== 'view') say('')
  }
  function choose(value: Tool) {
    if (pending) return
    show(true)
    setTool(value)
    select(selectForTool(value, selected))
    pop(false)
  }
  function pick(id: number | null) {
    select(selection(id))
    pop(false)
    if (id !== null) expand(true)
  }
  function put(mark: Mark) {
    apply({ type: 'put', mark })
  }
  function changeText(mark: Mark, note: string) {
    apply({ type: 'put', mark: { ...mark, note }, group: `${mark.id}:${group.current}` })
  }
  function remove(id: number) {
    apply({ type: 'delete', id })
    pick(null)
  }
  function travel(type: 'undo' | 'redo') {
    if (pending) {
      if (type === 'undo') canvas.current?.undoPoint()
      return
    }
    apply({ type })
    pick(null)
  }
  function closeNote() {
    pop(false)
    canvas.current?.focus()
  }
  function keydown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (
      composing(e.nativeEvent) ||
      e.altKey ||
      e.defaultPrevented ||
      (e.target as HTMLElement).closest('textarea,input,select,[contenteditable=true]')
    )
      return
    const key = e.key.toLowerCase()
    if (e.ctrlKey || e.metaKey) {
      if (key === 'z') travel(e.shiftKey ? 'redo' : 'undo')
      else if (key === '0') canvas.current?.zoom(0)
      else return
    } else if (key === 'escape') {
      canvas.current?.cancel()
      pick(null)
    } else if (key === 'delete' && current && !pending) remove(current.id)
    else if (key === 'enter' && polygon && (e.target as HTMLElement).tagName !== 'BUTTON')
      canvas.current?.finish()
    else if (keys[key]) choose(keys[key])
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const hint =
    tool === 'polygon'
      ? 'polygonHint'
      : tool === 'select'
        ? 'selectHint'
        : tool === 'pin'
          ? 'pinHint'
          : tool === 'pan'
            ? 'panHint'
            : 'drawHint'
  if (preview && visible)
    return (
      <Preview
        access={access}
        ctx={controller.ctx}
        draft={draft}
        image={image}
        signal={signal}
        t={t}
        back={() => review(false)}
        done={() => {
          apply({ type: 'imported' })
          say('success')
          review(false)
        }}
      />
    )
  return (
    <div className="ml-body" onKeyDown={keydown}>
      <div className="ml-row">
        <strong className="ml-name ml-grow" title={original.name}>
          {original.name}
        </strong>
        <small>
          {image.width} × {image.height}
        </small>
        <small role="status">{t(controller.isTemporary(draft.key) ? 'temporaryWarning' : status)}</small>
        {status === 'storageError' && !controller.isTemporary(draft.key) && (
          <button type="button" onClick={() => void controller.flush(draft.key)}>
            {t('retry')}
          </button>
        )}
      </div>
      <Tools
        tool={tool}
        choose={choose}
        ink={current ?? ink}
        id={current?.id}
        t={t}
        disabled={pending}
        change={(next) => (current ? put({ ...current, ...next }) : setInk(next))}
      />
      <div className="ml-row">
        <Icon
          name="undo"
          title={t('undo')}
          disabled={!pending && !past.length}
          onClick={() => travel('undo')}
        />
        <Icon
          name="redo"
          title={t('redo')}
          disabled={pending || !future.length}
          onClick={() => travel('redo')}
        />
        <Icon
          name="delete"
          title={t('delete')}
          disabled={pending || !current}
          onClick={() => current && remove(current.id)}
        />
        <button
          type="button"
          disabled={pending || !marks.length}
          onClick={() => {
            if (window.confirm(t('confirmClear'))) {
              apply({ type: 'clear' })
              pick(null)
            }
          }}
        >
          {t('clear')}
        </button>
        <Icon
          name={shown ? 'hide' : 'show'}
          title={t(shown ? 'hide' : 'show')}
          aria-pressed={!shown}
          disabled={pending}
          onClick={() => {
            show(!shown)
            pick(null)
          }}
        />
        <span className="ml-grow" />
        <Icon name="zoomOut" title={t('zoomOut')} onClick={() => canvas.current?.zoom('out')} />
        <button type="button" title={t('actual')} onClick={() => canvas.current?.zoom(1)}>
          1:1
        </button>
        <Icon name="zoomIn" title={t('zoomIn')} onClick={() => canvas.current?.zoom('in')} />
        <button type="button" aria-pressed={!view.zoom} onClick={() => canvas.current?.zoom(0)}>
          {t('fit')}
        </button>
      </div>
      <div className="ml-row">
        <small className="ml-grow">{shown ? `${t(tool)} · ${t(hint)}` : t('mlOriginal')}</small>
        {polygon && (
          <>
            <button type="button" onClick={() => canvas.current?.finish()}>
              {t('finish')}
            </button>
            <button type="button" onClick={() => canvas.current?.cancel()}>
              {t('cancel')}
            </button>
          </>
        )}
      </div>
      <div
        className="ml-viewport"
        onPointerDownCapture={(e) => {
          if ((e.target as HTMLElement).tagName === 'CANVAS') pop(false)
        }}
      >
        <Canvas
          ref={canvas}
          image={image}
          tool={tool}
          marks={marks}
          ink={ink}
          view={view}
          selected={selected}
          nextId={draft.nextId}
          t={t}
          focusRequest={focusRequest}
          onPending={(value) => {
            controller.drawing(draft.key, value)
            plot(value)
          }}
          onView={(value) => apply({ type: 'view', view: value })}
          onSelect={pick}
          visible={shown}
          onTool={choose}
          onCreate={(mark) => {
            put(mark)
            pick(mark.id)
            pop(true)
          }}
          onChange={put}
        />
        {current && inline && (
          <Inline
            key={current.id}
            mark={current}
            canvas={canvas}
            t={t}
            view={view}
            start={() => group.current++}
            onText={(v) => changeText(current, v)}
            close={closeNote}
          />
        )}
      </div>
      <div
        className="ml-split"
        role="separator"
        aria-label={t('resize')}
        aria-valuenow={height}
        aria-valuemin={listMinimum}
        aria-valuemax={listMaximum}
        tabIndex={0}
        onPointerDown={(e) => {
          drag.current = { y: e.clientY, h: height }
          e.currentTarget.setPointerCapture(e.pointerId)
          expand(true)
        }}
        onPointerMove={(e) => {
          if (drag.current) resize(listHeight(drag.current.h + drag.current.y - e.clientY))
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onKeyDown={(e) => {
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault()
            resize(listHeight(height + (e.key === 'ArrowUp' ? 16 : -16)))
          }
        }}
      />
      <div className="ml-row">
        <button type="button" aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {t('notes')} ({marks.length}) {expanded ? '⌃' : '⌄'}
        </button>
        {current && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setTool('select')
              pop(false)
              show(true)
              focus({ id: current.id })
            }}
          >
            {t('style')} #{current.id}
          </button>
        )}
      </div>
      {expanded && marks.length > 0 && (
        <div className="ml-list" ref={list} style={{ height }}>
          {marks.map((mark) => (
            <div className="ml-item" key={mark.id} aria-current={mark.id === selected}>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  pick(mark.id)
                  setTool('select')
                  show(true)
                  focus({ id: mark.id })
                }}
              >
                <span className="ml-chip" style={{ background: mark.color }} /> #{mark.id} {t(mark.type)}
              </button>
              {mark.id === selected ? (
                <textarea
                  aria-label={`${t('notes')} #${mark.id}`}
                  value={mark.note}
                  rows={2}
                  placeholder={t('note')}
                  onFocus={() => {
                    pop(false)
                    group.current++
                  }}
                  onChange={(e) => changeText(mark, e.target.value)}
                />
              ) : (
                <button
                  type="button"
                  className="ml-excerpt"
                  disabled={pending}
                  onClick={() => {
                    pick(mark.id)
                    setTool('select')
                    show(true)
                    focus({ id: mark.id })
                  }}
                >
                  {mark.note || t('empty')}
                </button>
              )}
              <Icon
                name="delete"
                disabled={pending}
                title={`${t('delete')} #${mark.id}`}
                onClick={() => remove(mark.id)}
              />
            </div>
          ))}
        </div>
      )}
      <textarea
        aria-label={t('general')}
        rows={2}
        placeholder={t('general')}
        value={draft.general}
        onFocus={() => {
          group.current++
          pop(false)
        }}
        onChange={(e) => apply({ type: 'general', text: e.target.value, group: `general:${group.current}` })}
      />
      <div className="ml-row ml-footer">
        <small className="ml-grow" role="status">
          {t(message || 'privacy')}
        </small>
        <button
          type="button"
          className="ml-primary"
          disabled={pending || (!marks.length && !draft.general.trim())}
          onClick={() => {
            pop(false)
            focus(null)
            review(true)
          }}
        >
          {t('preview')} ›
        </button>
      </div>
    </div>
  )
}

function Inline({
  canvas,
  mark,
  view,
  t,
  start,
  onText,
  close,
}: {
  canvas: React.RefObject<CanvasHandle | null>
  mark: Mark
  view: Draft['view']
  t: T
  start: () => void
  onText: (s: string) => void
  close: () => void
}) {
  const box = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const node = box.current,
      parent = node?.parentElement
    if (!node || !parent) return
    const position = () => {
      const p = canvas.current?.anchor(mark)
      if (!p) return
      const y = p.y + node.offsetHeight + 10 > parent.clientHeight ? p.y - node.offsetHeight - 10 : p.y + 10
      node.style.left = `${Math.max(4, Math.min(parent.clientWidth - node.offsetWidth - 4, p.x + 8))}px`
      node.style.top = `${Math.max(4, Math.min(parent.clientHeight - node.offsetHeight - 4, y))}px`
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(parent)
    observer.observe(node)
    return () => observer.disconnect()
  }, [mark, view, canvas])
  return (
    <div className="ml-inline" ref={box}>
      <textarea
        autoFocus
        rows={2}
        aria-label={`${t('notes')} #${mark.id}`}
        value={mark.note}
        placeholder={t('note')}
        onFocus={start}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (!composing(e.nativeEvent) && (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey))) {
            e.preventDefault()
            close()
          }
        }}
      />
      <div className="ml-row">
        <small className="ml-grow">
          #{mark.id} {t(mark.type)}
        </small>
        <button type="button" onClick={close}>
          {t(mark.note ? 'finish' : 'skip')}
        </button>
      </div>
    </div>
  )
}
