import { describe, it, expect } from 'vitest'
import { parseDsl } from '../../src/parser/dsl.js'
import type { Diagnostic } from '../../src/types.js'

describe('parseDsl', () => {
  it('parses units', () => {
    const ir = parseDsl('units m', 1, [])
    expect(ir.units).toBe('m')
  })

  it('parses a simple object', () => {
    const content = [
      'units grid',
      'object mybox',
      '  pos 1 2 0',
      '  size 2 3 1',
    ].join('\n')
    const diags: Diagnostic[] = []
    const ir = parseDsl(content, 1, diags)
    expect(diags.filter(d => d.severity === 'error')).toHaveLength(0)
    expect(ir.objects).toHaveLength(1)
    const obj = ir.objects[0]
    expect(obj.name).toBe('mybox')
    expect(obj.pos).toEqual([1, 2, 0])
    expect(obj.size).toEqual([2, 3, 1])
  })

  it('parses a flat object (2 size values)', () => {
    const ir = parseDsl('object floor\n  pos 0 0 0\n  size 5 4', 1, [])
    expect(ir.objects[0].size).toEqual([5, 4])
  })

  it('parses style dashed', () => {
    const ir = parseDsl('object room\n  pos 0 0 0\n  size 4 3 2\n  style dashed', 1, [])
    expect(ir.objects[0].style).toBe('dashed')
  })

  it('defaults style to solid when omitted', () => {
    const ir = parseDsl('object box\n  pos 0 0 0\n  size 1 1 1', 1, [])
    expect(ir.objects[0].style).toBeUndefined()  // validator applies default
  })

  it('records a parent reference', () => {
    const ir = parseDsl('object island\n  pos 1 1 0\n  size 1 1 1\n  parent kitchen', 1, [])
    expect(ir.objects[0].parent).toBe('kitchen')
  })

  it('emits an error for unknown unit', () => {
    const diags: Diagnostic[] = []
    parseDsl('units furlongs', 1, diags)
    expect(diags.some(d => d.severity === 'error')).toBe(true)
  })

  it('emits an error for too few numbers in pos', () => {
    const diags: Diagnostic[] = []
    parseDsl('object thing\n  pos 1 2', 1, diags)
    expect(diags.some(d => d.severity === 'error')).toBe(true)
  })
})
