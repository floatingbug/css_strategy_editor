import { describe, expect, it } from 'vitest'

import { MapArea } from '../entities/mapArea/MapArea'
import type { MapDefinition } from '../models/MapDefinition'
import type { Polygon } from '../valueObjects/Polygon'
import { Position } from '../valueObjects/Position'
import { MapAreaService } from './MapAreaService'

const service = new MapAreaService()

function polygon(
  points: readonly Position[],
  holes: readonly (readonly Position[])[] = [],
): Polygon {
  return { exterior: points, holes }
}

function square(x: number, y: number, size = 0.2): Polygon {
  return polygon([
    new Position(x, y),
    new Position(x + size, y),
    new Position(x + size, y + size),
    new Position(x, y + size),
  ])
}

function area(id: string, name: string, polygons: readonly Polygon[]): MapArea {
  return new MapArea(id, name, polygons)
}

function mapWith(areas: readonly MapArea[], silhouettePolygons = [square(0, 0, 1)]): MapDefinition {
  return {
    id: 'test-map',
    name: 'Test Map',
    imagePath: '/test.png',
    width: 1024,
    height: 1024,
    silhouette: { polygons: silhouettePolygons },
    areas,
  }
}

describe('MapAreaService', () => {
  it('findet eine Position innerhalb eines Polygons', () => {
    const siteA = area('a', 'A-Site', [square(0, 0)])

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([siteA]))).toBe(siteA)
  })

  it('gibt null zurück, wenn die Position außerhalb liegt', () => {
    const siteA = area('a', 'A-Site', [square(0, 0)])

    expect(service.findAreaAtPosition(new Position(0.9, 0.9), mapWith([siteA]))).toBeNull()
  })

  it('gibt null zurück, wenn die Map keine Bereiche hat', () => {
    expect(service.findAreaAtPosition(new Position(0.5, 0.5), mapWith([]))).toBeNull()
  })

  it('ignoriert Polygone mit weniger als drei Punkten', () => {
    const invalid = area('invalid', 'Ungültig', [polygon([new Position(0, 0), new Position(1, 1)])])

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([invalid]))).toBeNull()
  })

  it('ignoriert Polygone mit ungültigen Koordinaten', () => {
    const invalid = area('invalid', 'Ungültig', [
      polygon([new Position(Number.NaN, 0.2), new Position(0.2, 0.2), new Position(0.2, 0)]),
    ])

    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([invalid]))).toBeNull()
  })

  it('findet die passende von mehreren Bereichen', () => {
    const siteA = area('a', 'A-Site', [square(0, 0)])
    const siteB = area('b', 'B-Site', [square(0.5, 0.5)])

    expect(service.findAreaAtPosition(new Position(0.6, 0.6), mapWith([siteA, siteB]))).toBe(siteB)
  })

  it('bevorzugt bei Überschneidungen den ersten Bereich in der Liste', () => {
    const first = area('a', 'A-Site', [square(0, 0, 0.3)])
    const second = area('b', 'B-Site', [square(0.1, 0.1, 0.3)])

    expect(service.findAreaAtPosition(new Position(0.15, 0.15), mapWith([first, second]))).toBe(
      first,
    )
  })

  it('wertet Punkte auf einer Kante als innerhalb', () => {
    const siteA = area('a', 'A-Site', [square(0, 0)])

    expect(service.findAreaAtPosition(new Position(0.2, 0.1), mapWith([siteA]))).toBe(siteA)
  })

  it('findet einen Callout über einen zweiten Polygonteil', () => {
    const multiPart = area('multi', 'Multi', [square(0, 0), square(0.6, 0.6)])

    expect(service.findAreaAtPosition(new Position(0.7, 0.7), mapWith([multiPart]))).toBe(multiPart)
  })

  it('schließt innere Löcher aus', () => {
    const withHole = area('hole', 'Hole', [
      polygon(
        [new Position(0, 0), new Position(0.6, 0), new Position(0.6, 0.6), new Position(0, 0.6)],
        [square(0.2, 0.2, 0.2).exterior],
      ),
    ])

    expect(service.findAreaAtPosition(new Position(0.3, 0.3), mapWith([withHole]))).toBeNull()
    expect(service.findAreaAtPosition(new Position(0.1, 0.1), mapWith([withHole]))).toBe(withHole)
  })

  it('ordnet Punkte außerhalb der Kartensilhouette keinem Callout zu', () => {
    const areaOutside = area('outside', 'Outside', [square(0, 0, 1)])
    const silhouette = square(0, 0, 0.3)

    expect(
      service.findAreaAtPosition(new Position(0.8, 0.8), mapWith([areaOutside], [silhouette])),
    ).toBeNull()
  })
})
