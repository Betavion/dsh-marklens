import { type Access, validateBatch } from './limits'
import type { Draft, Mode } from '../core/types'
import { type Names, namesFor } from './protocol'

export { exportCopy, plan } from './protocol'

// The attachment methods live on DSH 0.3.0-rc.1's concrete ConversationController,
// not the public IConversation. Keep this version-specific boundary here.
type Attachment = { id: string; kind: 'image' | 'file'; file: File }
type Snapshot = { phase: string; draftRev: number; attachmentIds: readonly string[] }
type Binding = {
  sessionId: string
  ctx: unknown
  session: { getSnapshot(): { subagent: object | null } }
}
type Input = {
  state: { getSnapshot(): Snapshot }
  canInsertReferences(): boolean
  addAttachments(ids: string[]): boolean
  removeAttachment(id: string): boolean
}
type Conversation = {
  input: {
    for(scope: unknown): Input
    requestDraftInitialization(
      binding: Binding,
      options: { prompt: string; whenDraftExists: 'append' },
    ): string
  }
  resolveDraftAttachments(ids: string[]): readonly Attachment[]
  createDrafts(session: string, files: File[], upload: boolean): readonly Attachment[]
  releaseDraftAttachments(items: Attachment[]): void
}
type Transaction = Names & {
  reuse: boolean
  validate(access: Access, guide: Blob | null): void
  commit(guide: Blob | null, text: string, guideName: string): void
}
const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
// A workspace Blob becomes a new File when attached. Recognise it on later imports
// without retaining its bytes after DSH releases the file.
const attachedHashes = new WeakMap<File, string>()

class ImportError extends Error {}
function check(value: unknown, reason: 'stale' | 'busy' | 'unsupported' | 'failed'): asserts value {
  if (!value) throw new ImportError(reason)
}
function hostCall<T>(run: () => T): T {
  try {
    return run()
  } catch (error) {
    if (error instanceof ImportError) throw error
    throw new Error('failed', { cause: error })
  }
}

/** Capture the target before preview/PNG encoding; commit is synchronous and single-use. */
export function prepare(ctx: any, draft: Draft, mode: Mode, signal: AbortSignal): Transaction {
  return hostCall(() => {
    const { sessionId, blob, draftId, hash } = draft.original
    check(
      typeof ctx?.sidebarRight?.mounted?.getSnapshot === 'function' &&
        typeof ctx.sessions?.binding === 'function' &&
        typeof ctx.get === 'function',
      'unsupported',
    )
    const active = () => !signal.aborted && ctx.sidebarRight.mounted.getSnapshot() === sessionId
    check(active(), 'stale')
    const binding: Binding | undefined = ctx.sessions.binding(sessionId)
    check(binding?.sessionId === sessionId && binding.ctx, 'stale')
    const owner: Conversation = ctx.get('conversation')
    const hub = owner?.input
    check(
      typeof hub?.for === 'function' && typeof hub.requestDraftInitialization === 'function',
      'unsupported',
    )
    const input = hub.for(binding.ctx)
    check(
      typeof input?.state?.getSnapshot === 'function' && typeof input.canInsertReferences === 'function',
      'unsupported',
    )
    const snapshot = (): Snapshot => input.state.getSnapshot()
    const initial = snapshot()
    check(Array.isArray(initial?.attachmentIds) && Number.isInteger(initial.draftRev), 'unsupported')
    const revision = initial.draftRev
    const ids = [...initial.attachmentIds]
    const guard = (expected: string[]) => {
      // Cordis wraps a service in a fresh proxy on every get(). Compare the
      // resident hub, shell and retained Session generation, not that proxy.
      check(
        active() &&
          ctx.sessions.binding(sessionId) === binding &&
          ctx.get('conversation')?.input === hub &&
          hub.for(binding.ctx) === input,
        'stale',
      )
      const now = snapshot()
      check(now.phase === 'plain' && input.canInsertReferences(), 'busy')
      check(
        now.draftRev === revision &&
          now.attachmentIds.length === expected.length &&
          expected.every((id, i) => now.attachmentIds[i] === id),
        'stale',
      )
    }
    guard(ids)
    let existing: readonly Attachment[] = []
    if (mode !== 'text') {
      check(
        typeof File === 'function' &&
          typeof owner.createDrafts === 'function' &&
          typeof owner.resolveDraftAttachments === 'function' &&
          typeof owner.releaseDraftAttachments === 'function' &&
          typeof input.addAttachments === 'function' &&
          typeof input.removeAttachment === 'function' &&
          typeof binding.session?.getSnapshot === 'function',
        'unsupported',
      )
      existing = owner.resolveDraftAttachments(ids)
      check(existing.length === ids.length && existing.every((a, i) => a.id === ids[i]), 'stale')
    }
    if (mode === 'full') check(imageTypes.has(blob.type) && blob.size > 0, 'unsupported')
    const reuse =
      mode === 'full'
        ? existing.find(
            (a) =>
              a.kind === 'image' &&
              (a.id === draftId || a.file === blob || (hash && attachedHashes.get(a.file) === hash)),
          )
        : undefined
    const names = namesFor(
      draft,
      existing.map((a) => a.file.name),
      reuse?.file,
    )
    let used = false
    return {
      ...names,
      reuse: Boolean(reuse),
      validate(access, guide) {
        guard(ids)
        const files = existing.filter((a) => a.kind === 'image').map((a) => a.file)
        const added: Blob[] = mode === 'full' && !reuse ? [blob] : []
        if (guide) added.push(guide)
        validateBatch(access, mode, files, added)
      },
      commit(guide, text, guideName) {
        hostCall(() => {
          check(!used, 'stale')
          used = true
          guard(ids)
          check(text.trim(), 'failed')
          const created: Attachment[] = []
          try {
            if (mode !== 'text') {
              check(guide && guide.size > 0 && guide.type === 'image/png', 'failed')
              check(guideName === names.guideName, 'stale')
              const current = owner.resolveDraftAttachments(ids)
              check(
                existing.every((a, i) => current[i]?.id === a.id && current[i].file === a.file),
                'stale',
              )
              const ordinary = binding.session.getSnapshot().subagent === null
              // Allocate one at a time so a throw on the guide cannot hide the original's id.
              const stage = (file: File) => {
                const batch = owner.createDrafts(sessionId, [file], ordinary)
                created.push(...batch)
                check(batch.length === 1 && batch[0].kind === 'image', 'unsupported')
                guard(ids)
              }
              if (mode === 'full' && !reuse) {
                const file = new File([blob], names.originalName, { type: blob.type })
                attachedHashes.set(file, hash)
                stage(file)
              }
              stage(new File([guide], guideName, { type: 'image/png' }))
              const added = created.map((a) => a.id)
              check(input.addAttachments(added), 'busy')
              guard([...ids, ...added])
            }
            // DSH appends to the semantic editor, preserving references and quotes.
            const result = hub.requestDraftInitialization(binding, {
              prompt: text,
              whenDraftExists: 'append',
            })
            check(result === 'applied', 'busy')
          } catch (error) {
            for (const item of created) {
              try {
                // If a concurrent submission has frozen the rail, it still owns
                // that id. Never release a file out from under an active send.
                if (snapshot().attachmentIds.includes(item.id) && !input.removeAttachment(item.id)) continue
                owner.releaseDraftAttachments([item])
              } catch {
                // A disposed controller must not prevent cleanup of the remaining files.
              }
            }
            throw error
          }
        })
      },
    }
  })
}
