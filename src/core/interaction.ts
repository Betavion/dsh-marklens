import type { Tool } from './types'

// A fresh request is deliberate: the user may scroll away from the selected
// row and click the same mark again. Note edits must not steal scroll position.
export function selection(id: number | null) {
  return { id }
}

export function selectForTool(tool: Tool, current: number | null) {
  return selection(tool === 'select' ? current : null)
}

export function revealRow(top: number, height: number, scroll: number, visible: number) {
  return top < scroll || top + height > scroll + visible ? top : scroll
}

export const listMinimum = 96
export const listMaximum = 450
export const listHeight = (value: number) => Math.max(listMinimum, Math.min(listMaximum, Math.round(value)))

// Some IMEs clear isComposing before their final keydown (notably WebKit).
export function composing(event: Pick<KeyboardEvent, 'isComposing' | 'keyCode'>) {
  return event.isComposing || event.keyCode === 229
}
