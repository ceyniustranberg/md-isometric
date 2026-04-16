// ─── Scene model types ────────────────────────────────────────────────────────

export type Units = 'm' | 'cm' | 'grid'

export interface Camera {
  scale: number
  offsetX: number
  offsetY: number
}

export interface SourceRef {
  lineStart: number
  lineEnd: number
}

export type ObjectStyle = 'solid' | 'dashed'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface Size3 {
  width: number
  depth: number
  height: number  // 0 = flat plane (no vertical edges)
}

// ── Single unified object type ────────────────────────────────────────────────

export interface SceneObject {
  id: string
  name: string
  position: Vec3
  size: Size3
  parentId?: string
  style: ObjectStyle   // 'solid' (default) | 'dashed'
  sourceRef?: SourceRef
}

export interface Scene {
  version: string
  units: Units
  camera: Camera
  objects: SceneObject[]
}

// ── Diagnostics ───────────────────────────────────────────────────────────────

export type DiagSeverity = 'error' | 'warning'

export interface Diagnostic {
  severity: DiagSeverity
  message: string
  sourceRef?: SourceRef
}

// ── Intermediate representation ───────────────────────────────────────────────

export interface IRObjectDecl {
  name: string
  pos?: [number, number, number]
  size?: number[]          // 2 or 3 values; 2 values → height defaults to 0
  style?: ObjectStyle
  parent?: string
  lineStart: number
  lineEnd: number
}

export interface IRScene {
  units?: Units
  objects: IRObjectDecl[]
}

// ── Parsed iso block ──────────────────────────────────────────────────────────

export interface IsoBlock {
  content: string
  lineStart: number
  lineEnd: number
}

// ── Parse result ──────────────────────────────────────────────────────────────

export interface ParseResult {
  scene: Scene | null
  diagnostics: Diagnostic[]
  isoBlock: IsoBlock | null
}
