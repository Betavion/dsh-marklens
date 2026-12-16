import type { Draft, Kind, Original } from '../core/types'
import { byteLimit } from './hash'
import { checkSize, rasterType } from './raster'

type Edits = Omit<Draft, 'original'> & { original: Omit<Original, 'blob' | 'draftId'> }
type Summary = { key: string; name: string; updated: number; count: number }

export function keyFor(sessionId: string, hash: string): string {
  return `${encodeURIComponent(sessionId)}:${hash}`
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dsh-marklens', 1)
    let blocked = false
    request.onupgradeneeded = () => {
      const db = request.result
      db.createObjectStore('edits', { keyPath: 'key' })
      db.createObjectStore('images')
      db.createObjectStore('summaries', { keyPath: 'key' }).createIndex('session', 'sessionId')
    }
    request.onblocked = () => {
      blocked = true
      reject(new Error('storage'))
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      if (blocked) db.close()
      else resolve(db)
    }
  })
}

// Start requests synchronously, but don't acknowledge writes until commit: e.g.
// quota errors can abort a transaction after individual requests succeeded.
async function transact<T>(mode: IDBTransactionMode, begin: (tx: IDBTransaction) => () => T): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['edits', 'images', 'summaries'], mode)
      tx.onabort = () => reject(tx.error ?? new Error('storage'))
      try {
        const result = begin(tx)
        tx.oncomplete = () => {
          try {
            resolve(result())
          } catch (error) {
            reject(error)
          }
        }
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally {
    db.close()
  }
}

const kinds = new Set<Kind>(['rect', 'circle', 'ellipse', 'polygon', 'pen', 'line', 'arrow', 'pin'])
const positive = (n: number) => Number.isSafeInteger(n) && n > 0

function requireValid(ok: boolean): asserts ok {
  if (!ok) throw new Error('storage')
}

function validate(draft: Draft) {
  const { original, nextId, view, marks } = draft
  requireValid(draft.schemaVersion === 1 && !!original && !!view && Array.isArray(marks))
  const { width, height, blob, sessionId, hash } = original
  checkSize(width, height)
  requireValid(
    typeof sessionId === 'string' &&
      !!sessionId &&
      typeof original.name === 'string' &&
      typeof hash === 'string' &&
      /^[a-f0-9]{64}$/.test(hash) &&
      keyFor(sessionId, hash) === draft.key &&
      blob instanceof Blob &&
      blob.size > 0 &&
      blob.size <= byteLimit &&
      rasterType.test(blob.type),
  )
  requireValid(
    typeof draft.general === 'string' &&
      positive(nextId) &&
      positive(draft.revision) &&
      Number.isSafeInteger(draft.imported) &&
      draft.imported >= 0 &&
      draft.imported <= draft.revision &&
      Number.isFinite(draft.updated) &&
      Number.isFinite(view.zoom) &&
      view.zoom >= 0 &&
      Number.isFinite(view.x) &&
      Number.isFinite(view.y),
  )
  const ids = new Set<number>()
  for (const mark of marks) {
    requireValid(
      !!mark &&
        positive(mark.id) &&
        mark.id < nextId &&
        !ids.has(mark.id) &&
        typeof mark.note === 'string' &&
        typeof mark.color === 'string' &&
        /^#[a-f0-9]{6}$/i.test(mark.color) &&
        Number.isFinite(mark.width) &&
        mark.width > 0 &&
        kinds.has(mark.type) &&
        Array.isArray(mark.points),
    )
    ids.add(mark.id)
    const count = mark.points.length
    if (mark.type === 'polygon') requireValid(count >= 3)
    else if (mark.type === 'pen') requireValid(count >= 2)
    else requireValid(count === (mark.type === 'pin' ? 1 : 2))
    for (const point of mark.points) {
      requireValid(
        !!point &&
          Number.isFinite(point.x) &&
          Number.isFinite(point.y) &&
          point.x >= -1e-6 &&
          point.x <= width + 1e-6 &&
          point.y >= -1e-6 &&
          point.y <= height + 1e-6,
      )
    }
    if (mark.type === 'circle') {
      const [a, b] = mark.points
      requireValid(Math.abs(Math.abs(a.x - b.x) - Math.abs(a.y - b.y)) <= 1e-6)
    }
  }
}

export async function saveDraft(draft: Draft): Promise<void> {
  validate(draft)
  const { original, ...edits } = draft
  const { name, sessionId, width, height, hash, blob } = original
  // Browser draft IDs are ephemeral. Keep only the name, dimensions and identity.
  const row: Edits = { ...edits, original: { name, sessionId, width, height, hash } }
  await transact('readwrite', (tx) => {
    tx.objectStore('edits').put(row)
    tx.objectStore('summaries').put({
      sessionId,
      key: row.key,
      name,
      count: row.marks.length,
      updated: row.updated,
    })
    const images = tx.objectStore('images')
    const existing = images.getKey(row.key)
    existing.onsuccess = () => {
      if (existing.result === undefined) images.add(blob, row.key)
    }
    return () => undefined
  })
}

export function getDraft(key: string): Promise<Draft | undefined> {
  return transact('readonly', (tx) => {
    const edits = tx.objectStore('edits').get(key)
    const image = tx.objectStore('images').get(key)
    return () => {
      const row: Edits | undefined = edits.result
      if (row === undefined) return undefined
      const draft: Draft = { ...row, original: { ...row.original, blob: image.result } }
      requireValid(draft.key === key)
      validate(draft)
      return draft
    }
  })
}

export function listDrafts(sessionId: string): Promise<Summary[]> {
  // The dock refreshes after each save. Do not read strokes or blobs for a listing.
  return transact('readonly', (tx) => {
    const request = tx.objectStore('summaries').index('session').getAll(sessionId)
    return () => {
      const result: Summary[] = []
      for (const { key, name, updated, count } of request.result as Summary[]) {
        if (
          typeof key !== 'string' ||
          !key.startsWith(keyFor(sessionId, '')) ||
          typeof name !== 'string' ||
          !Number.isFinite(updated) ||
          !Number.isSafeInteger(count)
        )
          continue
        result.push({ key, name, updated, count })
      }
      return result.sort((a, b) => b.updated - a.updated)
    }
  })
}

export function deleteDraft(key: string): Promise<void> {
  return transact('readwrite', (tx) => {
    tx.objectStore('edits').delete(key)
    tx.objectStore('images').delete(key)
    tx.objectStore('summaries').delete(key)
    return () => undefined
  })
}
