import React, { useMemo } from 'react'
import { bake, toPaths, iconPath, SpriteDef } from './engine'
import { ICONS } from './sprites'
import { GLYPHS, layoutGlyph } from '../icons/glyphs'
import { useDpr, pixelScale } from '../../utils/dpr'

const pathCache = new Map<string, { w: number; h: number; paths: { color: string; d: string }[] }>()

interface SpriteProps {
  def: SpriteDef
  cacheKey: string
  palette?: Record<string, string>
  /** desired CSS px per art pixel; snapped to whole device pixels */
  pixel?: number
  className?: string
  style?: React.CSSProperties
  title?: string
}

export const Sprite: React.FC<SpriteProps> = React.memo(({ def, cacheKey, palette, pixel = 1.25, className, style, title }) => {
  const dpr = useDpr()
  const k = pixelScale(pixel)
  const key = palette ? `${cacheKey}|${Object.values(palette).join(',')}` : cacheKey
  const data = useMemo(() => {
    let hit = pathCache.get(key)
    if (!hit) {
      const baked = bake(def, palette)
      hit = { w: baked.w, h: baked.h, paths: toPaths(baked) }
      pathCache.set(key, hit)
    }
    return hit
  }, [key, def, palette])

  return (
    <svg
      className={className}
      width={(data.w * k) / dpr}
      height={(data.h * k) / dpr}
      viewBox={`0 0 ${data.w} ${data.h}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', flexShrink: 0, ...style }}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {data.paths.map((p) => <path key={p.color} d={p.d} fill={p.color} />)}
    </svg>
  )
})

const iconCache = new Map<string, { w: number; h: number; d: string }>()

interface IconProps {
  name: keyof typeof ICONS | string
  pixel?: number
  className?: string
  style?: React.CSSProperties
}

/** size in CSS px for the old "pixel" scale prop */
const iconSize = (pixel: number) => (pixel >= 1.5 ? 18 : pixel >= 1.25 ? 16 : 15)

const VectorGlyph: React.FC<{ paths: string[]; size: number; className?: string; style?: React.CSSProperties }> = ({ paths, size, className, style }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ display: 'block', flexShrink: 0, ...style }}
    aria-hidden
  >
    {paths.map((d, i) => d.startsWith('F:')
      ? <path key={i} d={d.slice(2)} fill="currentColor" stroke="none" />
      : <path key={i} d={d} />)}
  </svg>
)

// UI icons draw from the vector set; names it lacks fall back to pixel rows
export const Icon: React.FC<IconProps> = React.memo(({ name, pixel = 1.5, className, style }) => {
  const dpr = useDpr()
  const vec = GLYPHS[name]
  if (vec) return <VectorGlyph paths={vec} size={iconSize(pixel)} className={className} style={style} />
  const k = pixelScale(pixel)
  let data = iconCache.get(name)
  if (!data) {
    const rows = ICONS[name]
    if (!rows) return null
    data = iconPath(rows)
    iconCache.set(name, data)
  }
  return (
    <svg
      className={className}
      width={(data.w * k) / dpr}
      height={(data.h * k) / dpr}
      viewBox={`0 0 ${data.w} ${data.h}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', flexShrink: 0, ...style }}
      aria-hidden
    >
      <path d={data.d} fill="currentColor" />
    </svg>
  )
})

const LAYOUT_DIMS: Record<string, [number, number]> = {
  '1': [1, 1], '2v': [2, 1], '4': [2, 2], '6': [3, 2], '9': [3, 3]
}

export const LayoutGlyph: React.FC<{ layout: string | number; pixel?: number; style?: React.CSSProperties }> = React.memo(({ layout, pixel = 1.25, style }) => {
  const [c, r] = LAYOUT_DIMS[String(layout)] || [2, 2]
  return <VectorGlyph paths={layoutGlyph(c, r)} size={iconSize(pixel) + 2} style={style} />
})
