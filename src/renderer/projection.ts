/**
 * Isometric projection utilities.
 *
 * We use a standard "military" isometric projection:
 *   - World X  →  right-down  (east)
 *   - World Y  →  left-down   (south / depth)
 *   - World Z  →  straight-up (height)
 *
 * Screen coordinates:
 *   sx = (x - y) * cos(30°) * scale  = (x - y) * 0.866 * scale
 *   sy = (x + y) * sin(30°) * scale - z * scale
 *      = (x + y) * 0.5 * scale - z * scale
 */

import type { Vec3 } from '../types.js'

const COS30 = Math.cos(Math.PI / 6)  // ≈ 0.866
const SIN30 = Math.sin(Math.PI / 6)  // = 0.5

export interface ScreenPoint {
  sx: number
  sy: number
}

/**
 * Project a 3-D world point to 2-D screen coordinates.
 * `scale` is the pixels-per-unit factor.
 * `offsetX/Y` shift the origin on screen.
 */
export function worldToScreen(
  p: Vec3,
  scale: number,
  offsetX = 0,
  offsetY = 0,
): ScreenPoint {
  return {
    sx: (p.x - p.y) * COS30 * scale + offsetX,
    sy: ((p.x + p.y) * SIN30 - p.z) * scale + offsetY,
  }
}

/**
 * Inverse: unproject a screen point to world coordinates, fixing z=0
 * (top-down XY plane drag).
 */
export function screenToWorldXY(
  sx: number,
  sy: number,
  scale: number,
  offsetX = 0,
  offsetY = 0,
): { x: number; y: number } {
  const lx = (sx - offsetX) / scale
  const ly = (sy - offsetY) / scale
  // lx = (x - y) * COS30
  // ly = (x + y) * SIN30
  // x - y = lx / COS30
  // x + y = ly / SIN30
  const xmy = lx / COS30
  const xpy = ly / SIN30
  return {
    x: (xmy + xpy) / 2,
    y: (xpy - xmy) / 2,
  }
}

/**
 * Compute the sort key for painter's algorithm (back-to-front).
 * Objects with smaller (x+y) and smaller z should be drawn first.
 */
export function paintOrder(x: number, y: number, z: number): number {
  return x + y - z * 0.001
}
