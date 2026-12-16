import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import type { Draft, Source } from '../src/core/types'
import {
  deleteDraft,
  fingerprint,
  getDraft,
  keyFor,
  listDrafts,
  loadOriginal,
  saveDraft,
} from '../src/persistence'
import { byteLimit, softwareDigest } from '../src/persistence/hash'
import { checkSize, rasterMime } from '../src/persistence/raster'

const png = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  ),
)
const signal = new AbortController().signal

async function fixture(sessionId: string, suffix = ''): Promise<Draft> {
  const blob = new Blob([png, suffix], { type: 'image/png' })
  const hash = await fingerprint(blob)
  return {
    schemaVersion: 1,
    key: keyFor(sessionId, hash),
    original: { sessionId, hash, name: '图.png', width: 1, height: 1, blob },
    marks: [
      { id: 5, type: 'pin', color: '#FE00af', width: 2, points: [{ x: 0.25, y: 1 }], note: 'first\nsecond' },
    ],
    general: '总体说明',
    nextId: 8,
    view: { zoom: 0, x: 10, y: -3 },
    revision: 3,
    imported: 2,
    updated: 100,
  }
}

// Exercise the real transaction and serialization code with IndexedDB's Node implementation.
async function mutate(store: string, run: (records: IDBObjectStore) => void) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dsh-marklens')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      run(tx.objectStore(store))
    })
  } finally {
    db.close()
  }
}

test('HTTP fallback SHA-256 agrees with Web Crypto and Node across padding and yield boundaries', async () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 120, 1024, 2 * 1024 * 1024 + 1]) {
    const data = new Uint8Array(n)
    for (let i = 0; i < n; i++) data[i] = (i * 31) % 253
    const expected = createHash('sha256').update(data).digest('hex')
    assert.equal(await softwareDigest(data.buffer), expected)
    assert.equal(await fingerprint(new Blob([data])), expected)
  }
  await assert.rejects(fingerprint(new Blob([new Uint8Array(byteLimit + 1)])), /size/)
})

test('byte signatures determine type, not the source extension or a self-reported MIME', () => {
  const ascii = (s: string) => Uint8Array.from(Buffer.from(s, 'latin1')).buffer
  assert.equal(rasterMime(png.buffer), 'image/png')
  assert.equal(rasterMime(ascii('GIF89a\x01\x00\x01\x00')), 'image/gif')
  assert.equal(
    rasterMime(ascii('\xff\xd8\xff\xe0\x00\x04AB\xff\xc2\x00\x07\x08\x00\x01\x00\x01')),
    'image/jpeg',
  )
  assert.equal(rasterMime(ascii('RIFFxxxxWEBPVP8X' + '\x00'.repeat(14))), 'image/webp')
  assert.equal(rasterMime(ascii('\x00\x00\x00\x14ftypmif1xxxxavif')), 'image/avif')
  assert.throws(() => rasterMime(ascii('<svg xmlns="http://www.w3.org/2000/svg"/>')), /source/)
  assert.throws(() => rasterMime(ascii('GIF89a\xff\xff\xff\xff')), /size/)
  assert.doesNotThrow(() => checkSize(8000, 4000))
  assert.throws(() => checkSize(8000, 4001), /size/)
})

test('rejects external URLs, non-raster sources, cancellation and stale draft IDs before decoding', async () => {
  const common = { sessionId: 'guard', name: 'photo.png' }
  const load = (source: Partial<Source>, ctx = {}) => loadOriginal(ctx, { ...common, ...source }, signal)
  for (const url of [
    'https://example.invalid/photo.png',
    '//example.invalid',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/png;base64,PHN2Zz4=',
  ]) {
    await assert.rejects(load({ url }), /^Error: source$/)
  }
  await assert.rejects(load({ path: 'https://example.invalid/photo.png' }), /source/)
  await assert.rejects(loadOriginal({}, { ...common, path: 'photo.png' }, AbortSignal.abort()), {
    name: 'AbortError',
  })
  await assert.rejects(load({ key: keyFor('guard:other', '0'.repeat(64)) }), /stale/)
  const file = new File(['<svg/>'], 'photo.png', { type: 'image/png' })
  const ctx = {
    sessions: { binding: () => ({ ctx: {} }) },
    get: () => ({
      input: { for: () => ({ state: { getSnapshot: () => ({ attachmentIds: ['mine'] }) } }) },
      resolveDraftAttachments: ([id]: string[]) => [{ id, file, kind: 'image' }],
    }),
  }
  await assert.rejects(load({ draftId: 'other', url: 'blob:stale' }, ctx), /stale/)
  await assert.rejects(load({ draftId: 'mine', url: 'blob:stale' }, ctx), /source/)
})

