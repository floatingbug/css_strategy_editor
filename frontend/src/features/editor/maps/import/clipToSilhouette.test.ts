import { describe, expect, it } from 'vitest'

import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import type { Polygon } from '../../domain/value-objects/Polygon'
import { Position } from '../../domain/value-objects/Position'
import { isPointInsideSilhouette } from './AlphaMaskSilhouette'
import { intersectWithSilhouette } from './clipToSilhouette'

function position(x: number, y: number): Position {
  return new Position(x, y)
}

function polygon(points: readonly (readonly [number, number])[]): Polygon {
  return {
    exterior: points.map(([x, y]) => position(x, y)),
    holes: [],
  }
}

function square(x: number, y: number, size: number): Polygon {
  return polygon([
    [x, y],
    [x + size, y],
    [x + size, y + size],
    [x, y + size],
  ])
}

function silhouette(...polygons: Polygon[]): MapSilhouette {
  return { polygons }
}

function areaOf(polygon: Polygon): number {
  let sum = 0

  for (let index = 0; index < polygon.exterior.length; index += 1) {
    const current = polygon.exterior[index]!
    const next = polygon.exterior[(index + 1) % polygon.exterior.length]!

    sum += current.x * next.y - next.x * current.y
  }

  return Math.abs(sum / 2)
}

describe('intersectWithSilhouette', () => {
  it('behält ein Polygon vollständig innerhalb der Silhouette', () => {
    const subject = square(0.2, 0.2, 0.2)
    const result = intersectWithSilhouette(subject, silhouette(square(0, 0, 1)))

    expect(result).toHaveLength(1)
    expect(areaOf(result[0]!)).toBeCloseTo(areaOf(subject), 8)
  })

  it('verwirft ein Polygon vollständig außerhalb der Silhouette', () => {
    const result = intersectWithSilhouette(square(0.8, 0.8, 0.1), silhouette(square(0, 0, 0.2)))

    expect(result).toEqual([])
  })

  it('entfernt nur den außerhalb liegenden Teil', () => {
    const subject = square(0.1, 0.1, 0.5)
    const clip = square(0.3, 0.3, 0.5)
    const result = intersectWithSilhouette(subject, silhouette(clip))

    expect(result).toHaveLength(1)
    expect(areaOf(result[0]!)).toBeCloseTo(0.09, 8)

    for (const point of result[0]!.exterior) {
      expect(isPointInsideSilhouette([point.x, point.y], silhouette(clip))).toBe(true)
    }
  })

  it('unterstützt konkave Polygone', () => {
    const subject = polygon([
      [0, 0],
      [0.6, 0],
      [0.6, 0.3],
      [0.3, 0.3],
      [0.3, 0.6],
      [0, 0.6],
    ])
    const result = intersectWithSilhouette(subject, silhouette(square(0, 0, 1)))

    expect(result).toHaveLength(1)
    expect(result[0]!.exterior.length).toBeGreaterThanOrEqual(6)
    expect(areaOf(result[0]!)).toBeCloseTo(areaOf(subject), 8)
  })

  it('liefert mehrere getrennte Ergebnis-Polygone', () => {
    const result = intersectWithSilhouette(
      square(0, 0, 1),
      silhouette(square(0.1, 0.1, 0.1), square(0.6, 0.6, 0.1)),
    )

    expect(result).toHaveLength(2)
    expect(areaOf(result[0]!)).toBeCloseTo(0.01, 8)
    expect(areaOf(result[1]!)).toBeCloseTo(0.01, 8)
  })

  it('berücksichtigt innere Löcher der Silhouette', () => {
    const clip: Polygon = {
      exterior: square(0, 0, 1).exterior,
      holes: [square(0.4, 0.4, 0.2).exterior],
    }
    const result = intersectWithSilhouette(square(0, 0, 1), silhouette(clip))

    expect(result).toHaveLength(1)
    expect(result[0]!.holes.length).toBeGreaterThan(0)

    const asSilhouette = { polygons: result }

    expect(isPointInsideSilhouette([0.5, 0.5], asSilhouette)).toBe(false)
    expect(isPointInsideSilhouette([0.1, 0.1], asSilhouette)).toBe(true)
  })

  it('lehnt nicht-finite Koordinaten ab', () => {
    const invalid = polygon([
      [0, 0],
      [1, 0],
      [Number.NaN, 1],
    ])

    expect(() => intersectWithSilhouette(invalid, silhouette(square(0, 0, 1)))).toThrow(RangeError)
  })

  it('liefert bei einer leeren Silhouette kein Ergebnis', () => {
    expect(intersectWithSilhouette(square(0, 0, 1), silhouette())).toEqual([])
  })
})
