import type { Scene } from '../types.js'

export function exportSceneJson(scene: Scene): string {
  return JSON.stringify(scene, null, 2)
}
