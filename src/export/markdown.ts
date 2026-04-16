import type { Scene } from '../types.js'

function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/\.?0+$/, '')
}

export function exportIsoBlock(scene: Scene): string {
  const lines: string[] = [`units ${scene.units}`]

  for (const obj of scene.objects) {
    lines.push('')
    lines.push(`object ${obj.name}`)
    lines.push(`  pos ${fmtNum(obj.position.x)} ${fmtNum(obj.position.y)} ${fmtNum(obj.position.z)}`)

    const { width: w, depth: d, height: h } = obj.size
    if (h === 0) {
      lines.push(`  size ${fmtNum(w)} ${fmtNum(d)}`)
    } else {
      lines.push(`  size ${fmtNum(w)} ${fmtNum(d)} ${fmtNum(h)}`)
    }

    if (obj.style !== 'solid') {
      lines.push(`  style ${obj.style}`)
    }

    if (obj.parentId) {
      const parent = scene.objects.find(o => o.id === obj.parentId)
      if (parent) lines.push(`  parent ${parent.name}`)
    }
  }

  return lines.join('\n').trimEnd()
}

const ISO_BLOCK_RE = /^[ \t]*```[ \t]*iso[ \t]*\n[\s\S]*?^[ \t]*```[ \t]*$/m

export function replaceIsoBlock(markdown: string, scene: Scene): string {
  const isoContent = exportIsoBlock(scene)
  const fenced = '```iso\n' + isoContent + '\n```'

  // Normalise CRLF → LF so the regex works regardless of line endings
  const normalised = markdown.replace(/\r\n/g, '\n')

  if (ISO_BLOCK_RE.test(normalised)) {
    return normalised.replace(ISO_BLOCK_RE, fenced)
  }

  // No existing block — append
  return normalised.trimEnd() + '\n\n' + fenced + '\n'
}
