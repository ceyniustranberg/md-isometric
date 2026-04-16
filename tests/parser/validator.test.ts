import { describe, it, expect } from 'vitest'
import { validate } from '../../src/parser/validator.js'
import type { IRScene, Diagnostic } from '../../src/types.js'

describe('validate', () => {
  it('produces a scene with correct units', () => {
    const ir: IRScene = { units: 'm', objects: [] }
    const scene = validate(ir, [])
    expect(scene.units).toBe('m')
    expect(scene.version).toBe('1.0')
  })

  it('defaults units to grid when not set', () => {
    const ir: IRScene = { objects: [] }
    const scene = validate(ir, [])
    expect(scene.units).toBe('grid')
  })

  it('converts an object declaration', () => {
    const ir: IRScene = {
      objects: [{
        name: 'mybox',
        pos: [1, 2, 0], size: [3, 2, 1],
        lineStart: 2, lineEnd: 5,
      }],
    }
    const scene = validate(ir, [])
    expect(scene.objects).toHaveLength(1)
    const obj = scene.objects[0]
    expect(obj.name).toBe('mybox')
    expect(obj.position).toEqual({ x: 1, y: 2, z: 0 })
    expect(obj.size).toEqual({ width: 3, depth: 2, height: 1 })
    expect(obj.style).toBe('solid')
  })

  it('converts 2-value size to height=0 (flat plane)', () => {
    const ir: IRScene = {
      objects: [{ name: 'floor', pos: [0,0,0], size: [4, 3], lineStart: 1, lineEnd: 2 }],
    }
    const scene = validate(ir, [])
    expect(scene.objects[0].size.height).toBe(0)
  })

  it('applies dashed style', () => {
    const ir: IRScene = {
      objects: [{ name: 'room', pos: [0,0,0], size: [4,3,2], style: 'dashed', lineStart: 1, lineEnd: 3 }],
    }
    const scene = validate(ir, [])
    expect(scene.objects[0].style).toBe('dashed')
  })

  it('resolves parent references', () => {
    const ir: IRScene = {
      objects: [
        { name: 'room1', pos: [0,0,0], size: [4,3,2], lineStart: 1, lineEnd: 2 },
        { name: 'table', pos: [1,1,0], size: [1,1,1], parent: 'room1', lineStart: 3, lineEnd: 5 },
      ],
    }
    const scene = validate(ir, [])
    const table = scene.objects.find(o => o.name === 'table')!
    const room  = scene.objects.find(o => o.name === 'room1')!
    expect(table.parentId).toBe(room.id)
  })

  it('reports error for unresolvable parent', () => {
    const ir: IRScene = {
      objects: [{ name: 'box1', pos: [0,0,0], size: [1,1,1], parent: 'ghost', lineStart: 1, lineEnd: 3 }],
    }
    const diags: Diagnostic[] = []
    validate(ir, diags)
    expect(diags.some(d => d.severity === 'error' && d.message.includes('ghost'))).toBe(true)
  })

  it('warns and defaults when pos is missing', () => {
    const ir: IRScene = {
      objects: [{ name: 'box1', size: [1,1,1], lineStart: 1, lineEnd: 2 }],
    }
    const diags: Diagnostic[] = []
    const scene = validate(ir, diags)
    expect(diags.some(d => d.severity === 'warning')).toBe(true)
    expect(scene.objects[0].position).toEqual({ x: 0, y: 0, z: 0 })
  })
})
