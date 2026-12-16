import * as React from 'react'
import type { Ink, T, Tool } from '../core/types'

export const keys: Record<string, Tool> = {
  v: 'select',
  r: 'rect',
  c: 'circle',
  e: 'ellipse',
  p: 'polygon',
  f: 'pen',
  l: 'line',
  a: 'arrow',
  i: 'pin',
  h: 'pan',
}
const paths = {
  select: 'M5 3l15 10-7 1-4 7z',
  rect: 'M3 5h18v14H3z',
  circle: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  ellipse: 'M22 12a10 7 0 1 1-20 0 10 7 0 1 1 20 0',
  polygon: 'M3 10l8-7 10 6-3 11H7z',
  pen: 'M2 16C6 5 11 3 9 12S9 22 13 14s5-6 4-2-1 7 5 0',
  line: 'M4 20L20 4',
  arrow: 'M4 20L20 4M9 4h11v11',
  undo: 'M9 5l-6 6 6 6M3 11h11q7 0 7 8',
  redo: 'M15 5l6 6-6 6M21 11H10q-7 0-7 8',
  delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  pin: 'M12 22C9 18 5 13 5 9a7 7 0 1 1 14 0c0 4-4 9-7 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  pan: 'M7 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-6c-1-2 1-3 3-1l2 2z',
  zoomOut: 'M5 12h14',
  zoomIn: 'M5 12h14M12 5v14',
  hide: 'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  show: 'M2 12Q12-3 22 12Q12 27 2 12ZM3 3l18 18',
}
export function Icon({
  name,
  title,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { name: keyof typeof paths; title: string }) {
  return (
    <button type="button" aria-label={title} title={title} {...rest}>
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={paths[name]} />
      </svg>
    </button>
  )
}
export const colors = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#3B82F6', '#A855F7', '#111827', '#FFFFFF']
export function Tools({
  t,
  tool,
  choose,
  ink,
  change,
  id,
  disabled,
}: {
  t: T
  tool: Tool
  choose: (v: Tool) => void
  ink: Ink
  change: (v: Ink) => void
  id?: number
  disabled: boolean
}) {
  const [hex, setHex] = React.useState(ink.color)
  React.useEffect(() => setHex(ink.color), [ink.color, id])
  return (
    <fieldset className="ml-tools" disabled={disabled} aria-label={t('tools')}>
      <div className="ml-row">
        {Object.entries(keys).map(([key, name]) => (
          <Icon
            key={key}
            name={name}
            title={`${t(name)} (${key.toUpperCase()})`}
            aria-pressed={tool === name}
            onClick={() => choose(name)}
          />
        ))}
      </div>
      <div className="ml-row">
        <small>{id ? `${t('style')} #${id}` : t('ink')}</small>
        {colors.map((color) => (
          <button
            type="button"
            key={color}
            className="ml-dot"
            title={color}
            aria-label={color}
            aria-pressed={color === ink.color.toUpperCase()}
            onClick={() => change({ color, width: ink.width })}
          >
            <span style={{ background: color }} />
          </button>
        ))}
        <input
          type="color"
          value={ink.color}
          title={t('custom')}
          aria-label={t('custom')}
          onChange={(e) => change({ color: e.target.value, width: ink.width })}
        />
        <input
          className="ml-hex"
          value={hex}
          maxLength={7}
          aria-label="HEX"
          onBlur={() => setHex(ink.color)}
          onChange={(e) => {
            const v = e.target.value
            setHex(v)
            if (/^#[0-9a-f]{6}$/i.test(v)) change({ color: v, width: ink.width })
          }}
        />
        <label>
          {t('width')}{' '}
          <select
            value={ink.width}
            onChange={(e) => change({ color: ink.color, width: Number(e.target.value) })}
          >
            {[...new Set([1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, ink.width])]
              .sort((a, b) => a - b)
              .map((w) => (
                <option key={w} value={w}>
                  {w} px
                </option>
              ))}
          </select>
        </label>
      </div>
    </fieldset>
  )
}
