import { describe, expect, it } from 'vitest'

import { extractSvgSilhouette } from './SvgSilhouette'

function svg(path: string, transform?: string): string {
  const transformAttribute = transform ? ` transform="${transform}"` : ''

  return `<svg viewBox="0 0 100 100"><clipPath id="paint-1"><path${transformAttribute} d="${path}"/></clipPath></svg>`
}

describe('extractSvgSilhouette', () => {
  it('extrahiert die äußere Silhouette aus M/L/Z-Subpaths', () => {
    const result = extractSvgSilhouette(svg('M0 0 H100 V100 H0 Z M20 20 L80 20 L80 80 L20 80 Z'))

    expect(result.subpaths).toHaveLength(2)
    expect(result.silhouette.polygons).toHaveLength(1)
    expect(result.silhouette.polygons[0]!.exterior).toHaveLength(4)
    expect(result.silhouette.polygons[0]!.exterior.map((point) => [point.x, point.y])).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
  })

  it('wendet translate-Transformationen an', () => {
    const result = extractSvgSilhouette(svg('M0 0 H10 V10 H0 Z', 'translate(10 20)'))

    expect(result.silhouette.polygons[0]!.exterior.map((point) => [point.x, point.y])).toEqual([
      [0.1, 0.2],
      [0.2, 0.2],
      [0.2, 0.3],
      [0.1, 0.3],
    ])
  })

  it('wendet scale- und matrix-Transformationen an', () => {
    const scaled = extractSvgSilhouette(svg('M0 0 H10 V10 H0 Z', 'scale(2 3)'))

    expect(scaled.silhouette.polygons[0]!.exterior.map((point) => [point.x, point.y])).toEqual([
      [0, 0],
      [0.2, 0],
      [0.2, 0.3],
      [0, 0.3],
    ])

    const matrix = extractSvgSilhouette(svg('M0 0 H10 V10 H0 Z', 'matrix(1 0 0 1 10 20)'))

    expect(matrix.silhouette.polygons[0]!.exterior[0]).toMatchObject({ x: 0.1, y: 0.2 })
  })

  it('unterstützt C/H/V und Kurvensegmentierung', () => {
    const result = extractSvgSilhouette(svg('M0 0 C20 0 80 0 100 0 V100 H0 Z'))

    const exterior = result.silhouette.polygons[0]!.exterior

    expect(exterior.length).toBeGreaterThan(4)
    expect(exterior[exterior.length - 1]).toMatchObject({ x: 0, y: 1 })
  })

  it('unterstützt relative Kommandos', () => {
    const result = extractSvgSilhouette(svg('m10 10 l10 0 v10 h-10 z'))

    expect(result.silhouette.polygons[0]!.exterior.map((point) => [point.x, point.y])).toEqual([
      [0.1, 0.1],
      [0.2, 0.1],
      [0.2, 0.2],
      [0.1, 0.2],
    ])
  })

  it('unterstützt quadratische Kurven', () => {
    const result = extractSvgSilhouette(svg('M0 0 Q50 0 100 0 V100 H0 Z'))

    expect(result.silhouette.polygons[0]!.exterior.length).toBeGreaterThan(4)
  })

  it('wählt den flächengrößten Subpath als äußere Silhouette', () => {
    const result = extractSvgSilhouette(svg('M10 10 H20 V20 H10 Z M0 0 H100 V100 H0 Z'))

    expect(result.silhouette.polygons[0]!.exterior).toHaveLength(4)
    expect(result.silhouette.polygons[0]!.exterior[0]).toMatchObject({ x: 0, y: 0 })
  })

  it('lehnt fehlende paint-1-Pfade ab', () => {
    expect(() => extractSvgSilhouette('<svg viewBox="0 0 100 100"></svg>')).toThrow(RangeError)
  })
})
