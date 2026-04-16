import type { Scene } from '../types.js'
import { screenToWorldXY } from '../renderer/projection.js'
import { snapVec } from './snap.js'

export interface DragState {
  objectId: string
  startScreenX: number
  startScreenY: number
  startWorldX: number
  startWorldY: number
}

export function startDrag(
  scene: Scene,
  objectId: string,
  screenX: number,
  screenY: number,
): DragState {
  const obj = scene.objects.find(o => o.id === objectId)!
  return {
    objectId,
    startScreenX: screenX,
    startScreenY: screenY,
    startWorldX: obj.position.x,
    startWorldY: obj.position.y,
  }
}

export function updateDrag(
  scene: Scene,
  drag: DragState,
  screenX: number,
  screenY: number,
  gridSize: number,
): Scene {
  const { scale, offsetX, offsetY } = scene.camera

  const startWorld = screenToWorldXY(drag.startScreenX, drag.startScreenY, scale, offsetX, offsetY)
  const curWorld  = screenToWorldXY(screenX, screenY, scale, offsetX, offsetY)

  const rawX = drag.startWorldX + (curWorld.x - startWorld.x)
  const rawY = drag.startWorldY + (curWorld.y - startWorld.y)
  const snapped = snapVec(rawX, rawY, gridSize)

  const objects = scene.objects.map(obj => {
    if (obj.id !== drag.objectId) return obj
    return { ...obj, position: { ...obj.position, x: snapped.x, y: snapped.y } }
  })

  return { ...scene, objects }
}
