import { describe, expect, it } from 'vitest'

import { MapArea } from '../entities/mapArea/MapArea'
import { Position } from '../valueObjects/Position'
import { MapAreaDistanceService } from './MapAreaDistanceService'

function square(id: string, x: number, y: number, size: number): MapArea {
  return new MapArea(id, id, [
    {
      exterior: [
        new Position(x, y),
        new Position(x + size, y),
        new Position(x + size, y + size),
        new Position(x, y + size),
      ],
      holes: [],
    },
  ])
}

describe('MapAreaDistanceService', () => {
  const service = new MapAreaDistanceService()

  it('berechnet den Abstand zu einer Polygonkante', () => {
    const area = square('a', 0, 0, 0.2)

    expect(service.distanceToArea(new Position(-0.1, 0.1), area)).toBeCloseTo(0.1)
  })

  it('berechnet den Abstand zu einem Eckpunkt', () => {
    const area = square('a', 0, 0, 0.2)

    expect(service.distanceToArea(new Position(0.3, 0.3), area)).toBeCloseTo(Math.hypot(0.1, 0.1))
  })

  it('gibt bei einem Punkt auf der Kante 0 zurück', () => {
    const area = square('a', 0, 0, 0.2)

    expect(service.distanceToArea(new Position(0, 0.1), area)).toBeCloseTo(0)
  })

  it('berücksichtigt mehrere Polygonteile', () => {
    const area = new MapArea('multi', 'Multi', [
      square('a', 0, 0, 0.2).polygons[0]!,
      square('b', 0.5, 0.5, 0.2).polygons[0]!,
    ])

    expect(service.distanceToArea(new Position(0.45, 0.6), area)).toBeCloseTo(0.05)
  })

  it('berücksichtigt innere Löcher', () => {
    const area = new MapArea('hole', 'Hole', [
      {
        exterior: [
          new Position(0, 0),
          new Position(0.6, 0),
          new Position(0.6, 0.6),
          new Position(0, 0.6),
        ],
        holes: [
          [
            new Position(0.2, 0.2),
            new Position(0.4, 0.2),
            new Position(0.4, 0.4),
            new Position(0.2, 0.4),
          ],
        ],
      },
    ])

    expect(service.distanceToArea(new Position(0.3, 0.3), area)).toBeCloseTo(0.1)
  })
})
