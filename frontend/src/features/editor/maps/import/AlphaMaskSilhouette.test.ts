import { describe, expect, it } from 'vitest'
import { PNG } from 'pngjs'

import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import { Position } from '../../domain/value-objects/Position'
import {
  createAlphaMask,
  extractAlphaSilhouette,
  isPointInsideSilhouette,
  validateSilhouette,
} from './AlphaMaskSilhouette'

function pngWithMask(
  width: number,
  height: number,
  opaque: (x: number, y: number) => boolean,
): Buffer {
  const png = new PNG({ width, height })

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const alpha = opaque(x, y) ? 255 : 0

      png.data[index] = 100
      png.data[index + 1] = 100
      png.data[index + 2] = 100
      png.data[index + 3] = alpha
    }
  }

  return PNG.sync.write(png)
}

function squareSilhouette(min: number, max: number): MapSilhouette {
  return {
    polygons: [
      {
        exterior: [
          new Position(min, min),
          new Position(max, min),
          new Position(max, max),
          new Position(min, max),
        ],
        holes: [],
      },
    ],
  }
}

describe('AlphaMaskSilhouette', () => {
  it('liest die Alpha-Maske aus einem PNG', () => {
    const mask = createAlphaMask(pngWithMask(4, 4, (x, y) => x >= 1 && x <= 2 && y >= 1 && y <= 2))

    expect(mask.width).toBe(4)
    expect(mask.height).toBe(4)
    expect(mask.values.filter(Boolean)).toHaveLength(4)
    expect(mask.values[0]).toBe(false)
    expect(mask.values[1 * 4 + 1]).toBe(true)
  })

  it('validiert eine SVG-Silhouette gegen die Alpha-Maske', () => {
    const mask = createAlphaMask(
      pngWithMask(16, 16, (x, y) => x >= 4 && x < 12 && y >= 4 && y < 12),
    )
    const validation = validateSilhouette(squareSilhouette(0.25, 0.75), mask, 1)

    expect(validation.iou).toBeGreaterThan(0.95)
    expect(validation.precision).toBeGreaterThan(0.95)
    expect(validation.recall).toBeGreaterThan(0.95)
  })

  it('erkennt eine unpassende Silhouette', () => {
    const mask = createAlphaMask(
      pngWithMask(16, 16, (x, y) => x >= 4 && x < 12 && y >= 4 && y < 12),
    )
    const validation = validateSilhouette(squareSilhouette(0.6, 0.9), mask, 1)

    expect(validation.iou).toBeLessThan(0.5)
  })

  it('extrahiert eine Silhouette als Alpha-Fallback', () => {
    const mask = createAlphaMask(
      pngWithMask(32, 32, (x, y) => x >= 4 && x < 28 && y >= 4 && y < 28),
    )
    const silhouette = extractAlphaSilhouette(mask)

    expect(silhouette.polygons.length).toBeGreaterThan(0)

    for (const polygon of silhouette.polygons) {
      for (const point of polygon.exterior) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThanOrEqual(1)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThanOrEqual(1)
      }
    }

    expect(validateSilhouette(silhouette, mask, 1).iou).toBeGreaterThan(0.9)
  })

  it('füllt innere Löcher bei der äußeren Alpha-Silhouette', () => {
    const mask = createAlphaMask(
      pngWithMask(20, 20, (x, y) => {
        const outer = x >= 2 && x < 18 && y >= 2 && y < 18
        const hole = x >= 7 && x < 13 && y >= 7 && y < 13

        return outer && !hole
      }),
    )
    const silhouette = extractAlphaSilhouette(mask)

    expect(isPointInsideSilhouette([0.5, 0.5], silhouette)).toBe(true)
    expect(isPointInsideSilhouette([0.2, 0.2], silhouette)).toBe(true)
  })

  it('lehnt eine vollständig transparente Maske ab', () => {
    expect(() => extractAlphaSilhouette(createAlphaMask(pngWithMask(4, 4, () => false)))).toThrow(
      RangeError,
    )
  })
})
