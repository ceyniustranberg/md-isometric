import type { IRScene, Scene, SceneObject, Diagnostic, Vec3, Size3 } from '../types.js'

const DEFAULT_SIZE: Size3 = { width: 1, depth: 1, height: 1 }

let _counter = 0
function uid(name: string): string {
  return `${name.replace(/\s+/g, '_')}_${++_counter}`
}

export function validate(ir: IRScene, diagnostics: Diagnostic[]): Scene {
  _counter = 0

  // First pass: assign IDs for parent resolution
  const nameToId = new Map<string, string>()
  const ids: string[] = []
  for (const decl of ir.objects) {
    const id = uid(decl.name)
    nameToId.set(decl.name, id)
    ids.push(id)
  }

  const objects: SceneObject[] = []

  for (let i = 0; i < ir.objects.length; i++) {
    const decl = ir.objects[i]
    const id = ids[i]
    const ref = { lineStart: decl.lineStart, lineEnd: decl.lineEnd }

    // Resolve parent
    let parentId: string | undefined
    if (decl.parent) {
      const pid = nameToId.get(decl.parent)
      if (!pid) {
        diagnostics.push({
          severity: 'error',
          message: `Parent "${decl.parent}" not found.`,
          sourceRef: ref,
        })
      } else {
        parentId = pid
      }
    }

    const position: Vec3 = decl.pos
      ? { x: decl.pos[0], y: decl.pos[1], z: decl.pos[2] }
      : { x: 0, y: 0, z: 0 }

    if (!decl.pos) {
      diagnostics.push({
        severity: 'warning',
        message: `Object "${decl.name}" has no position; defaulting to (0,0,0).`,
        sourceRef: ref,
      })
    }

    let size: Size3
    if (!decl.size) {
      size = { ...DEFAULT_SIZE }
      diagnostics.push({
        severity: 'warning',
        message: `Object "${decl.name}" has no size; defaulting to 1×1×1.`,
        sourceRef: ref,
      })
    } else if (decl.size.length === 2) {
      // 2 values → flat plane (height = 0)
      size = { width: decl.size[0], depth: decl.size[1], height: 0 }
    } else {
      size = { width: decl.size[0], depth: decl.size[1], height: decl.size[2] }
    }

    const obj: SceneObject = {
      id,
      name: decl.name,
      position,
      size,
      style: decl.style ?? 'solid',
      sourceRef: ref,
      ...(parentId ? { parentId } : {}),
    }
    objects.push(obj)
  }

  return {
    version: '1.0',
    units: ir.units ?? 'grid',
    camera: { scale: 40, offsetX: 0, offsetY: 0 },
    objects,
  }
}
