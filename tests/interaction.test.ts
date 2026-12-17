import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  composing,
  listHeight,
  listMinimum,
  listMaximum,
  revealRow,
  selection,
  selectForTool,
} from '../src/core/interaction'
import { controls } from '../src/canvas/geometry'
import type { Mark } from '../src/core/types'

test('C04/G02: switch to select without losing the new rectangle, then return to next-stroke mode', () => {
  const mark: Mark = {
    id: 7,
    type: 'rect',
    width: 3,
    color: '#1b366a',
    points: [
      { x: 10, y: 20 },
      { x: 80, y: 90 },
    ],
    note: 'OK',
  }
  const selected = selectForTool('select', mark.id)
  assert.equal(selected.id, mark.id)
  assert.equal(controls(mark).length, 4)
  assert.equal(selectForTool('rect', selected.id).id, null)
  assert.equal(selectForTool('pin', selected.id).id, null)
})
test('D06: repeated clicks request row reveal again, without scrolling an already visible row', () => {
  const first = selection(1),
    second = selection(1)
  assert.notStrictEqual(first, second)
  assert.equal(revealRow(0, 82, 1330, 112), 0)
  assert.equal(revealRow(1330, 82, 0, 112), 1330)
  assert.equal(revealRow(104, 82, 100, 112), 100)
})
test('D04: narrow two-line note row fits at the lower bound and drag values are integral', () => {
  assert.ok(listMinimum >= 82)
  assert.equal(listHeight(10), listMinimum)
  assert.equal(listHeight(120.75), 121)
  assert.equal(listHeight(840), listMaximum)
})
test('C10/D03: IME candidate confirmation is not an editor shortcut or submit', () => {
  assert.ok(composing({ isComposing: true, keyCode: 13 }))
  assert.ok(composing({ isComposing: false, keyCode: 229 }))
  assert.equal(composing({ isComposing: false, keyCode: 13 }), false)
})
