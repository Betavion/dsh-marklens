export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Kind = 'rect' | 'circle' | 'ellipse' | 'polygon' | 'pen' | 'line' | 'arrow' | 'pin'
export type Tool = Kind | 'select' | 'pan'
export type Ink = { color: string; width: number }
// Rect, circle and ellipse store opposite bounding-box corners. All units are source pixels.
export type Mark = Ink & { id: number; type: Kind; points: Point[]; note: string }
export type Content = { marks: Mark[]; general: string }
export type View = { zoom: number; x: number; y: number } // zoom=0: fit, x/y offset in CSS px from center
export type Mode = 'full' | 'guide' | 'text'
export type T = (key: string) => string
export type Source = {
  sessionId: string
  name: string
  path?: string
  url?: string
  draftId?: string
  key?: string
}
export type Original = Size & { blob: Blob; name: string; hash: string; sessionId: string; draftId?: string }
export type Draft = Content & {
  schemaVersion: 1
  key: string
  original: Original
  nextId: number
  view: View
  revision: number
  imported: number
  updated: number
}
export type CanvasProps = {
  image: ImageBitmap
  marks: Mark[]
  tool: Tool
  ink: Ink
  selected: number | null
  visible: boolean
  nextId: number
  view: View
  onView: (v: View) => void
  focusRequest: { id: number } | null
  onSelect: (id: number | null) => void
  onCreate: (mark: Mark) => void
  onChange: (mark: Mark) => void
  onTool: (tool: Tool) => void
  onPending: (value: boolean) => void
  t: T
}
export type CanvasHandle = {
  focus(): void
  cancel(): void
  undoPoint(): void
  finish(): void
  zoom(value: number | 'in' | 'out'): void
  anchor(mark: Mark): Point
}
