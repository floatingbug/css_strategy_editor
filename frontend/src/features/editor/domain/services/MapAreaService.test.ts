import { describe, expect, it } from 'vitest'

import { MapArea } from '../entities/MapArea'
import type { MapDefinition } from '../models/MapDefinition'
import { Position } from '../value-objects/Position'
import { MapAreaService } from './MapAreaService'

const service = new MapAreaService()

function area(id: string, name: string, points: readonly Position[]): MapArea {
  return new MapArea(id, name, points)
}

function square(id: string, name: string, x: number, y: number, size = 0.2): MapArea {
  return area(id, name, [
    new Position(x, y),
    new Position(x + size, y),
    new Position(x + size, y + size),
    new Position(x, y + size),
  ])
}

function mapWith(areas: readonly MapArea[]): MapDefinition {
  return {
    id: 'test-map',
    name: 'Test Map',
    imagePath: '/test.png',
    width: 1024,
    height: 1024,
    areas,
  }
}

describe('MapAreaService', () => {
  it('findet eine Position innerhalb eines Polygons', () => {
    const siteA = square('a', 'A-Site', 0, 0)

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([siteA]))).toBe(siteA)
  })

  it('gibt null zurück, wenn die Position außerhalb liegt', () => {
    const siteA = square('a', 'A-Site', 0, 0)

    expect(service.findAreaAtPosition(new Position(0.9, 0.9), mapWith([siteA]))).toBeNull()
  })

  it('gibt null zurück, wenn die Map keine Bereiche hat', () => {
    expect(service.findAreaAtPosition(new Position(0.5, 0.5), mapWith([]))).toBeNull()
  })

  it('ignoriert Polygone mit weniger als drei Punkten', () => {
    const invalid = area('invalid', 'Ungültig', [new Position(0, 0), new Position(1, 1)])

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([invalid]))).toBeNull()
  })

  it('ignoriert Polygone mit ungültigen Koordinaten', () => {
    const invalid = area('invalid', 'Ungültig', [
      new Position(0, 0),
      new Position(Number.NaN, 0.2),
      new Position(0.2, 0.2),
    ])

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([invalid]))).toBeNull()
  })

  it('findet die passende von mehreren Bereichen', () => {
    const siteA = square('a', 'A-Site', 0, 0)
    const siteB = square('b', 'B-Site', 0.5, 0.5)

    expect(service.findAreaAtPosition(new Position(0.6, 0.6), mapWith([siteA, siteB]))).toBe(siteB)
  })

  it('bevorzugt bei Überschneidungen den ersten Bereich in der Liste', () => {
    const first = square('a', 'A-Site', 0, 0, 0.3)
    const second = square('b', 'B-Site', 0.1, 0.1, 0.3)

    expect(service.findAreaAtPosition(new Position(0.15, 0.15), mapWith([first, second]))).toBe(
      first,
    )
  })

  it('wertet Punkte auf einer Kante als innerhalb', () => {
    const siteA = square('a', 'A-Site', 0, 0)

    expect(service.findAreaAtPosition(new Position(0.2, 0.1), mapWith([siteA]))).toBe(siteA)
  })
})
