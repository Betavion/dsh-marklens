import * as React from 'react'
import type { Access } from '../export/limits'
import { encode } from '../canvas'
import type { Draft, Mode, T } from '../core/types'
import { plan, prepare } from '../export'
import { type Host, withAttachment } from '../integrations/dsh/controller'

type Props = {
  access: Access
  ctx: Host
  draft: Draft
  image: ImageBitmap
  signal: AbortSignal
  t: T
  back: () => void
  done: () => void
}
type Result = {
  preview: ReturnType<typeof plan>
  txn?: ReturnType<typeof prepare>
  guide: Blob | null
  error: string
}
function reason(e: unknown) {
  return e instanceof Error &&
    ['busy', 'stale', 'unsupported', 'tooLarge', 'tooMany', 'denied', 'totalLimit'].includes(e.message)
    ? e.message
    : 'failed'
}
function useURL(blob?: Blob | null) {
  const [url, set] = React.useState('')
  React.useEffect(() => {
    if (!blob) {
      set('')
      return
    }
    const value = URL.createObjectURL(blob)
    set(value)
    return () => URL.revokeObjectURL(value)
  }, [blob])
  return url
}
export function Preview(props: Props) {
  const [mode, choose] = React.useState<Mode>('full')
  return (
    <section className="ml-preview">
      <div className="ml-row">
        <button type="button" onClick={props.back}>
          ‹ {props.t('back')}
        </button>
        <select aria-label={props.t('mode')} value={mode} onChange={(e) => choose(e.target.value as Mode)}>
          {['full', 'guide', 'text'].map((m) => (
            <option key={m} value={m}>
              {props.t(m)}
            </option>
          ))}
        </select>
      </div>
      <Review {...props} mode={mode} key={mode} />
    </section>
  )
}
function Review({ access, ctx, draft, image, signal, t, back, done, mode }: Props & { mode: Mode }) {
  const [result, set] = React.useState<Result>()
  const [status, say] = React.useState('')
  const [attempt, retry] = React.useReducer((n) => n + 1, 0)
  const area = React.useRef<HTMLTextAreaElement>(null)
  const originalURL = useURL(mode === 'full' ? draft.original.blob : null)
  const guideURL = useURL(result?.guide)
  React.useEffect(() => {
    const abort = new AbortController()
    const stop = () => abort.abort()
    if (signal.aborted) return
    signal.addEventListener('abort', stop)
    set(undefined)
    say('')
    async function generate() {
      let txn: Result['txn'],
        error = '',
        guide = null
      try {
        const original =
          mode === 'full' ? await withAttachment(ctx, draft.original, abort.signal) : draft.original
        txn = prepare(ctx, { ...draft, original }, mode, abort.signal)
      } catch (e) {
        error = reason(e)
      }
      const preview = plan(draft, mode, t, txn)
      if (mode !== 'text' && !abort.signal.aborted) {
        try {
          guide = await encode(image, draft.marks)
        } catch {
          error = 'failed'
          txn = undefined
        }
      }
      try {
        txn?.validate(access, guide)
      } catch (e) {
        error = reason(e)
        txn = undefined
      }
      if (!abort.signal.aborted) set({ txn, error, guide, preview })
    }
    void generate()
    return () => {
      stop()
      signal.removeEventListener('abort', stop)
    }
  }, [signal, ctx, draft, mode, t, image, attempt, access])
  if (!result) return <progress aria-label={t('loading')} />
  const { guide, txn, preview, error } = result
  const duplicate = draft.imported === draft.revision
  function commit() {
    if (!txn || signal.aborted) return
    try {
      txn.validate(access, guide)
      txn.commit(guide, preview.text, preview.guideName)
    } catch (e) {
      set({ preview, guide, txn: undefined, error: reason(e) })
      return
    }
    done()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(preview.text)
      say('copied')
    } catch {
      area.current?.focus()
      area.current?.select()
      say('manual')
    }
  }
  return (
    <>
      <div className="ml-figures">
        {mode === 'full' && originalURL && (
          <figure>
            <img src={originalURL} alt={t('mlOriginal')} />
            <figcaption>
              {txn?.reuse && `${t('reuse')} · `}
              {preview.originalName}
            </figcaption>
          </figure>
        )}
        {mode !== 'text' && guideURL && (
          <figure>
            <img src={guideURL} alt={t('mlGuide')} />
            <figcaption>{preview.guideName}</figcaption>
          </figure>
        )}
      </div>
      <textarea ref={area} aria-label={t('notes')} readOnly rows={9} value={preview.text} />
      <div className="ml-row">
        <button type="button" onClick={copy}>
          {t('copy')}
        </button>
        {guideURL && (
          <a href={guideURL} download={preview.guideName}>
            {t('download')}
          </a>
        )}
        <small role="status">{status && t(status)}</small>
      </div>
      {error && (
        <div role="alert">
          {t(error)}{' '}
          <button type="button" onClick={retry}>
            {t('retry')}
          </button>
        </div>
      )}
      {duplicate && <strong>{t('duplicate')}</strong>}
      <small>{t('warning')}</small>
      <div className="ml-row">
        <button type="button" onClick={back}>
          {t('cancel')}
        </button>
        <button type="button" className="ml-primary ml-grow" disabled={!txn} onClick={commit}>
          {t(duplicate ? 'again' : 'insert')}
        </button>
      </div>
    </>
  )
}
