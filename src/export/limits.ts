import type { Mode } from '../core/types'

export type Limits = {
  mediaTypes: readonly string[]
  maxImagesPerMessage: number
  maxImageBytes: number
  maxMessageImageBytes: number
}
export type Access = { prompt: boolean; upload: boolean; limits?: Limits }

// Match the DSH composer: existing images count towards aggregate limits, not
// the per-new-image check. No projection means the host enforces limits later.
export function validateBatch(access: Access, mode: Mode, existing: Blob[], added: Blob[]) {
  if (!access.prompt || (mode !== 'text' && !access.upload)) throw Error('denied')
  const limits = access.limits
  if (!limits || mode === 'text') return
  if (added.some((b) => !limits.mediaTypes.includes(b.type))) throw Error('unsupported')
  if (existing.length + added.length > limits.maxImagesPerMessage) throw Error('tooMany')
  if (added.some((b) => b.size > limits.maxImageBytes)) throw Error('tooLarge')
  if ([...existing, ...added].reduce((n, b) => n + b.size, 0) > limits.maxMessageImageBytes)
    throw Error('totalLimit')
}
