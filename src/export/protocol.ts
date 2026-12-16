import type { Draft, Mark, Mode, Point, Size, T } from '../core/types'

export const exportCopy: Record<string, [string, string]> = {
  mlSource: ['源图', 'Source'],
  mlOriginal: ['原图（未经标注）', 'Original (unmarked)'],
  mlGuide: ['标注图', 'Annotated guide'],
  mlOverlay: [
    '标注图上的图形和编号仅用于定位，不是原图内容。编号对应下方批注。',
    'Shapes and numbers on the guide locate the notes below. They are not part of the original image.',
  ],
  mlGuideOnly: ['本次不添加原图。', 'No original image is added with these notes.'],
  mlTextOnly: ['本次仅添加文字，不添加图片。', 'Text only. No image is added with these notes.'],
  mlAxes: [
    '原图坐标：左上角为 (0, 0)，向右为 x 正方向，向下为 y 正方向。百分比分别相对原图宽、高。',
    'Source coordinates: (0, 0) at top left, x increases rightward and y downward. Percentages are of source width and height, respectively.',
  ],
  mlGeneral: ['总体说明', 'Overall notes'],
  mlMarks: ['逐条批注', 'Annotations'],
  mlNote: ['批注', 'Note'],
  mlEmpty: ['（未填写）', '(no text)'],
  mlNone: ['（无标记）', '(no marks)'],
  mlBox: ['范围（左上 → 右下）', 'Bounds (top left → bottom right)'],
  mlCenter: ['圆心', 'Center'],
  mlRadius: ['半径（宽、高占比）', 'Radius (% of width, height)'],
  mlRadii: ['半径 (rx, ry)', 'Radii (rx, ry)'],
  mlVertices: ['顶点（依次闭合）', 'Vertices (closed in order)'],
  mlStroke: ['轨迹采样（起点 → 终点）', 'Stroke samples (start → end)'],
  mlLine: ['端点', 'Endpoints'],
  mlArrow: ['起点 → 箭头目标', 'Start → arrow tip (target)'],
  mlPin: ['落点', 'Pin location'],
}

export type Names = { originalName: string; guideName: string }

function version(draft: Draft): string {
  return `v${String(draft.revision).padStart(3, '0')}`
}

// Distinguish equal names, never identify equal images by name. Keep the version at the end.
export function namesFor(draft: Draft, taken: string[] = [], reuse?: File): Names {
  const used = new Set(taken.map((name) => name.toLowerCase()))
  const unique = (stem: string, suffix: string) => {
    let name = stem + suffix
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${stem}-${i}${suffix}`
    used.add(name.toLowerCase())
    return name
  }
  const name = draft.original.name.split(/[/\\]/).pop()?.trim() || 'image'
  const safe = name.replace(/[\r\n\t:*?"<>|]/g, '_')
  const ext = safe.lastIndexOf('.') > 0 ? safe.slice(safe.lastIndexOf('.')) : ''
  const stem = safe.slice(0, safe.length - ext.length)
  const originalName = reuse ? reuse.name : unique(stem, ext)
  const guideName = unique(`${stem}-marklens`, `-${version(draft)}.png`)
  return { originalName, guideName }
}

function position(mark: Mark, size: Size, t: T): string {
  const { points, type } = mark
  const [a, b] = points
  const px = (value: number) => Number(value.toFixed(2))
  const pct = (value: number, span: number) => `${Number(((value * 100) / span).toFixed(4))}%`
  const ratio = (x: number, y: number) => `(${pct(x, size.width)}, ${pct(y, size.height)})`
  const point = ({ x, y }: Point) => `(${px(x)}, ${px(y)}) px ${ratio(x, y)}`
  const box = () => {
    let left = a.x,
      right = a.x,
      top = a.y,
      bottom = a.y
    for (const { x, y } of points) {
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
    return `${t('mlBox')}: ${point({ x: left, y: top })} → ${point({ x: right, y: bottom })}`
  }
  switch (type) {
    case 'rect':
      return box()
    case 'circle':
    case 'ellipse': {
      const center = point({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      const rx = Math.abs(a.x - b.x) / 2,
        ry = Math.abs(a.y - b.y) / 2
      const radii =
        type === 'circle'
          ? `${t('mlRadius')}: ${px(rx)} px ${ratio(rx, rx)}`
          : `${t('mlRadii')}: ${point({ x: rx, y: ry })}`
      return `${t('mlCenter')}: ${center}; ${radii}`
    }
    case 'polygon':
      return `${t('mlVertices')}: ${points.map(point).join(' → ')}`
    case 'pen': {
      const count = Math.min(points.length, 8)
      const samples = Array.from({ length: count }, (_, i) =>
        point(points[Math.round((i * (points.length - 1)) / Math.max(1, count - 1))]),
      )
      return `${box()}; ${t('mlStroke')}: ${samples.join(' → ')}`
    }
    case 'line':
    case 'arrow':
      return `${t(type === 'line' ? 'mlLine' : 'mlArrow')}: ${point(a)} → ${point(b)}`
    case 'pin':
      return `${t('mlPin')}: ${point(a)}`
  }
}

/** Pure: preview, clipboard and import share the same text, independent of the canvas viewport. */
export function plan(
  draft: Draft,
  mode: Mode,
  t: T,
  names: Names = namesFor(draft),
): Names & { text: string } {
  const { originalName, guideName } = names
  const { width, height } = draft.original
  const note = (value: string) => (value || t('mlEmpty')).replace(/\r\n?/g, '\n').replace(/^/gm, '  ')
  const lines = [`MarkLens v1 · ${version(draft)}`, `${t('mlSource')}: ${width} × ${height} px`]
  if (mode === 'text') {
    lines.push(`${JSON.stringify(originalName)} · ${t('mlTextOnly')}`)
  } else {
    if (mode === 'full') lines.push(`${t('mlOriginal')}: ${JSON.stringify(originalName)}`)
    lines.push(`${t('mlGuide')}: ${JSON.stringify(guideName)}`)
    if (mode === 'guide') lines.push(t('mlGuideOnly'))
    lines.push(t('mlOverlay'))
  }
  lines.push(t('mlAxes'), '', `${t('mlGeneral')}:`, note(draft.general), '', `${t('mlMarks')}:`)
  if (!draft.marks.length) lines.push(t('mlNone'))
  for (const mark of draft.marks) {
    lines.push(
      `#${mark.id} · ${t(mark.type)} · ${mark.color}`,
      position(mark, draft.original, t),
      `${t('mlNote')}:`,
      note(mark.note),
      '',
    )
  }
  if (lines.at(-1) === '') lines.pop()
  return { text: lines.join('\n'), guideName, originalName }
}
