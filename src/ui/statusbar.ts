import type { Diagnostic, Scene } from '../types.js'

export function buildStatusBar(container: HTMLElement): {
  update: (scene: Scene | null, diagnostics: Diagnostic[]) => void
} {
  container.innerHTML = ''
  container.className = 'statusbar'

  const info = document.createElement('span')
  info.className = 'statusbar-info'

  const errors = document.createElement('span')
  errors.className = 'statusbar-errors'

  container.appendChild(info)
  container.appendChild(errors)

  function update(scene: Scene | null, diagnostics: Diagnostic[]): void {
    if (scene) {
      info.textContent = `${scene.objects.length} objects · units: ${scene.units}`
    } else {
      info.textContent = 'No scene'
    }
    const errCount = diagnostics.filter(d => d.severity === 'error').length
    const warnCount = diagnostics.filter(d => d.severity === 'warning').length
    if (errCount > 0) {
      errors.textContent = `${errCount} error${errCount > 1 ? 's' : ''}, ${warnCount} warning${warnCount !== 1 ? 's' : ''}`
      errors.className = 'statusbar-errors has-errors'
    } else if (warnCount > 0) {
      errors.textContent = `${warnCount} warning${warnCount !== 1 ? 's' : ''}`
      errors.className = 'statusbar-errors has-warnings'
    } else {
      errors.textContent = 'OK'
      errors.className = 'statusbar-errors ok'
    }
  }

  return { update }
}
