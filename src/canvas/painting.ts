import type { Mark, Point, Size, View } from '../core/types'
import { badge, bounds, camera, controls, wings } from './geometry'

type Context = CanvasRenderingContext2D
const tau = Math.PI * 2

function trace(mark: Mark, open: boolean) {
  const { type, points } = mark
  const path = new Path2D()
  const [a, b] = points
  if (type === 'rect' || type === 'ellipse' || type === 'circle') {
    const { x, y, width, height } = bounds(points)
    if (type === 'rect') path.rect(x, y, width, height)
    else path.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, tau)
  } else if (type === 'pin') {
    path.arc(a.x, a.y, Math.max(2, mark.width), 0, tau)
  } else {
    path.moveTo(a.x, a.y)
    for (const p of points.slice(1)) path.lineTo(p.x, p.y)
    if (type === 'polygon' && !open) path.closePath()
    if (type === 'arrow' && b) {
      for (const p of wings(mark)) {
        path.moveTo(b.x, b.y)
        path.lineTo(p.x, p.y)
      }
    }
  }
  return path
}

function dot(ctx: Context, p: Point, radius: number, fill: string, stroke: string, width: number) {
  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, tau)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.stroke()
}

// Contrast for text over arbitrary custom HEX inks, including white and yellow.
export function contrast(color: string) {
  const channel = (start: number) => {
    const v = Number.parseInt(color.slice(start, start + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) > 0.179 ? '#000' : '#fff'
}

function label(ctx: Context, image: Size, mark: Mark, overlay?: Overlay) {
  const pos = badge(mark, image, overlay?.unit)
  const highlight = mark.id === overlay?.selected ? overlay.unit : 0
  const { x, y, radius } = pos
  if (highlight) dot(ctx, pos, radius + 3 * highlight, mark.color, contrast(mark.color), highlight)
  dot(ctx, pos, radius, mark.color, contrast(mark.color), radius * 0.11)
  ctx.font = `bold ${radius * 1.2}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = contrast(mark.color)
  ctx.fillText(String(mark.id), x, y + radius * 0.05, radius * 1.65)
}

type Overlay = { selected: number | null; handles: boolean; pending: Mark | null; unit: number }

// The preview and PNG use identical source-space paths. No editing UI is part of the export.
function paint(ctx: Context, image: ImageBitmap, marks: Mark[], overlay?: Overlay) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, image.width, image.height)
  ctx.clip()
  ctx.drawImage(image, 0, 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const mark of overlay?.pending ? [...marks, overlay.pending] : marks) {
    const path = trace(mark, mark === overlay?.pending)
    if (overlay?.selected === mark.id) {
      ctx.save()
      ctx.globalAlpha = 0.25
      ctx.strokeStyle = mark.color
      ctx.lineWidth = mark.width + 8 * overlay.unit
      ctx.stroke(path)
      if (['rect', 'circle', 'ellipse', 'polygon'].includes(mark.type)) {
        ctx.fillStyle = mark.color
        ctx.fill(path, 'evenodd')
      }
      ctx.restore()
    }
    ctx.strokeStyle = contrast(mark.color)
    ctx.lineWidth = mark.width * 1.55
    ctx.stroke(path)
    ctx.strokeStyle = mark.color
    ctx.lineWidth = mark.width
    ctx.stroke(path)
    if (mark.type === 'pin') {
      ctx.fillStyle = mark.color
      ctx.fill(path)
    }
  }
  for (const mark of marks) label(ctx, image, mark, overlay)
  ctx.restore()
  if (!overlay) return
  const { unit, pending, selected } = overlay
  const active = overlay.handles && marks.find((m) => m.id === selected)
  if (active) {
    for (const p of controls(active)) dot(ctx, p, 4.5 * unit, contrast(active.color), active.color, 2 * unit)
  }
  if (pending?.type === 'polygon') {
    pending.points.forEach((p, i) =>
      dot(ctx, p, (i ? 4 : 6) * unit, pending.color, contrast(pending.color), 1.5 * unit),
    )
  }
}

export function preview(
  canvas: HTMLCanvasElement,
  frame: Size,
  image: ImageBitmap,
  view: View,
  marks: Mark[],
  selected: number | null,
  pending: Mark | null,
  handles: boolean,
) {
  if (!frame.width || !frame.height || !image.width) return
  const ratio = Math.min(window.devicePixelRatio || 1, 4096 / Math.max(frame.width, frame.height))
  const width = Math.max(1, Math.round(frame.width * ratio)),
    height = Math.max(1, Math.round(frame.height * ratio))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const transform = camera(image, frame, view)
  const origin = transform.screen({ x: 0, y: 0 })
  ctx.resetTransform()
  ctx.clearRect(0, 0, width, height)
  ctx.scale(width / frame.width, height / frame.height)
  ctx.translate(origin.x, origin.y)
  ctx.scale(transform.scale, transform.scale)
  paint(ctx, image, marks, { selected, pending, handles, unit: 1 / transform.scale })
}

export async function encode(image: ImageBitmap, marks: Mark[]): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    paint(ctx, image, marks)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png')
    })
  } finally {
    canvas.width = canvas.height = 0
  }
}
