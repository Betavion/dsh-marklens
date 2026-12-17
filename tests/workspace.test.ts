import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { type Timeline, edit, fresh } from '../src/core/history'
import type { Mark } from '../src/core/types'
import { Controller, type Host, supported, withAttachment } from '../src/integrations/dsh/controller'
import { getDraft, keyFor, fingerprint } from '../src/persistence'
import { dictionaries } from '../src/i18n'

const sessionId = 's',
  hash = 'a'.repeat(64),
  key = keyFor(sessionId, hash)
const original = {
  sessionId,
  hash,
  name: 'test.png',
  width: 160,
  height: 90,
  blob: new Blob(['pixels'], { type: 'image/png' }),
}
const mark: Mark = { id: 1, type: 'pin', points: [{ x: 3, y: 4 }], width: 3, color: '#123456', note: '' }
const timeline = (): Timeline => ({ draft: fresh(original, key), past: [], future: [] })

test('D01/C05: delete, undo, redo and branching never recycle a mark number', () => {
  let h = edit(timeline(), { type: 'put', mark })
  h = edit(h, { type: 'delete', id: 1 })
  h = edit(h, { type: 'undo' })
  assert.deepEqual(h.draft.marks, [mark])
  assert.equal(h.draft.nextId, 2)
  h = edit(h, { type: 'redo' })
  assert.equal(h.draft.marks.length, 0)
  h = edit(edit(h, { type: 'undo' }), { type: 'undo' })
  h = edit(h, { type: 'put', mark: { ...mark, id: h.draft.nextId } })
  assert.deepEqual(
    h.draft.marks.map((m) => m.id),
    [2],
  )
  assert.equal(h.future.length, 0)
  assert.equal(edit(h, { type: 'put', mark }), h)
})
test('D02/D10/G01: grouped comments, independent styles and overall notes survive history; only content edits change versions', () => {
  let h = edit(timeline(), { type: 'put', mark })
  for (const note of ['a', 'a\nb']) h = edit(h, { type: 'put', mark: { ...mark, note }, group: 'note:1' })
  assert.equal(h.past.length, 2)
  assert.equal(edit(h, { type: 'undo' }).draft.marks[0].note, '')
  h = edit(h, { type: 'general', text: 'global', group: 'g' })
  h = edit(h, { type: 'put', mark: { ...h.draft.marks[0], color: '#ffffff', width: 9 } })
  h = edit(h, { type: 'imported' })
  h = edit(h, { type: 'view', view: { zoom: 2, x: 20, y: 10 } })
  assert.equal(h.draft.revision, h.draft.imported)
  h = edit(h, { type: 'clear' })
  assert.ok(h.draft.revision > h.draft.imported)
  assert.equal(h.draft.general, 'global')
  h = edit(h, { type: 'undo' })
  assert.deepEqual(h.draft.marks, [{ ...mark, note: 'a\nb', color: '#ffffff', width: 9 }])
  h = edit(h, { type: 'undo' })
  assert.equal(h.draft.marks[0].color, mark.color)
})
test('A01–04: accept local image sources, refuse remote URLs; match existing draft attachments by bytes, not names', async () => {
  assert.ok(supported({ path: '/files/EXAMPLE.JPEG' }))
  assert.ok(supported({ url: 'blob:session/123' }))
  assert.ok(!supported({ url: 'https://example.invalid/photo.jpg' }))
  assert.ok(!supported({ path: 'x.html' }))
  const files = ['PIXELS', 'pixels'].map((text, i) => ({
    id: `a${i}`,
    file: new File([text], 'same.png'),
    kind: 'image',
  }))
  const binding = { ctx: {} }
  let rev = 1
  const input = { state: { getSnapshot: () => ({ attachmentIds: ['a0', 'a1'], draftRev: rev }) } }
  const ctx = {
    sessions: { binding: () => binding },
    get: () => ({ input: { for: () => input }, resolveDraftAttachments: () => files }),
  } as unknown as Host
  const changed = withAttachment(ctx, original, new AbortController().signal)
  rev++
  await assert.rejects(changed, /stale/)
  const value = await withAttachment(
    ctx,
    { ...original, hash: await fingerprint(original.blob) },
    new AbortController().signal,
  )
  assert.equal(value.draftId, 'a1')
})
test('F02/F05: closing flushes latest edit in order; failed writes remain recoverable; active draft deletion refused', async () => {
  const controller = new Controller({} as Host)
  const detach = controller.attach(key, sessionId, 'tab')
  const draft = fresh(original, key)
  controller.queue(draft, 800)
  const saving = controller.flush(key)
  controller.queue({ ...draft, general: 'final' }, 800)
  assert.equal(controller.closeNotice(sessionId, 'tab'), 'closing')
  detach()
  await Promise.all([saving, controller.flush(key)])
  assert.equal((await getDraft(key))?.general, 'final')
  assert.equal(controller.status(key), 'saved')
  const end = controller.attach(key, sessionId, 'tab')
  controller.drawing(key, true)
  assert.equal(controller.closeNotice(sessionId, 'tab'), 'unfinished')
  controller.drawing(key, false)
  controller.queue({ ...draft, general: 'unsaved', nextId: 0 }, 800)
  await controller.flush(key)
  assert.equal(controller.status(key), 'storageError')
  assert.equal((await controller.restore(key))?.general, 'unsaved')
  assert.equal((await getDraft(key))?.general, 'final')
  await controller.refresh(sessionId)
  await controller.discard(sessionId, key)
  assert.equal(controller.state(sessionId).error, 'closeFirst')
  end()
  await controller.discard(sessionId, key)
  assert.equal(await getDraft(key), undefined)
  controller.dispose()
})
test('49 acceptance IDs are unique; locale keys are paired and non-empty', async () => {
  const doc = await readFile(new URL('../docs/ACCEPTANCE.md', import.meta.url), 'utf8')
  const ids = Array.from(doc.matchAll(/^- ([A-G]\d\d)：/gm), (m) => m[1])
  assert.equal(ids.length, 49)
  assert.equal(new Set(ids).size, 49)
  for (const [key, text] of Object.entries(dictionaries.en)) {
    assert.ok(text)
    assert.ok(dictionaries.zh[key])
  }
})

