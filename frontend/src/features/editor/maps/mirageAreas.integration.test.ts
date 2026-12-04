import { describe, expect, it } from 'vitest'

import { MapAreaService } from '../domain/services/MapAreaService'
import { Position } from '../domain/value-objects/Position'
import { mirage } from './definitions/mirage'
import { mirageAreas } from './generated/mirageAreas'

const service = new MapAreaService()

const knownPositions = [
  { callout: 'Middle', x: 0.537617, y: 0.480664 },
  { callout: 'BombsiteA', x: 0.562812, y: 0.69082 },
  { callout: 'BombsiteB', x: 0.262578, y: 0.301133 },
  { callout: 'TSpawn', x: 0.875859, y: 0.417929 },
  { callout: 'CTSpawn', x: 0.326513, y: 0.657739 },
] as const

describe('Mirage-Callout-Areale (Integration)', () => {
  it('enthält 23 Areale und ist an die MapDefinition angebunden', () => {
    expect(mirageAreas).toHaveLength(23)
    expect(mirage.areas).toBe(mirageAreas)
    expect(mirage.id).toBe('de_mirage')
    expect(mirage.name).toBe('Mirage')
    expect(mirage.width).toBe(2048)
    expect(mirage.height).toBe(2048)
    expect(mirage.imagePath).toBeTruthy()
  })

  it('enthält ausschließlich gültige normalisierte Polygone', () => {
    for (const area of mirageAreas) {
      expect(area.id.length).toBeGreaterThan(0)
      expect(area.name.length).toBeGreaterThan(0)
      expect(area.points.length).toBeGreaterThanOrEqual(3)

      for (const point of area.points) {
        expect(Number.isFinite(point.x)).toBe(true)
        expect(Number.isFinite(point.y)).toBe(true)
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThanOrEqual(1)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThanOrEqual(1)
      }
    }
  })

  it.each(knownPositions)('ordnet $callout korrekt zu', ({ callout, x, y }) => {
    const area = service.findAreaAtPosition(new Position(x, y), mirage)

    expect(area?.name).toBe(callout)
  })

  it('liefert außerhalb aller Callouts null', () => {
    expect(service.findAreaAtPosition(new Position(0.01, 0.99), mirage)).toBeNull()
  })
})
