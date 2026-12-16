import assert from 'node:assert/strict'
import test from 'node:test'
import type { Draft, Kind, Mark, Mode, T } from '../src/core/types'
import { exportCopy, plan, prepare } from '../src/export'

const en: T = (key) => exportCopy[key]?.[1] ?? key
const zh: T = (key) => exportCopy[key]?.[0] ?? key
const png = new Blob(['guide'], { type: 'image/png' })
const original = new Blob([new Uint8Array([255, 216, 0, 13, 10, 0, 128, 255, 217])], { type: 'image/jpeg' })
function mark(id: number, type: Kind, ...coords: number[][]): Mark {
  return { id, type, points: coords.map(([x, y]) => ({ x, y })), note: '', color: '#83A2FF', width: 4 }
}
function draft(): Draft {
  return {
    original: { sessionId: 's', hash: 'abc', name: 'shot.jpg', width: 200, height: 100, blob: original },
    marks: [
      { ...mark(1, 'rect', [70, 40], [10, 30]), note: 'one\ntwo' },
      mark(3, 'circle', [50, 50], [10, 10]),
      mark(4, 'ellipse', [60, 80], [20, 20]),
      mark(5, 'polygon', [10, 10], [50, 80], [0, 60]),
      mark(6, 'pen', ...Array.from({ length: 101 }, (_, i) => [i, i === 1 ? 99 : 20])),
      mark(7, 'line', [1, 2], [3, 4]),
      mark(8, 'arrow', [144, 12], [8, 90]),
      mark(9, 'pin', [0.25, 100]),
    ],
    general: 'all\nlines',
    key: 's:abc',
    schemaVersion: 1,
    nextId: 10,
    revision: 1,
    imported: 0,
    updated: 0,
    view: { zoom: 0, x: 0, y: 0 },
  }
}

test('MarkLens v1: source pixels, axis-relative percentages and stable mark ids for all eight shapes', () => {
  const d = draft()
  const { text } = plan(d, 'full', en)
  assert.match(text, /^MarkLens v1 · v001\nSource: 200 × 100 px/)
  assert.match(text, /\(0, 0\) at top left/)
  assert.ok(text.includes('Overall notes:\n  all\n  lines'))
  assert.ok(
    text.includes(
      '#1 · rect · #83A2FF\nBounds (top left → bottom right): (10, 30) px (5%, 30%) → (70, 40) px (35%, 40%)\nNote:\n  one\n  two',
    ),
  )
  assert.ok(!text.includes('#2 ·'))
  assert.ok(text.includes('Center: (30, 30) px (15%, 30%); Radius (% of width, height): 20 px (10%, 20%)'))
  assert.ok(text.includes('Center: (40, 50) px (20%, 50%); Radii (rx, ry): (20, 30) px (10%, 30%)'))
  assert.ok(
    text.includes(
      'Vertices (closed in order): (10, 10) px (5%, 10%) → (50, 80) px (25%, 80%) → (0, 60) px (0%, 60%)',
    ),
  )
  const stroke = text.split('\n').find((line) => line.includes('Stroke samples'))!
  assert.ok(stroke.includes('(100, 99) px (50%, 99%)')) // unsampled extremum still in bounds
  assert.ok(stroke.includes('(0, 20) px (0%, 20%) →') && stroke.endsWith('(100, 20) px (50%, 20%)'))
  assert.equal(stroke.match(/ px /g)?.length, 10) // two corners and eight samples
  assert.ok(text.includes('Endpoints: (1, 2) px (0.5%, 2%) → (3, 4) px (1.5%, 4%)'))
  assert.ok(text.includes('Start → arrow tip (target): (144, 12) px (72%, 12%) → (8, 90) px (4%, 90%)'))
  assert.ok(text.includes('Pin location: (0.25, 100) px (0.125%, 100%)\nNote:\n  (no text)'))
  d.view = { zoom: 10, x: 55, y: -12 }
  assert.equal(plan(d, 'full', en).text, text)
})

test('localized image roles, no inferred task, general-only notes and versioned guide filenames', () => {
  const d = draft()
  d.marks = []
  const full = plan(d, 'full', zh)
  assert.equal(full.guideName, 'shot-marklens-v001.png')
  assert.match(full.text, /原图（未经标注）: "shot.jpg"\n标注图: "shot-marklens-v001.png"/)
  assert.match(full.text, /总体说明:\n  all\n  lines\n\n逐条批注:\n（无标记）/)
  d.revision = 12
  const guide = plan(d, 'guide', zh)
  assert.equal(guide.guideName, 'shot-marklens-v012.png')
  assert.match(guide.text, /本次不添加原图/)
  assert.doesNotMatch(guide.text, /未经标注|shot.jpg/)
  const text = plan(d, 'text', zh).text
  assert.match(text, /本次仅添加文字/)
  assert.doesNotMatch(text, /marklens-v012\.png|生成|修改|删除/)
  d.original.name = 'secret/dir/fake\n#name.jpg'
  assert.equal(plan(d, 'full', en).originalName, 'fake_#name.jpg')
})