test('workspace reads preserve scope and cancellation; oversized data fails before bitmap allocation', async () => {
  const source = { sessionId: 'workspace', path: '/tmp/图.png', name: '图.png' }
  const envelope = new Uint8Array(png.length + 8)
  const data = envelope.subarray(5, png.length + 5)
  data.set(png)
  new DataView(data.buffer, data.byteOffset).setUint32(16, 32_000_001)
  const ctx = {
    remote: {
      workspaceFiles: {
        readBytes(...args: unknown[]) {
          assert.deepEqual(args, [source.sessionId, source.path, {}, signal])
          return { ok: true, value: { data, eof: true } }
        },
      },
    },
  }
  await assert.rejects(loadOriginal(ctx, source, signal), /size/)
})

test('F01/F05: session + content isolate drafts; restores metadata, bytes and marks in recency order', async () => {
  const first = await fixture('s:1'),
    other = await fixture('s%3A1'),
    changed = await fixture('s:1', 'changed')
  changed.updated = 200
  changed.marks = []
  assert.notEqual(first.key, other.key)
  assert.notEqual(first.key, changed.key)
  await Promise.all([first, other, changed].map(saveDraft))
  assert.deepEqual(await listDrafts('s:1'), [
    { key: changed.key, name: '图.png', updated: 200, count: 0 },
    { key: first.key, name: '图.png', updated: 100, count: 1 },
  ])
  const saved = await getDraft(first.key)
  assert.deepEqual(saved, first)
  const restored = await loadOriginal({}, { sessionId: 's:1', key: first.key, name: 'ignored' }, signal)
  assert.equal(restored.blob.type, 'image/png')
  assert.deepEqual(new Uint8Array(await restored.blob.arrayBuffer()), png)
  assert.equal(restored.name, first.original.name)
  await deleteDraft(first.key)
  assert.equal(await getDraft(first.key), undefined)
  assert.deepEqual(await getDraft(other.key), other)
  assert.deepEqual(
    (await listDrafts('s:1')).map((d) => d.key),
    [changed.key],
  )
})

test('updates write a blob only once, drop transient IDs and delete image bytes with the draft', async (t) => {
  const draft = await fixture('writes')
  draft.original.draftId = 'ephemeral'
  const add = t.mock.method(IDBObjectStore.prototype, 'add')
  const put = t.mock.method(IDBObjectStore.prototype, 'put')
  const blobWrites = () =>
    [...add.mock.calls, ...put.mock.calls].filter(
      (call) => call.this instanceof IDBObjectStore && call.this.name === 'images',
    ).length
  await saveDraft(draft)
  await saveDraft({ ...draft, marks: [], revision: 4, updated: 201 })
  assert.equal(blobWrites(), 1)
  assert.equal((await getDraft(draft.key))?.original.draftId, undefined)
  assert.deepEqual(await listDrafts('writes'), [{ key: draft.key, name: '图.png', count: 0, updated: 201 }])
  await deleteDraft(draft.key)
  assert.deepEqual(await listDrafts('writes'), [])
  await saveDraft(draft)
  assert.equal(blobWrites(), 2)
})

test('F02: rejects invalid/stale schemas, broken images and failed transactions; failed save leaves last good edit intact', async () => {
  const draft = await fixture('corruption')
  const { key, marks } = draft
  await saveDraft(draft)
  await assert.rejects(saveDraft({ ...draft, key: 'wrong-session' }), /storage/)
  await assert.rejects(saveDraft({ ...draft, marks: [...marks, ...marks] }), /storage/)
  await assert.rejects(saveDraft({ ...draft, nextId: 5 }), /storage/)
  await assert.rejects(saveDraft({ ...draft, marks: [{ ...marks[0], points: [] }] }), /storage/)
  await assert.rejects(saveDraft({ ...draft, view: { zoom: Number.NaN, x: 0, y: 0 } }), /storage/)
  const uncloneable = { ...draft, general: 'bad', extra: () => false }
  await assert.rejects(saveDraft(uncloneable), { name: 'DataCloneError' })
  assert.deepEqual(await getDraft(key), draft)
  await mutate('images', (images) => images.put(new Blob([png, 'bad'], { type: 'image/png' }), key))
  await assert.rejects(loadOriginal({}, { key, sessionId: 'corruption', name: '' }, signal), /storage/)
  await mutate('edits', (edits) => edits.put({ ...draft, schemaVersion: 2 }))
  await assert.rejects(getDraft(key), /storage/)
  assert.equal((await listDrafts('corruption')).length, 1)
  await deleteDraft(key)
  assert.deepEqual(await listDrafts('corruption'), [])
})
