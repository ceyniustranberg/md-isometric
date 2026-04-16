import { describe, it, expect } from 'vitest'
import { extractIsoBlock } from '../../src/parser/markdown.js'

describe('extractIsoBlock', () => {
  it('returns null when there is no iso block', () => {
    expect(extractIsoBlock('# Hello\nsome text')).toBeNull()
  })

  it('extracts a simple iso block', () => {
    const md = [
      '# Scene',
      '',
      '```iso',
      'units m',
      '```',
    ].join('\n')
    const result = extractIsoBlock(md)
    expect(result).not.toBeNull()
    expect(result!.content).toBe('units m')
    expect(result!.lineStart).toBe(3)
    expect(result!.lineEnd).toBe(5)
  })

  it('returns the first block when multiple exist', () => {
    const md = [
      '```iso',
      'units grid',
      '```',
      '',
      '```iso',
      'units m',
      '```',
    ].join('\n')
    const result = extractIsoBlock(md)
    expect(result!.content).toBe('units grid')
  })

  it('handles leading spaces before fence', () => {
    const md = '  ```iso\nunits cm\n  ```'
    const result = extractIsoBlock(md)
    expect(result).not.toBeNull()
    expect(result!.content).toBe('units cm')
  })
})

import { describe as describe2, it as it2, expect as expect2 } from 'vitest'
import { replaceIsoBlock } from '../../src/export/markdown.js'
import type { Scene } from '../../src/types.js'

const MINIMAL_SCENE: Scene = {
  version: '1.0', units: 'grid',
  camera: { scale: 40, offsetX: 0, offsetY: 0 },
  objects: [{
    id: 'box_1', name: 'box',
    position: { x: 1, y: 2, z: 0 },
    size: { width: 2, depth: 2, height: 1 },
    style: 'solid',
  }],
}

describe2('replaceIsoBlock', () => {
  it2('replaces an existing iso block', () => {
    const md = '# Scene\n\n```iso\nunits grid\n```\n'
    const result = replaceIsoBlock(md, MINIMAL_SCENE)
    expect2((result.match(/```iso/g) ?? []).length).toBe(1)
    expect2(result).toContain('object box')
  })

  it2('handles CRLF line endings without duplicating', () => {
    const md = '# Scene\r\n\r\n```iso\r\nunits grid\r\n```\r\n'
    const result = replaceIsoBlock(md, MINIMAL_SCENE)
    expect2((result.match(/```iso/g) ?? []).length).toBe(1)
  })

  it2('appends when no iso block exists', () => {
    const md = '# Scene\n\nsome text\n'
    const result = replaceIsoBlock(md, MINIMAL_SCENE)
    expect2((result.match(/```iso/g) ?? []).length).toBe(1)
    expect2(result.startsWith('# Scene')).toBe(true)
  })

  it2('does not duplicate on repeated calls', () => {
    const md = '# Scene\n\n```iso\nunits grid\n```\n'
    const once = replaceIsoBlock(md, MINIMAL_SCENE)
    const twice = replaceIsoBlock(once, MINIMAL_SCENE)
    expect2((twice.match(/```iso/g) ?? []).length).toBe(1)
  })
})
