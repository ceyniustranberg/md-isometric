import './style.css'
import type { Scene } from './types.js'
import { parseMarkdown } from './parser/index.js'
import { renderScene } from './renderer/svg.js'
import { buildStatusBar } from './ui/statusbar.js'
import { createEditor } from './editor/codemirror.js'
import { startDrag, updateDrag } from './interaction/drag.js'
import type { DragState } from './interaction/drag.js'
import { getObjectIdFromEvent } from './interaction/selection.js'
import { replaceIsoBlock } from './export/markdown.js'
import { exportSceneJson } from './export/json.js'
import { exportSvg } from './export/svg.js'

// ── Sample document ───────────────────────────────────────────────────────────
const SAMPLE_DOC = `# Scene

\`\`\`iso
units grid

object room
  pos 0 0 0
  size 6 4 3
  style dashed

object floor
  pos 0 0 0
  size 6 4

object table
  pos 1 1 0
  size 3 1.5 1

object shelf
  pos 4.5 0.5 0
  size 1 3 2.5

object block
  pos 1.5 3 0
  size 1 0.8 2
\`\`\`
`

// ── State ─────────────────────────────────────────────────────────────────────
let scene: Scene | null = null
let selectedId: string | null = null
let hoveredId: string | null = null
let dragState: DragState | null = null
const GRID_SIZE = 0.5
const SHOW_GRID = true

// ── Build DOM ─────────────────────────────────────────────────────────────────
const app = document.getElementById('app')!

app.innerHTML = `
  <div class="toolbar">
    <h1>Isometric Markdown Editor</h1>
    <button id="btn-export-md">Export MD</button>
    <button id="btn-export-json">Export JSON</button>
    <button id="btn-export-svg">Export SVG</button>
  </div>
  <div class="main-layout">
    <div class="pane" id="editor-pane">
      <div class="pane-header">Markdown Source</div>
      <div class="pane-body" id="editor-body"></div>
    </div>
    <div class="pane" id="viewport-pane">
      <div class="pane-header">Viewport</div>
      <div class="pane-body" id="viewport-body">
        <svg id="viewport-svg" xmlns="http://www.w3.org/2000/svg"></svg>
      </div>
    </div>
  </div>
  <div id="statusbar"></div>
`

const svgEl = document.getElementById('viewport-svg') as unknown as SVGSVGElement
const statusbarEl = document.getElementById('statusbar')!
const editorBody = document.getElementById('editor-body')!

// ── Sub-components ────────────────────────────────────────────────────────────
const statusBar = buildStatusBar(statusbarEl)

// ── Parse + render pipeline ───────────────────────────────────────────────────
let debounceTimer: ReturnType<typeof setTimeout> | null = null

function parseAndRender(doc: string): void {
  // Don't re-parse while a drag is in progress — it would reset object positions
  if (dragState) return

  const result = parseMarkdown(doc)
  editorInstance.setDiagnostics(result.diagnostics)
  statusBar.update(result.scene, result.diagnostics)

  if (result.scene) {
    // Preserve camera if we already have one, only auto-center on first load
    if (scene) {
      result.scene.camera = scene.camera
    } else {
      autoCenterCamera(result.scene)
    }
    scene = result.scene
    redraw()
  }
}

function writeBackToEditor(): void {
  if (!scene) return
  const current = editorInstance.view.state.doc.toString()
  const updated = replaceIsoBlock(current, scene)
  if (updated === current) return
  editorInstance.view.dispatch({
    changes: { from: 0, to: editorInstance.view.state.doc.length, insert: updated },
  })
}

function redraw(): void {
  if (!scene) return
  renderScene(svgEl, scene, {
    selectedId,
    hoveredId,
    showGrid: SHOW_GRID,
    gridSize: GRID_SIZE,
  })
}

