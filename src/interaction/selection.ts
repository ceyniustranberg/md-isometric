/**
 * Hit-test: find the topmost object whose SVG <g> element is under the mouse.
 * We rely on SVG pointer events; the SVGGElement has data-id set.
 */
export function getObjectIdFromEvent(e: MouseEvent): string | null {
  let el: Element | null = e.target as Element
  while (el && el.tagName !== 'svg') {
    if (el.getAttribute('data-id')) return el.getAttribute('data-id')
    el = el.parentElement
  }
  return null
}
