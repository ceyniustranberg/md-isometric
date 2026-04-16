import type { ParseResult } from '../types.js'
import { extractIsoBlock } from './markdown.js'
import { parseDsl } from './dsl.js'
import { validate } from './validator.js'

export function parseMarkdown(markdown: string): ParseResult {
  const diagnostics: import('../types.js').Diagnostic[] = []

  const isoBlock = extractIsoBlock(markdown)
  if (!isoBlock) {
    diagnostics.push({
      severity: 'error',
      message: 'No ```iso block found in the document.',
    })
    return { scene: null, diagnostics, isoBlock: null }
  }

  const ir = parseDsl(isoBlock.content, isoBlock.lineStart, diagnostics)
  const scene = validate(ir, diagnostics)

  return { scene, diagnostics, isoBlock }
}

export { extractIsoBlock } from './markdown.js'
export { parseDsl } from './dsl.js'
export { validate } from './validator.js'