// Exercise the synchronous service contract only; no DOM, editor or React runtime.
type Attachment = { id: string; file: File; kind: 'image' | 'file' }
function session(files: File[] = []) {
  const live = new Map<string, Attachment>()
  files.forEach((file, i) => live.set(`old${i}`, { file, id: `old${i}`, kind: 'image' }))
  const scope = {}
  const state = { phase: 'plain', draftRev: 2, attachmentIds: [...live.keys()] }
  const control = {
    mounted: 's',
    blocked: false,
    ordinary: true,
    uploads: [] as boolean[],
    released: [] as string[],
    prompts: [] as string[],
    abort: new AbortController(),
    binding: {
      sessionId: 's',
      ctx: scope,
      session: {
        getSnapshot: (): { subagent: object | null } => ({ subagent: control.ordinary ? null : {} }),
      },
    },
  }
  const input = {
    state: { getSnapshot: () => ({ ...state }) },
    canInsertReferences: () => !control.blocked,
    addAttachments(ids: string[]) {
      state.attachmentIds.push(...ids)
      return true
    },
    removeAttachment(id: string) {
      if (!state.attachmentIds.includes(id)) return false
      state.attachmentIds = state.attachmentIds.filter((item) => item !== id)
      return true
    },
  }
  const hub = {
    for(ctx: unknown) {
      assert.equal(ctx, scope)
      return input
    },
    requestDraftInitialization(binding: unknown, opts: { prompt: string; whenDraftExists: string }) {
      assert.equal(binding, control.binding)
      assert.equal(opts.whenDraftExists, 'append')
      control.prompts.push(opts.prompt)
      state.draftRev++
      return 'applied'
    },
  }
  const owner = {
    input: hub,
    createDrafts(id: string, added: File[], upload: boolean) {
      assert.equal(id, 's')
      return added.map((file) => {
        control.uploads.push(upload)
        const a: Attachment = { id: `new${control.uploads.length}`, file, kind: 'image' }
        live.set(a.id, a)
        return a
      })
    },
    resolveDraftAttachments: (ids: string[]) => ids.map((id) => live.get(id)!),
    releaseDraftAttachments(items: Attachment[]) {
      for (const a of items) {
        control.released.push(a.id)
        live.delete(a.id)
      }
    },
  }
  const ctx = {
    sidebarRight: { mounted: { getSnapshot: () => control.mounted } },
    sessions: { binding: (id: string) => (id === 's' ? control.binding : undefined) },
    get: (key: string) => (key === 'conversation' ? { ...owner } : undefined), // fresh Cordis wrapper
  }
  function preview(d: Draft, mode: Mode) {
    const txn = prepare(ctx, d, mode, control.abort.signal)
    const result = plan(d, mode, en, txn)
    return {
      ...result,
      reuse: txn.reuse,
      commit: () => txn.commit(mode === 'text' ? null : png, result.text, result.guideName),
    }
  }
  return { control, live, state, hub, input, ctx, owner, preview }
}

const file = (name = 'shot.jpg') => new File([original], name, { type: original.type })

test('full: preserve existing files, avoid same-name collisions, import source bytes then guide, append the exact preview', async () => {
  const d = draft()
  const s = session([file(), file('SHOT-marklens-v001.png')])
  const p = s.preview(d, 'full')
  assert.equal(p.reuse, false) // same name/size alone is not identity
  assert.equal(p.originalName, 'shot-2.jpg')
  assert.equal(p.guideName, 'shot-marklens-2-v001.png')
  assert.ok(p.text.includes(p.originalName) && p.text.includes(p.guideName))
  assert.equal(s.live.size, 2)
  p.commit()
  assert.deepEqual(s.state.attachmentIds, ['old0', 'old1', 'new1', 'new2'])
  const added = s.live.get('new1')!.file
  assert.equal(added.name, p.originalName)
  assert.equal(added.type, original.type)
  assert.deepEqual(await added.arrayBuffer(), await original.arrayBuffer())
  assert.equal(s.live.get('new2')!.file.name, p.guideName)
  assert.deepEqual(s.control.uploads, [true, true])
  assert.deepEqual(s.control.prompts, [p.text])
  assert.throws(p.commit, /stale/)
  d.revision++
  const next = s.preview(d, 'full')
  assert.ok(next.reuse)
  assert.equal(next.originalName, p.originalName)
  next.commit()
  assert.equal(s.live.size, 5)
})

