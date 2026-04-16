import type { IRScene, IRObjectDecl, Units, ObjectStyle, Diagnostic } from '../types.js'

/**
 * Parse the content of an `iso` fenced block.
 *
 * Grammar:
 *   units <m|cm|grid>
 *
 *   object <name>
 *     pos   <x> <y> <z>
 *     size  <width> <depth> [<height>]   # omitting height or height=0 → flat plane
 *     style <solid|dashed>               # default: solid
 *     parent <name>
 */
export function parseDsl(
  content: string,
  blockLineOffset: number,
  diagnostics: Diagnostic[],
): IRScene {
  const lines = content.split('\n')
  const ir: IRScene = { objects: [] }

  let currentObj: IRObjectDecl | null = null

  const flush = () => {
    if (currentObj) {
      ir.objects.push(currentObj)
      currentObj = null
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const absLine = blockLineOffset + i + 1

    if (trimmed === '' || trimmed.startsWith('#')) continue

    const tokens = trimmed.split(/\s+/).filter(Boolean)
    if (tokens.length === 0) continue

    const kw = tokens[0].toLowerCase()

    // ── units ─────────────────────────────────────────────────────────────────
    if (kw === 'units') {
      const unit = tokens[1]?.toLowerCase()
      if (unit === 'm' || unit === 'cm' || unit === 'grid') {
        ir.units = unit as Units
      } else {
        diagnostics.push({
          severity: 'error',
          message: `Unknown unit "${tokens[1] ?? ''}". Expected m, cm, or grid.`,
          sourceRef: { lineStart: absLine, lineEnd: absLine },
        })
      }
      continue
    }

    // ── object declaration ────────────────────────────────────────────────────
    if (kw === 'object') {
      flush()
      const name = tokens[1]
      if (!name) {
        diagnostics.push({
          severity: 'error',
          message: `"object" requires a name.`,
          sourceRef: { lineStart: absLine, lineEnd: absLine },
        })
        continue
      }
      currentObj = { name, lineStart: absLine, lineEnd: absLine }
      continue
    }

    // ── object properties ─────────────────────────────────────────────────────
    if (!currentObj) {
      diagnostics.push({
        severity: 'warning',
        message: `Property "${kw}" outside of an object declaration, ignoring.`,
        sourceRef: { lineStart: absLine, lineEnd: absLine },
      })
      continue
    }

    currentObj.lineEnd = absLine

    if (kw === 'pos') {
      const nums = parseNumbers(tokens.slice(1), 3, absLine, diagnostics)
      if (nums) currentObj.pos = nums as [number, number, number]
      continue
    }

    if (kw === 'size') {
      // 2 values → width + depth (height implicit 0)
      // 3 values → width + depth + height
      if (tokens.length < 3) {
        diagnostics.push({
          severity: 'error',
          message: `"size" requires at least 2 values (width depth).`,
          sourceRef: { lineStart: absLine, lineEnd: absLine },
        })
        continue
      }
      const count = tokens.length >= 4 ? 3 : 2
      const nums = parseNumbers(tokens.slice(1), count, absLine, diagnostics)
      if (nums) currentObj.size = nums
      continue
    }

    if (kw === 'style') {
      const val = tokens[1]?.toLowerCase()
      if (val === 'solid' || val === 'dashed') {
        currentObj.style = val as ObjectStyle
      } else {
        diagnostics.push({
          severity: 'warning',
          message: `Unknown style "${tokens[1] ?? ''}". Expected solid or dashed.`,
          sourceRef: { lineStart: absLine, lineEnd: absLine },
        })
      }
      continue
    }

    if (kw === 'parent') {
      const parent = tokens[1]
      if (!parent) {
        diagnostics.push({
          severity: 'warning',
          message: 'Missing parent name.',
          sourceRef: { lineStart: absLine, lineEnd: absLine },
        })
      } else {
        currentObj.parent = parent
      }
      continue
    }

    diagnostics.push({
      severity: 'warning',
      message: `Unknown property "${kw}", ignoring.`,
      sourceRef: { lineStart: absLine, lineEnd: absLine },
    })
  }

  flush()
  return ir
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function parseNumbers(
  tokens: string[],
  expected: number,
  absLine: number,
  diagnostics: Diagnostic[],
): number[] | null {
  if (tokens.length < expected) {
    diagnostics.push({
      severity: 'error',
      message: `Expected ${expected} numbers, got ${tokens.length}.`,
      sourceRef: { lineStart: absLine, lineEnd: absLine },
    })
    return null
  }
  const result: number[] = []
  for (let i = 0; i < expected; i++) {
    const n = Number(tokens[i])
    if (isNaN(n)) {
      diagnostics.push({
        severity: 'error',
        message: `"${tokens[i]}" is not a valid number.`,
        sourceRef: { lineStart: absLine, lineEnd: absLine },
      })
      return null
    }
    result.push(n)
  }
  return result
}
