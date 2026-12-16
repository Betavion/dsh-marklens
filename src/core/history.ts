import type { Content, Draft, Mark, Original, View } from './types'

export function fresh(original: Original, key: string): Draft {
  return {
    schemaVersion: 1,
    original,
    key,
    nextId: 1,
    marks: [],
    general: '',
    view: { zoom: 0, x: 0, y: 0 },
    revision: 1,
    imported: 0,
    updated: Date.now(),
  }
}
export type Timeline = { past: Content[]; future: Content[]; draft: Draft; group?: string }
export type Action =
  | { type: 'put'; mark: Mark; group?: string }
  | { type: 'delete'; id: number }
  | { type: 'clear' | 'undo' | 'redo' | 'imported' }
  | { type: 'view'; view: View }
  | { type: 'general'; text: string; group: string }

// The high-water marks for labels and exported versions never travel backwards.
export function edit(state: Timeline, action: Action): Timeline {
  const { draft, past, future } = state
  const current = { marks: draft.marks, general: draft.general }
  if (action.type === 'view') return { ...state, draft: { ...draft, view: action.view } }
  if (action.type === 'imported')
    return { ...state, group: undefined, draft: { ...draft, imported: draft.revision } }
  const next = { ...draft, revision: draft.revision + 1 }
  if (action.type === 'undo')
    return !past.length
      ? state
      : {
          past: past.slice(0, -1),
          future: [current, ...future],
          draft: { ...next, ...past.at(-1)! },
        }
  if (action.type === 'redo')
    return !future.length
      ? state
      : {
          past: [...past, current],
          future: future.slice(1),
          draft: { ...next, ...future[0] },
        }
  if (action.type === 'put') {
    const mark = action.mark
    if (mark.id === draft.nextId) {
      next.marks = [...draft.marks, mark]
      next.nextId++
    } else if (draft.marks.some((m) => m.id === mark.id))
      next.marks = draft.marks.map((m) => (m.id === mark.id ? mark : m))
    else return state
  } else if (action.type === 'clear') next.marks = []
  else if (action.type === 'delete') next.marks = current.marks.filter((m) => m.id !== action.id)
  else if (action.type === 'general') next.general = action.text
  const group = 'group' in action ? action.group : undefined
  return {
    draft: next,
    future: [],
    group,
    past: group && state.group === group ? past : [...past.slice(-79), current],
  }
}