test('E01/E08: DSH image admission includes existing files but never counts a reused image twice', async () => {
  const { validateBatch } = await import('../src/export/limits')
  const access = {
    prompt: true,
    upload: true,
    limits: { mediaTypes: ['image/png'], maxImageBytes: 6, maxImagesPerMessage: 2, maxMessageImageBytes: 10 },
  }
  const img = (n: number) => new Blob([new Uint8Array(n)], { type: 'image/png' })
  validateBatch(access, 'full', [img(5)], [img(5)])
  validateBatch({ ...access, upload: false }, 'text', [img(8)], [])
  assert.throws(() => validateBatch(access, 'full', [img(1)], [img(2), img(3)]), /tooMany/)
  assert.throws(() => validateBatch(access, 'guide', [], [img(7)]), /tooLarge/)
  assert.throws(() => validateBatch(access, 'guide', [img(5)], [img(6)]), /totalLimit/)
  assert.throws(() => validateBatch({ ...access, upload: false }, 'guide', [], [img(1)]), /denied/)
  assert.throws(() => validateBatch({ ...access, prompt: false }, 'text', [], []), /denied/)
})

test('F05: a temporary editing session never overwrites or deletes an unread durable draft', async () => {
  const doc = { ...original, sessionId: 'separate' }
  const k = keyFor(doc.sessionId, hash)
  const controller = new Controller({} as Host)
  const draft = fresh(doc, k)
  controller.queue({ ...draft, general: 'durable' })
  await controller.flush(k)
  controller.temporary(k)
  controller.queue({ ...draft, general: 'memory' })
  await controller.flush(k)
  assert.equal((await controller.restore(k))?.general, 'memory')
  assert.equal((await getDraft(k))?.general, 'durable')
  await controller.discard(doc.sessionId, k)
  assert.equal((await controller.restore(k))?.general, 'durable')
  controller.dispose()
})

test('A07/F01/F02: two sessions with the same tab id own independent close guards', () => {
  const controller = new Controller({} as Host)
  const a = keyFor('a', hash),
    b = keyFor('b', hash)
  const closeA = controller.attach(a, 'a', 'tab1'),
    closeB = controller.attach(b, 'b', 'tab1')
  controller.drawing(a, true)
  assert.equal(controller.closeNotice('a', 'tab1'), 'unfinished')
  assert.equal(controller.closeNotice('b', 'tab1'), '')
  closeA()
  controller.drawing(b, true)
  assert.equal(controller.closeNotice('a', 'tab1'), '')
  assert.equal(controller.closeNotice('b', 'tab1'), 'unfinished')
  closeB()
  assert.equal(controller.closeNotice('b', 'tab1'), '')
  controller.dispose()
})

test('A01/A02/E01: unscoped image menu requires explicit target and never reads a foreign path', async () => {
  const { imageAction } = await import('../src/integrations/dsh/controller')
  const opened: Array<{ sessionId: string; path?: string }> = []
  let current = 'main'
  const source = { url: 'blob:local/image', path: '/other/pic.png', name: 'test.png' }
  const open = async (value: { sessionId: string; path?: string }) => {
    opened.push(value)
  }
  const rejected = imageAction(
    source,
    () => current,
    () => false,
    open,
  )
  assert.ok(rejected)
  await rejected()
  assert.equal(opened.length, 0)
  const accepted = imageAction(
    source,
    () => current,
    (id) => id === 'main',
    open,
  )
  assert.ok(accepted)
  await accepted()
  assert.equal(opened[0].sessionId, 'main')
  assert.equal(opened[0].path, undefined)
  assert.equal(
    imageAction(
      { ...source, sessionId: 'embedded' },
      () => current,
      () => true,
      open,
    ),
    undefined,
  )
  const scoped = imageAction(
    { ...source, sessionId: 'main' },
    () => current,
    () => assert.fail('unexpected confirmation'),
    open,
  )
  assert.ok(scoped)
  await scoped()
  assert.equal(opened[1].path, source.path)
  current = 'different'
  await assert.rejects(accepted(), /stale/)
  assert.equal(opened.length, 2)
})
