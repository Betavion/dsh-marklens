import type { Draft, Original, Source, T } from '../../core/types'
import { deleteDraft, fingerprint, getDraft, keyFor, listDrafts, loadOriginal, saveDraft } from '../../persistence'

export type BrowserImage = { kind: 'image'; id: string; previewUrl: string; file: File }
type Saved = { key: string; name: string; updated: number; count: number }
type Snapshot = { pending: number; saved: Saved[]; error: string; unavailable: boolean }
type Pending = { draft: Draft; timer?: ReturnType<typeof setTimeout>; previous?: Promise<void>; task?: Promise<void>; failed: boolean }

// Narrow Cordis boundary. No client package is imported into the browser bundle.
export type Host = {
  effect: (create: () => () => void) => void
  inject: (keys: string[], run: (child: Host) => void) => void
  locale: { register: (ns: string, copy: unknown) => () => void; bind: (ns: string) => T }
  slots: { register: (options: object, component: unknown) => () => void; inject: (name: string, register: () => () => void) => () => void }
  contextMenus: { register: (options: object) => () => void }
  sidebarRightTabs: { register: (definition: object) => () => void }
  sidebarRight: { mounted: { getSnapshot(): string | undefined }; openContent: (kind:string, source: object, options: {key:string}) => void }
  sessions: { binding: (id:string) => unknown }
  get: (key: string) => any
}
export const kind = 'marklens'
export const supported = (s: Partial<Source>) => s.path ? /\.(png|webp|jpe?g|gif)$/i.test(s.path)
  : /^(blob:|data:image\/(png|jpeg|gif|webp);base64,)/i.test(s.url ?? '')

export function images(ctx: Host, ids: readonly string[]): BrowserImage[] {
  try {
    const resolved = ctx.get('conversation')?.resolveDraftAttachments?.(ids) ?? []
    return resolved.filter((a:BrowserImage) => a.kind === 'image' && ids.includes(a.id))
  } catch { return [] }
}

export async function withAttachment(ctx:Host, original:Original, signal:AbortSignal):Promise<Original> {
  const binding = ctx.sessions.binding(original.sessionId) as {ctx:unknown} | undefined
  if (!binding) throw Error('stale')
  const input = ctx.get('conversation').input.for(binding.ctx)
  const ids = input.state.getSnapshot().attachmentIds
  for (const item of images(ctx, ids)) {
    signal.throwIfAborted()
    if (item.file === original.blob || (item.file.size === original.blob.size && await fingerprint(item.file) === original.hash)) {
      return { ...original, draftId: item.id }
    }
  }
  return { ...original, draftId: undefined }
}

// One controller per plugin lifetime. Jobs live outside React so closing a tab
// can flush text edits; a failed save remains recoverable until page unload.
export class Controller {
  private abort = new AbortController()
  private states = new Map<string, Snapshot>()
  private listeners = new Set<() => void>()
  private jobs = new Map<string, Pending>()
  private generations = new Map<string, number>()
  private active = new Set<string>()
  private deleting = new Set<string>()
  constructor(readonly ctx: Host) {}
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => {this.listeners.delete(fn)} }
  state = (id:string) => {
    if (!this.states.has(id)) this.states.set(id, { pending:0, saved:[], error:'', unavailable:false })
    return this.states.get(id)!
  }
  update(id:string, delta:Partial<Snapshot>) {
    this.states.set(id, {...this.state(id), ...delta})
    this.listeners.forEach(fn => fn())
  }
  async refresh(id:string) {
    const seq = (this.generations.get(id) ?? 0) + 1
    this.generations.set(id, seq)
    let entries:Saved[] = [], unavailable = false
    try { entries = await listDrafts(id) } catch { unavailable = true }
    if (seq !== this.generations.get(id) || this.abort.signal.aborted) return
    const saved = new Map(entries.map(entry => [entry.key,entry]))
    for (const {draft} of this.jobs.values()) {
      if (draft.original.sessionId === id) saved.set(draft.key, {key:draft.key,name:draft.original.name,updated:draft.updated,count:draft.marks.length})
    }
    this.update(id, {saved:[...saved.values()].sort((a,b)=>b.updated-a.updated),unavailable})
  }
  async open(source:Source) {
    const id = source.sessionId
    const current = () => this.ctx.sidebarRight.mounted.getSnapshot() === id && !this.abort.signal.aborted
    if (!current()) throw Error('stale')
    this.update(id, { pending:this.state(id).pending+1, error:'' })
    try {
      const cached = source.key && this.jobs.get(source.key)
      const original = cached ? cached.draft.original : await loadOriginal(this.ctx, source, this.abort.signal)
      const key = keyFor(id,original.hash)
      if (!current() || original.sessionId !== id || this.deleting.has(key)) throw Error('stale')
      this.ctx.sidebarRight.openContent(kind, { original, key }, { key })
    } catch (e) {
      this.update(id, { error:e instanceof Error && e.message === 'size' ? 'size' : 'loadError' })
      throw e
    } finally { this.update(id, { pending:this.state(id).pending-1 }) }
  }
  attach(key:string) {
    this.active.add(key)
    return () => { this.active.delete(key); void this.flush(key) }
  }
  async restore(key:string) {
    const local = this.jobs.get(key)?.draft
    if (local) return local
    return await getDraft(key)
  }
  async discard(id:string, key:string) {
    if (this.active.has(key)) return this.update(id, { error:'closeFirst' })
    if (this.deleting.has(key) || !this.state(id).saved.some(x=>x.key===key)) return
    this.deleting.add(key)
    try {
      const job = this.jobs.get(key)
      clearTimeout(job?.timer)
      await (job?.task ?? job?.previous)
      await deleteDraft(key)
      this.jobs.delete(key)
      this.update(id, {error:''})
    } catch { this.update(id, {error:'storageError'}) }
    finally { this.deleting.delete(key); void this.refresh(id) }
  }
  status(key:string) {
    const job = this.jobs.get(key)
    return !job ? 'saved' : job.failed ? 'storageError' : 'saving'
  }
  queue(draft:Draft, delay=0) {
    const old = this.jobs.get(draft.key)
    clearTimeout(old?.timer)
    const entry:Pending = {draft, failed:false, previous:old?.task ?? old?.previous}
    this.jobs.set(draft.key,entry)
    entry.timer = setTimeout(() => void this.flush(draft.key), delay)
    this.update(draft.original.sessionId,{})
  }
  async flush(key:string): Promise<void> {
    const entry = this.jobs.get(key)
    if (!entry) return
    clearTimeout(entry.timer)
    if (entry.task) return entry.task
    entry.failed = false
    entry.task = (async () => {
      await entry.previous
      if (this.jobs.get(key) !== entry) return
      try {
        await saveDraft(entry.draft)
        if (this.jobs.get(key) === entry) this.jobs.delete(key)
      } catch {
        entry.failed = true
        if (this.jobs.get(key) === entry) this.update(entry.draft.original.sessionId,{error:'storageError'})
      } finally {
        entry.task = undefined
        this.update(entry.draft.original.sessionId,{})
        void this.refresh(entry.draft.original.sessionId)
      }
    })()
    await entry.task
  }
  flushAll = () => { for (const key of this.jobs.keys()) void this.flush(key) }
  beforeUnload = (event:BeforeUnloadEvent) => {
    if (!this.jobs.size) return
    this.flushAll(); event.preventDefault(); event.returnValue = true
  }
  dispose() { this.abort.abort(); this.flushAll(); this.listeners.clear() }
}
