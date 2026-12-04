import { describe, expect, it } from 'vitest'

import type { RadarCalibration, RawExtractedCallout } from './ExtractedCallout'
import { toMapAreas } from './toMapAreas'

const mirage: RadarCalibration = {
  posX: -3230,
  posY: 1713,
  scale: 5,
  radarSize: 1024,
}

const bombsiteA: RawExtractedCallout = {
  name: 'Bombsite A',
  polygon: [
    [-3000, 1500],
    [-2500, 1500],
    [-2500, 1000],
    [-3000, 1000],
  ],
}

const aSite: RawExtractedCallout = {
  name: 'A Site',
  polygon: [
    [-2000, 500],
    [-1700, 500],
    [-1700, 200],
    [-2000, 200],
  ],
}

function createCallout(name: string, offset = 0): RawExtractedCallout {
  return {
    name,
    polygon: [
      [-3000 + offset, 1500],
      [-2500 + offset, 1500],
      [-2500 + offset, 1000],
      [-3000 + offset, 1000],
    ],
  }
}

describe('toMapAreas', () => {
  it('erzeugt normalisierte MapAreas in Eingabereihenfolge', () => {
    const areas = toMapAreas([bombsiteA, aSite], mirage)

    expect(areas.map((area) => area.id)).toEqual(['bombsite-a', 'a-site'])
    expect(areas.map((area) => area.name)).toEqual(['Bombsite A', 'A Site'])

    for (const area of areas) {
      for (const point of area.points) {
        expect(point.x).toBeGreaterThanOrEqual(0)
        expect(point.x).toBeLessThanOrEqual(1)
        expect(point.y).toBeGreaterThanOrEqual(0)
        expect(point.y).toBeLessThanOrEqual(1)
      }
    }
  })

  it('überspringt ungültige und vollständig außerhalb liegende Polygone', () => {
    const invalid = createCallout('Zu kurz')
    invalid.polygon = [
      [-3000, 1500],
      [-2500, 1500],
    ]

    const outside = createCallout('Außerhalb')
    outside.polygon = [
      [-10000, 5000],
      [-9000, 5000],
      [-9000, 4000],
    ]

    const areas = toMapAreas([bombsiteA, invalid, outside], mirage)

    expect(areas.map((area) => area.id)).toEqual(['bombsite-a'])
  })

  it('beschneidet teilweise außerhalb liegende Polygone', () => {
    const partial = createCallout('Teilweise')
    partial.polygon = [
      [-4000, 2000],
      [-2000, 2000],
      [-2000, 1000],
      [-4000, 1000],
    ]

    const [area] = toMapAreas([partial], mirage)

    expect(area).toBeDefined()
    expect(area!.points.length).toBeGreaterThanOrEqual(3)
    expect(area!.points.every(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true)
  })

  it('erzeugt stabile, eindeutige IDs bei Namenskonflikten', () => {
    const callouts = [
      createCallout('Bombsite A'),
      createCallout('A-2', 100),
      createCallout('Bombsite A', 200),
    ]

    const first = toMapAreas(callouts, mirage).map((area) => area.id)
    const second = toMapAreas(callouts, mirage).map((area) => area.id)

    expect(first).toEqual(['bombsite-a', 'a-2', 'bombsite-a-2'])
    expect(second).toEqual(first)
  })

  it('vergibt auch bei vorhandenen Suffixen eindeutige IDs', () => {
    const areas = toMapAreas(
      [createCallout('A'), createCallout('A-2', 50), createCallout('A', 100)],
      mirage,
    )

    expect(areas.map((area) => area.id)).toEqual(['a', 'a-2', 'a-3'])
  })

  it('normalisiert Umlaute und leere Namen', () => {
    const areas = toMapAreas([createCallout('Über'), createCallout('')], mirage)

    expect(areas.map((area) => area.id)).toEqual(['uber', 'callout'])
    expect(areas.map((area) => area.name)).toEqual(['Über', 'Callout'])
  })

  it('unterstützt Radar-Koordinaten', () => {
    const [area] = toMapAreas(
      [
        {
          name: 'Radar',
          polygon: [
            [100, 100],
            [200, 100],
            [200, 200],
            [100, 200],
          ],
        },
      ],
      mirage,
      { coordinateSpace: 'radar' },
    )

    expect(area).toBeDefined()
    expect(area!.points[0]?.x).toBeCloseTo(100 / 1024, 10)
    expect(area!.points[0]?.y).toBeCloseTo(100 / 1024, 10)
  })

  it('behält die Prioritätsreihenfolge bei', () => {
    const areas = toMapAreas(
      [createCallout('Erster'), createCallout('Zweiter', 50), createCallout('Dritter', 100)],
      mirage,
    )

    expect(areas.map((area) => area.name)).toEqual(['Erster', 'Zweiter', 'Dritter'])
  })
})
