import type { Original, Source } from '../core/types'
import { byteLimit, digestBytes } from './hash'
import { checkSize, rasterMime } from './raster'
import { getDraft, keyFor } from './store'

export { fingerprint } from './hash'
export { deleteDraft, getDraft, keyFor, listDrafts, saveDraft } from './store'

const dataImage = /^data:image\/(?:png|jpeg|webp|gif|bmp|avif);base64,/i

async function readSource(
  ctx: any,
  { sessionId, path, url, draftId }: Source,
  signal: AbortSignal,
): Promise<Blob | ArrayBuffer> {
  if (draftId !== undefined) {
    // resolveDraftAttachments looks up a global ID map; membership must come
    // from this session's composer, not from the URL of a possibly stale chip.
    const owner = ctx.get('conversation')
    const binding = ctx.sessions.binding(sessionId)
    if (!binding || !owner?.input?.for(binding.ctx).state.getSnapshot().attachmentIds.includes(draftId))
      throw new Error('stale')
    const item = owner.resolveDraftAttachments([draftId])[0]
    if (item?.kind !== 'image' || item.id !== draftId || !(item.file instanceof Blob))
      throw new Error('stale')
    return item.file
  }
  if (path) {
    if (!/\.(?:jpe?g|png|webp|gif|bmp|avif)$/i.test(path) || /^[a-z][a-z0-9+.-]*:\/\//i.test(path))
      throw new Error('source')
    const result = await ctx.remote.workspaceFiles.readBytes(sessionId, path, {}, signal)
    signal.throwIfAborted()
    if (!result.ok) throw new Error(result.error?.code === 'workspace-file/too-large' ? 'size' : 'read')
    const { data, eof } = result.value
    if (!(data instanceof Uint8Array) || eof === false) throw new Error('read')
    if (data.byteLength > byteLimit) throw new Error('size')
    // A multipart response may expose only a window of its backing buffer.
    return data.buffer instanceof ArrayBuffer && data.byteLength === data.buffer.byteLength
      ? data.buffer
      : Uint8Array.from(data).buffer
  }
  if (!url || (!/^blob:/i.test(url) && !dataImage.test(url))) throw new Error('source')
  if (dataImage.test(url) && url.length - url.indexOf(',') - 1 > Math.ceil(byteLimit / 3) * 4)
    throw new Error('size')
  const response = await fetch(url, { signal, redirect: 'error' })
  if (!response.ok) throw new Error('read')
  if (Number(response.headers.get('Content-Length')) > byteLimit) throw new Error('size')
  return response.blob()
}

export async function loadOriginal(ctx: any, source: Source, signal: AbortSignal): Promise<Original> {
  signal.throwIfAborted()
  const { sessionId, key, draftId } = source
  if (!sessionId) throw new Error('source')
  if (key !== undefined) {
    if (!key.startsWith(keyFor(sessionId, ''))) throw new Error('stale')
    const draft = await getDraft(key)
    signal.throwIfAborted()
    if (!draft || draft.original.sessionId !== sessionId) throw new Error('storage')
    const { original } = draft
    const bytes = await original.blob.arrayBuffer()
    if (rasterMime(bytes) !== original.blob.type || (await digestBytes(bytes, signal)) !== original.hash)
      throw new Error('storage')
    return original
  }
  const input = await readSource(ctx, source, signal)
  signal.throwIfAborted()
  if (input instanceof Blob && input.size > byteLimit) throw new Error('size')
  const bytes = input instanceof ArrayBuffer ? input : await input.arrayBuffer()
  signal.throwIfAborted()
  const type = rasterMime(bytes)
  // Detach from any disk-backed File or temporary object URL. Never re-encode.
  const blob = new Blob([bytes], { type })
  const bitmap = await createImageBitmap(blob)
  const { width, height } = bitmap
  bitmap.close()
  signal.throwIfAborted()
  checkSize(width, height)
  const hash = await digestBytes(bytes, signal)
  const filename = 'name' in input && typeof input.name === 'string' ? input.name : source.name
  const name = (filename || source.path || '').split(/[\\/]/).pop()
  return {
    sessionId,
    hash,
    blob,
    width,
    height,
    ...(draftId ? { draftId } : {}),
    name: !name || name === 'image' ? `image.${type.slice(6)}` : name,
  }
}