test('full reuses the existing image by draft id or File identity, including the actual attachment name', () => {
  for (const byId of [true, false]) {
    const d = draft(),
      f = file('attached.jpg'),
      s = session([f])
    if (byId) d.original.draftId = 'old0'
    else d.original.blob = f
    const p = s.preview(d, 'full')
    assert.equal(p.reuse, true)
    assert.equal(p.originalName, 'attached.jpg')
    p.commit()
    assert.deepEqual(s.state.attachmentIds, ['old0', 'new1'])
    assert.equal(s.live.get('new1')!.file.type, 'image/png')
  }
})

test('guide uses inline upload policy for subagents; text needs no attachment methods; unsupported originals fail closed', () => {
  const d = draft(),
    s = session([file()])
  s.control.ordinary = false
  d.original.blob = new Blob(['other'], { type: 'image/avif' })
  assert.throws(() => s.preview(d, 'full'), /unsupported/)
  const guide = s.preview(d, 'guide')
  guide.commit()
  assert.deepEqual(s.control.uploads, [false])
  assert.equal(s.live.get('new1')!.file.type, 'image/png')
  Reflect.deleteProperty(s.owner, 'createDrafts')
  assert.throws(() => s.preview(d, 'guide'), /unsupported/)
  const text = s.preview(d, 'text')
  text.commit()
  assert.deepEqual(s.control.prompts, [guide.text, text.text])
  assert.deepEqual(s.state.attachmentIds, ['old0', 'new1'])
})

test('reject aborts, session switches, rebindings, changed editor/rail, locks and unsupported hosts before allocation', () => {
  const d = draft()
  const conflicts: Array<(s: ReturnType<typeof session>) => void> = [
    (s) => s.control.abort.abort(),
    (s) => {
      s.control.mounted = 'elsewhere'
    },
    (s) => {
      s.control.binding = { ...s.control.binding }
    },
    (s) => {
      s.owner.input = { ...s.hub }
    },
    (s) => {
      s.state.draftRev++
    },
    (s) => {
      s.state.attachmentIds.reverse()
    },
    (s) => {
      s.live.delete('old0')
    },
    (s) => {
      s.state.phase = 'claimed'
    },
    (s) => {
      s.control.blocked = true
    },
  ]
  for (const conflict of conflicts) {
    const s = session([file(), file()])
    const p = s.preview(d, 'full')
    conflict(s)
    assert.throws(p.commit, /stale|busy/)
    assert.deepEqual(s.control.uploads, [])
    assert.deepEqual(s.control.prompts, [])
  }
  assert.throws(() => prepare({}, d, 'text', new AbortController().signal), /unsupported/)
})

test('failure before/during/after attachment admission releases only this transaction’s allocations', () => {
  for (const failure of ['second', 'refused', 'partial', 'reentrant', 'append', 'throw']) {
    const s = session([file('keep.jpg')])
    const create = s.owner.createDrafts
    if (failure === 'second')
      s.owner.createDrafts = (...args) => {
        if (s.control.uploads.length) throw Error('allocation error')
        return create(...args)
      }
    if (failure === 'refused') s.input.addAttachments = () => false
    if (failure === 'partial')
      s.input.addAttachments = ([id]) => {
        s.state.attachmentIds.push(id)
        throw Error('partial')
      }
    if (failure === 'reentrant')
      s.input.addAttachments = (ids) => {
        s.state.attachmentIds.push(...ids)
        s.state.draftRev++
        return true
      }
    if (failure === 'append') s.hub.requestDraftInitialization = () => 'blocked'
    if (failure === 'throw')
      s.hub.requestDraftInitialization = () => {
        throw Error('editor error')
      }
    const p = s.preview(draft(), 'full')
    assert.throws(p.commit, /failed|stale|busy/, failure)
    assert.deepEqual(s.control.released, failure === 'second' ? ['new1'] : ['new1', 'new2'])
    assert.deepEqual(s.control.prompts, [])
    assert.deepEqual(s.state.attachmentIds, ['old0'])
    assert.deepEqual([...s.live.keys()], ['old0'])
  }
})
