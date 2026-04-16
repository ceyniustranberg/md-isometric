export function exportSvg(svg: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svg)
}
