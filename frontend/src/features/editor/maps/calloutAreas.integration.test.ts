import { describe, expect, it } from 'vitest'

import type { MapDefinition } from '../domain/models/MapDefinition'
import { MapAreaService } from '../domain/services/MapAreaService'
import { Position } from '../domain/value-objects/Position'
import { dust2 } from './definitions/dust2'
import { inferno } from './definitions/inferno'
import { mirage } from './definitions/mirage'
import { isPointInsideSilhouette } from './import/AlphaMaskSilhouette'

const service = new MapAreaService()

const maps: Record<string, MapDefinition> = {
  de_mirage: mirage,
  de_dust2: dust2,
  de_inferno: inferno,
}

const expectedCounts: Record<string, { callouts: number; polygons: number }> = {
  de_mirage: { callouts: 23, polygons: 23 },
  de_dust2: { callouts: 43, polygons: 43 },
  de_inferno: { callouts: 46, polygons: 46 },
}

const knownPositions = [
  { mapId: 'de_mirage', calloutId: 'ctspawn', name: 'CTSpawn', x: 0.315047, y: 0.682687 },
  { mapId: 'de_mirage', calloutId: 'bombsitea', name: 'BombsiteA', x: 0.564389, y: 0.745694 },
  { mapId: 'de_mirage', calloutId: 'bombsiteb', name: 'BombsiteB', x: 0.182683, y: 0.293702 },
  { mapId: 'de_mirage', calloutId: 'backalley', name: 'BackAlley', x: 0.519705, y: 0.207467 },
  {
    mapId: 'de_mirage',
    calloutId: 'palaceinterior',
    name: 'PalaceInterior',
    x: 0.7767,
    y: 0.733315,
  },
  { mapId: 'de_dust2', calloutId: 'tspawn', name: 'TSpawn', x: 0.47082, y: 0.914321 },
  { mapId: 'de_dust2', calloutId: 'middle', name: 'Middle', x: 0.458807, y: 0.450417 },
  { mapId: 'de_dust2', calloutId: 'bombsitea', name: 'BombsiteA', x: 0.772239, y: 0.10674 },
  { mapId: 'de_dust2', calloutId: 'bombsiteb', name: 'BombsiteB', x: 0.093395, y: 0.223379 },
  { mapId: 'de_dust2', calloutId: 'ctspawn', name: 'CTSpawn', x: 0.575547, y: 0.21836 },
  { mapId: 'de_inferno', calloutId: 'bridge', name: 'Bridge', x: 0.339405, y: 0.791135 },
  { mapId: 'de_inferno', calloutId: 'middle', name: 'Middle', x: 0.525949, y: 0.658801 },
  { mapId: 'de_inferno', calloutId: 'bombsitea', name: 'BombsiteA', x: 0.798589, y: 0.694914 },
  { mapId: 'de_inferno', calloutId: 'bombsiteb', name: 'BombsiteB', x: 0.485622, y: 0.260646 },
  { mapId: 'de_inferno', calloutId: 'ctspawn', name: 'CTSpawn', x: 0.871029, y: 0.296168 },
] as const

describe.each(Object.entries(maps))('%s', (mapId, map) => {
  it('enthält die erwartete Anzahl Callouts und Polygonteile', () => {
    const expected = expectedCounts[mapId]!

    expect(map.areas).toHaveLength(expected.callouts)
    expect(map.areas.reduce((sum, area) => sum + area.polygons.length, 0)).toBe(expected.polygons)
    expect(map.silhouette.polygons.length).toBeGreaterThan(0)
  })

  it('enthält ausschließlich endliche normalisierte Polygonteile innerhalb der Silhouette', () => {
    for (const area of map.areas) {
      expect(area.id.length).toBeGreaterThan(0)
      expect(area.name.length).toBeGreaterThan(0)

      for (const polygon of area.polygons) {
        expect(polygon.exterior.length).toBeGreaterThanOrEqual(3)

        for (const point of polygon.exterior) {
          expect(Number.isFinite(point.x)).toBe(true)
          expect(Number.isFinite(point.y)).toBe(true)
          expect(point.x).toBeGreaterThanOrEqual(0)
          expect(point.x).toBeLessThanOrEqual(1)
          expect(point.y).toBeGreaterThanOrEqual(0)
          expect(point.y).toBeLessThanOrEqual(1)
          expect(isPointInsideSilhouette([point.x, point.y], map.silhouette)).toBe(true)
        }
      }
    }
  })

  it('ordnet eine Position außerhalb der Silhouette keinem Callout zu', () => {
    expect(service.findAreaAtPosition(new Position(0.001, 0.001), map)).toBeNull()
  })
})

describe.each(knownPositions)('$mapId: $name', ({ mapId, calloutId, name, x, y }) => {
  it('wird durch die geschnittene Geometrie erkannt', () => {
    const area = service.findAreaAtPosition(new Position(x, y), maps[mapId]!)

    expect(area?.id).toBe(calloutId)
    expect(area?.name).toBe(name)
  })
})