function autoCenterCamera(s: Scene): void {
  if (s.objects.length === 0) return
  // Find world bounding box
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const obj of s.objects) {
    const w = obj.size.width
    const d = obj.size.depth
    minX = Math.min(minX, obj.position.x)
    maxX = Math.max(maxX, obj.position.x + w)
    minY = Math.min(minY, obj.position.y)
    maxY = Math.max(maxY, obj.position.y + d)
  }
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const rect = svgEl.getBoundingClientRect()
  const svgW = rect.width || 600
  const svgH = rect.height || 400
  const { scale } = s.camera
  const COS30 = Math.cos(Math.PI / 6)
  const sx = (cx - cy) * COS30 * scale
  const sy = ((cx + cy) * 0.5) * scale
  s.camera.offsetX = svgW / 2 - sx
  s.camera.offsetY = svgH / 3 - sy
}

// ── Editor ────────────────────────────────────────────────────────────────────
const editorInstance = createEditor(editorBody, SAMPLE_DOC, (doc) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => parseAndRender(doc), 300)
})

// Initial parse
parseAndRender(SAMPLE_DOC)


// ── Source highlight helper ──────────────────────────────────────────────────
function syncHighlight(): void {
  if (!scene || !selectedId) {
    editorInstance.clearHighlight()
    return
  }
  const obj = scene.objects.find(o => o.id === selectedId)
  if (obj?.sourceRef) {
    editorInstance.highlightLines(obj.sourceRef.lineStart, obj.sourceRef.lineEnd)
  } else {
    editorInstance.clearHighlight()
  }
}

// ── SVG interaction: click / hover / drag ─────────────────────────────────────
svgEl.addEventListener('mousedown', (e) => {
  const id = getObjectIdFromEvent(e)
  if (id && scene) {
    selectedId = id
    dragState = startDrag(scene, id, e.clientX, e.clientY)
    syncHighlight()
    redraw()
  } else if (!id) {
    selectedId = null
    syncHighlight()
    redraw()
  }
})

svgEl.addEventListener('mousemove', (e) => {
  // Hover
  const id = getObjectIdFromEvent(e)
  if (id !== hoveredId) {
    hoveredId = id
    if (!dragState) redraw()
  }

  // Drag
  if (dragState && scene) {
    scene = updateDrag(scene, dragState, e.clientX, e.clientY, GRID_SIZE)
    redraw()
  }
})

// Use window-level mouseup so drag completes even if mouse leaves the SVG
window.addEventListener('mouseup', () => {
  if (dragState) {
    dragState = null
    writeBackToEditor()
  }
  panning = false
})

svgEl.addEventListener('mouseleave', () => {
  hoveredId = null
  // Don't cancel dragState here — mouseup on window handles it
  redraw()
})

// ── Pan + zoom on viewport ────────────────────────────────────────────────────
let panning = false
let panStart = { x: 0, y: 0, ox: 0, oy: 0 }

svgEl.addEventListener('mousedown', (e) => {
  if (e.button === 1 || (e.button === 0 && e.altKey)) {
    panning = true
    panStart = { x: e.clientX, y: e.clientY, ox: scene?.camera.offsetX ?? 0, oy: scene?.camera.offsetY ?? 0 }
    e.preventDefault()
  }
})

svgEl.addEventListener('mousemove', (e) => {
  if (panning && scene) {
    scene.camera.offsetX = panStart.ox + (e.clientX - panStart.x)
    scene.camera.offsetY = panStart.oy + (e.clientY - panStart.y)
    redraw()
  }
})


svgEl.addEventListener('wheel', (e) => {
  if (!scene) return
  e.preventDefault()
  const factor = e.deltaY < 0 ? 1.1 : 0.9
  scene.camera.scale = Math.max(5, Math.min(200, scene.camera.scale * factor))
  redraw()
}, { passive: false })

// ── Export buttons ────────────────────────────────────────────────────────────
function download(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

document.getElementById('btn-export-md')!.addEventListener('click', () => {
  if (!scene) return
  download('scene.md', replaceIsoBlock(editorInstance.view.state.doc.toString(), scene), 'text/markdown')
})

document.getElementById('btn-export-json')!.addEventListener('click', () => {
  if (!scene) return
  download('scene.json', exportSceneJson(scene), 'application/json')
})

document.getElementById('btn-export-svg')!.addEventListener('click', () => {
  download('scene.svg', exportSvg(svgEl), 'image/svg+xml')
})


