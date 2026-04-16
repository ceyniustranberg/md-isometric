import type { Scene, SceneObject } from '../types.js'
import { worldToScreen } from './projection.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

const BG             = '#151515'
const STROKE_DEFAULT  = '#ffffff'    // solid objects — bright white
const STROKE_DASHED   = '#444444'    // dashed/group objects — subdued
const STROKE_SELECTED = '#ffffff'
const STROKE_HOVERED  = '#aaaaaa'
const SW_DEFAULT      = 1
const SW_SELECTED     = 2
const GRID_STROKE     = '#222222'    // very subtle grid on dark bg

const ALL_12_EDGES: [number, number][] = [
  [0,1],[1,2],[2,3],[3,0],  // bottom ring
  [4,5],[5,6],[6,7],[7,4],  // top ring
  [0,4],[1,5],[2,6],[3,7],  // verticals
]
const PLANE_EDGES: [number, number][] = [
  [0,1],[1,2],[2,3],[3,0],
]

function el<T extends SVGElement>(tag: string, attrs: Record<string, string | number> = {}): T {
  const e = document.createElementNS(SVG_NS, tag) as T
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  return e
}

function renderObject(
  obj: SceneObject,
  scale: number,
  offsetX: number,
  offsetY: number,
  selected: boolean,
  hovered: boolean,
): SVGGElement {
  const { x, y, z } = obj.position
  const { width: w, depth: d, height: h } = obj.size
  const isFlat = h === 0

  const isDashed = obj.style === 'dashed'
  const baseStroke = isDashed ? STROKE_DASHED : STROKE_DEFAULT
  const stroke = selected ? STROKE_SELECTED : hovered ? STROKE_HOVERED : baseStroke
  const sw = selected ? SW_SELECTED : SW_DEFAULT
  const dash = !selected && isDashed ? '6,3' : undefined

  const g = el<SVGGElement>('g', {
    'data-id': obj.id,
    class: `iso-object${selected ? ' selected' : ''}${hovered ? ' hovered' : ''}`,
  })

  const lineAttrs: Record<string, string | number> = {
    stroke, 'stroke-width': sw,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }
  if (dash) lineAttrs['stroke-dasharray'] = dash

  // Invisible wide hit-target lines drawn on top of visible lines.
  // 12px wide, fully transparent, absorb pointer events so the user
  // doesn't need to click precisely on the 1px stroke.
  const hitAttrs: Record<string, string | number> = {
    stroke: 'transparent',
    'stroke-width': 12,
    'stroke-linecap': 'round',
  }

  function addEdges(
    corners: { sx: number; sy: number }[],
    edges: [number, number][],
  ): void {
    // Visible lines
    for (const [a, b] of edges) {
      g.appendChild(el<SVGLineElement>('line', {
        x1: corners[a].sx, y1: corners[a].sy,
        x2: corners[b].sx, y2: corners[b].sy,
        ...lineAttrs,
      }))
    }
    // Hit targets on top
    for (const [a, b] of edges) {
      g.appendChild(el<SVGLineElement>('line', {
        x1: corners[a].sx, y1: corners[a].sy,
        x2: corners[b].sx, y2: corners[b].sy,
        ...hitAttrs,
      }))
    }
  }

  if (isFlat) {
    // Flat plane: 4 corners, 4 edges only
    const c = [
      worldToScreen({ x,     y,     z }, scale, offsetX, offsetY),
      worldToScreen({ x: x+w, y,     z }, scale, offsetX, offsetY),
      worldToScreen({ x: x+w, y: y+d, z }, scale, offsetX, offsetY),
      worldToScreen({ x,     y: y+d, z }, scale, offsetX, offsetY),
    ]
    addEdges(c, PLANE_EDGES)
  } else {
    // Cuboid: 8 corners, 12 edges
    const c = [
      worldToScreen({ x,     y,     z     }, scale, offsetX, offsetY), // 0
      worldToScreen({ x: x+w, y,     z     }, scale, offsetX, offsetY), // 1
      worldToScreen({ x: x+w, y: y+d, z     }, scale, offsetX, offsetY), // 2
      worldToScreen({ x,     y: y+d, z     }, scale, offsetX, offsetY), // 3
      worldToScreen({ x,     y,     z: z+h }, scale, offsetX, offsetY), // 4
      worldToScreen({ x: x+w, y,     z: z+h }, scale, offsetX, offsetY), // 5
      worldToScreen({ x: x+w, y: y+d, z: z+h }, scale, offsetX, offsetY), // 6
      worldToScreen({ x,     y: y+d, z: z+h }, scale, offsetX, offsetY), // 7
    ]
    addEdges(c, ALL_12_EDGES)
  }

  return g
}

// ── Grid ──────────────────────────────────────────────────────────────────────

export function renderGrid(
  parent: SVGElement,
  gridSize: number,
  extentX: number,
  extentY: number,
  scale: number,
  offsetX: number,
  offsetY: number,
): void {
  const g = el<SVGGElement>('g', { class: 'iso-grid', 'pointer-events': 'none' })
  for (let xi = 0; xi <= extentX; xi += gridSize) {
    for (let yi = 0; yi <= extentY; yi += gridSize) {
      const c = [
        worldToScreen({ x: xi,            y: yi,            z: 0 }, scale, offsetX, offsetY),
        worldToScreen({ x: xi + gridSize, y: yi,            z: 0 }, scale, offsetX, offsetY),
        worldToScreen({ x: xi + gridSize, y: yi + gridSize, z: 0 }, scale, offsetX, offsetY),
        worldToScreen({ x: xi,            y: yi + gridSize, z: 0 }, scale, offsetX, offsetY),
      ]
      g.appendChild(el<SVGPolygonElement>('polygon', {
        points: c.map(p => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`).join(' '),
        fill: 'none', stroke: GRID_STROKE, 'stroke-width': 0.5,
      }))
    }
  }
  parent.appendChild(g)
}

// ── Main render ───────────────────────────────────────────────────────────────

export interface RenderOptions {
  selectedId: string | null
  hoveredId: string | null
  showGrid: boolean
  gridSize: number
}

export function renderScene(
  svg: SVGSVGElement,
  scene: Scene,
  options: RenderOptions,
): void {
  const { scale, offsetX, offsetY } = scene.camera

  while (svg.firstChild) svg.removeChild(svg.firstChild)

  svg.appendChild(el<SVGRectElement>('rect', {
    x: 0, y: 0, width: '100%', height: '100%', fill: BG,
  }))

  if (options.showGrid) {
    renderGrid(svg, options.gridSize, 20, 20, scale, offsetX, offsetY)
  }

  // No painter sorting needed — everything is transparent wireframe.
  // Draw dashed objects first so solid lines render on top where they overlap.
  const dashed = scene.objects.filter(o => o.style === 'dashed')
  const solid  = scene.objects.filter(o => o.style !== 'dashed')

  for (const obj of [...dashed, ...solid]) {
    svg.appendChild(renderObject(
      obj, scale, offsetX, offsetY,
      obj.id === options.selectedId,
      obj.id === options.hoveredId,
    ))
  }
}
