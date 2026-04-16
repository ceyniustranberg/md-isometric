/**
 * Snap a value to the nearest grid multiple.
 */
export function snap(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize
}

export function snapVec(x: number, y: number, gridSize: number): { x: number; y: number } {
  return { x: snap(x, gridSize), y: snap(y, gridSize) }
}
