import type { IsoBlock } from '../types.js'

/**
 * Scan a Markdown string for the first ```iso ... ``` fenced code block.
 * Returns the block content and source line numbers (1-based).
 */
export function extractIsoBlock(markdown: string): IsoBlock | null {
  const lines = markdown.split('\n')
  let inBlock = false
  let startLine = -1
  const contentLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!inBlock) {
      // Match opening fence: optional leading spaces, then ```iso
      if (/^[ \t]*```[ \t]*iso[ \t]*$/.test(line)) {
        inBlock = true
        startLine = i + 1 // 1-based
        contentLines.length = 0
      }
    } else {
      // Match closing fence
      if (/^[ \t]*```[ \t]*$/.test(line)) {
        return {
          content: contentLines.join('\n'),
          lineStart: startLine,
          lineEnd: i + 1, // 1-based, the closing fence line
        }
      }
      contentLines.push(line)
    }
  }

  return null
}
