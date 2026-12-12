import { describe, expect, it } from 'vitest'

import type { RadarCalibration } from './ExtractedCallout'
import {
  clipPolygonToUnitSquare,
  projectPolygon,
  radarToNormalized,
  worldToNormalized,
} from './RadarProjection'

const mirage: RadarCalibration = {
  posX: -3230,
  posY: 1713,
  scale: 5,
  radarSize: 1024,
}

const dust2: RadarCalibration = {
  posX: -2476,
  posY: 3239,
  scale: 4.4,
  radarSize: 1024,
}

const inferno: RadarCalibration = {
  posX: -2087,
  posY: 3870,
  scale: 4.9,
  radarSize: 1024,
}

describe('worldToNormalized', () => {
  it('projiziert bekannte Mirage-Koordinaten', () => {
    expect(worldToNormalized(0, 0, mirage)).toEqual({
      x: 3230 / 5120,
      y: 1713 / 5120,
    })
  })

  it('bildet den Kalibrierungsursprung auf (0,0) ab', () => {
    expect(worldToNormalized(-3230, 1713, mirage)).toEqual({ x: 0, y: 0 })
  })

  it('dreht die Y-Achse korrekt', () => {
    expect(worldToNormalized(-3230, 1713 - 5120, mirage)).toEqual({ x: 0, y: 1 })
    expect(worldToNormalized(-3230, 1713 + 5120, mirage)).toEqual({ x: 0, y: -1 })
  })

  it('lässt v mit steigendem Welt-Y sinken', () => {
    const low = worldToNormalized(0, 0, mirage)
    const high = worldToNormalized(0, 1000, mirage)

    expect(high.y).toBeLessThan(low.y)
  })

  it('projiziert Dust2 und Inferno mit ihrer Kalibrierung', () => {
    expect(worldToNormalized(-2476, 3239, dust2)).toEqual({ x: 0, y: 0 })
    expect(worldToNormalized(0, 0, dust2).x).toBeCloseTo(2476 / 4505.6, 10)
    expect(worldToNormalized(0, 0, dust2).y).toBeCloseTo(3239 / 4505.6, 10)

    expect(worldToNormalized(-2087, 3870, inferno)).toEqual({ x: 0, y: 0 })
    expect(worldToNormalized(0, 0, inferno).x).toBeCloseTo(2087 / 5017.6, 10)
    expect(worldToNormalized(0, 0, inferno).y).toBeCloseTo(3870 / 5017.6, 10)
  })
})

describe('radarToNormalized', () => {
  it('teilt ausschließlich durch radarSize', () => {
    expect(radarToNormalized(512, 256, mirage)).toEqual({ x: 0.5, y: 0.25 })
    expect(radarToNormalized(1024, 1024, mirage)).toEqual({ x: 1, y: 1 })
  })
})

describe('clipPolygonToUnitSquare', () => {
  it('lässt vollständig innenliegende Polygone unverändert', () => {
    const polygon = [
      { x: 0.1, y: 0.1 },
      { x: 0.4, y: 0.1 },
      { x: 0.4, y: 0.4 },
      { x: 0.1, y: 0.4 },
    ]

    expect(clipPolygonToUnitSquare(polygon)).toEqual(polygon)
  })

  it('schneidet teilweise außenliegende Polygone korrekt ab', () => {
    const clipped = clipPolygonToUnitSquare([
      { x: -0.5, y: 0 },
      { x: 0.5, y: 0 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ])

    expect(clipped).toEqual([
      { x: 0, y: 0 },
      { x: 0.5, y: 0 },
      { x: 0.5, y: 0.5 },
      { x: 0, y: 0.5 },
    ])
  })

  it('verwirft vollständig außenliegende Polygone', () => {
    expect(
      clipPolygonToUnitSquare([
        { x: -1, y: -1 },
        { x: -0.5, y: -1 },
        { x: -0.5, y: -0.5 },
      ]),
    ).toEqual([])
  })

  it('verwirft Polygone mit weniger als drei Punkten', () => {
    expect(
      clipPolygonToUnitSquare([
        { x: 0.1, y: 0.1 },
        { x: 0.2, y: 0.2 },
      ]),
    ).toEqual([])
  })
})

describe('projectPolygon', () => {
  it('projiziert und beschneidet Weltpolygone', () => {
    const clipped = projectPolygon(
      [
        [-4000, 2000],
        [-2000, 2000],
        [-2000, 1000],
        [-4000, 1000],
      ],
      mirage,
    )

    expect(clipped.length).toBeGreaterThanOrEqual(3)
    expect(clipped.every(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true)
  })

  it('verwirft vollständig außerhalb liegende Polygone', () => {
    expect(
      projectPolygon(
        [
          [-10000, 5000],
          [-9000, 5000],
          [-9000, 4000],
        ],
        mirage,
      ),
    ).toEqual([])
  })

  it('verwirft ungültige Polygone', () => {
    expect(projectPolygon([], mirage)).toEqual([])
    expect(
      projectPolygon(
        [
          [-3000, 1500],
          [-2500, 1500],
        ],
        mirage,
      ),
    ).toEqual([])
    expect(
      projectPolygon(
        [
          [Number.NaN, 1500],
          [-2500, 1500],
          [-2500, 1000],
        ],
        mirage,
      ),
    ).toEqual([])
  })

  it('verwirft Polygone ohne Fläche', () => {
    expect(
      projectPolygon(
        [
          [-3000, 1500],
          [-3000, 1500],
          [-3000, 1500],
        ],
        mirage,
      ),
    ).toEqual([])
  })

  it('unterstützt Radar-Koordinaten', () => {
    expect(
      projectPolygon(
        [
          [100, 100],
          [200, 100],
          [200, 200],
          [100, 200],
        ],
        mirage,
        'radar',
      )[0],
    ).toEqual({ x: 100 / 1024, y: 100 / 1024 })
  })
})
