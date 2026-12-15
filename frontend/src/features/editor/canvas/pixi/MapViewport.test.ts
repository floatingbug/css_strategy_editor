import { describe, expect, it } from 'vitest'

import { MapViewport } from './MapViewport'

describe('MapViewport', () => {
  it('füllt eine quadratische Map in einen quadratischen Container vollständig aus', () => {
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    expect(viewport.scale).toBeCloseTo(1000 / 2048)
    expect(viewport.displayWidth).toBeCloseTo(1000)
    expect(viewport.displayHeight).toBeCloseTo(1000)
    expect(viewport.offsetX).toBeCloseTo(0)
    expect(viewport.offsetY).toBeCloseTo(0)
  })

  it('zentriert eine quadratische Map in einem 16:9-Container horizontal', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    expect(viewport.scale).toBeCloseTo(900 / 2048)
    expect(viewport.displayWidth).toBeCloseTo(900)
    expect(viewport.displayHeight).toBeCloseTo(900)
    expect(viewport.offsetX).toBeCloseTo(350)
    expect(viewport.offsetY).toBeCloseTo(0)
  })

  it('zentriert eine Querformat-Map in einem quadratischen Container vertikal', () => {
    const viewport = new MapViewport(1000, 1000, 2000, 1000)

    expect(viewport.scale).toBeCloseTo(0.5)
    expect(viewport.displayWidth).toBeCloseTo(1000)
    expect(viewport.displayHeight).toBeCloseTo(500)
    expect(viewport.offsetX).toBeCloseTo(0)
    expect(viewport.offsetY).toBeCloseTo(250)
  })

  it('zentriert eine Hochformat-Map in einem quadratischen Container horizontal', () => {
    const viewport = new MapViewport(1000, 1000, 1000, 2000)

    expect(viewport.scale).toBeCloseTo(0.5)
    expect(viewport.displayWidth).toBeCloseTo(500)
    expect(viewport.displayHeight).toBeCloseTo(1000)
    expect(viewport.offsetX).toBeCloseTo(250)
    expect(viewport.offsetY).toBeCloseTo(0)
  })

  it('rechnet die linke obere Ecke korrekt um', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    expect(viewport.normalizedToScreen({ x: 0, y: 0 })).toEqual({ x: 350, y: 0 })
  })

  it('rechnet die rechte untere Ecke korrekt um', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    expect(viewport.normalizedToScreen({ x: 1, y: 1 })).toEqual({ x: 1250, y: 900 })
  })

  it('rechnet eine mittige Position korrekt um', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    expect(viewport.normalizedToScreen({ x: 0.5, y: 0.5 })).toEqual({ x: 800, y: 450 })
  })

  it('rechnet zwischen normalisierten und Screen-Koordinaten hin und zurück', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const normalized = { x: 0.25, y: 0.75 }

    const screen = viewport.normalizedToScreen(normalized)
    const roundTrip = viewport.screenToNormalized(screen)

    expect(roundTrip.x).toBeCloseTo(normalized.x)
    expect(roundTrip.y).toBeCloseTo(normalized.y)
  })

  it.each([
    ['screenWidth', 0],
    ['screenWidth', -1],
    ['screenWidth', Number.NaN],
    ['screenWidth', Number.POSITIVE_INFINITY],
    ['screenHeight', 0],
    ['screenHeight', -1],
    ['screenHeight', Number.NaN],
    ['screenHeight', Number.POSITIVE_INFINITY],
    ['mapWidth', 0],
    ['mapWidth', -1],
    ['mapWidth', Number.NaN],
    ['mapWidth', Number.POSITIVE_INFINITY],
    ['mapHeight', 0],
    ['mapHeight', -1],
    ['mapHeight', Number.NaN],
    ['mapHeight', Number.POSITIVE_INFINITY],
  ])('lehnt ungültige Dimensionen ab: %s = %s', (field, value) => {
    const dimensions = {
      screenWidth: 1000,
      screenHeight: 1000,
      mapWidth: 2048,
      mapHeight: 2048,
      [field]: value,
    }

    expect(
      () =>
        new MapViewport(
          dimensions.screenWidth,
          dimensions.screenHeight,
          dimensions.mapWidth,
          dimensions.mapHeight,
        ),
    ).toThrow(RangeError)
  })

  it('startet mit Zoom 1 und zoomt um den Mauszeiger', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const focal = { x: 850, y: 400 }
    const before = viewport.screenToNormalized(focal)

    expect(viewport.zoom).toBeCloseTo(1)

    const zoomed = viewport.zoomAt(focal, 2)
    const after = zoomed.screenToNormalized(focal)

    expect(zoomed.zoom).toBeCloseTo(2)
    expect(zoomed.scale).toBeCloseTo((900 / 2048) * 2)
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
  })

  it('begrenzt den Zoom auf 1 bis 4', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    expect(viewport.zoomAt({ x: 800, y: 450 }, 0.5).zoom).toBeCloseTo(1)

    const maxed = viewport.zoomAt({ x: 800, y: 450 }, 10)

    expect(maxed.zoom).toBeCloseTo(4)
    expect(maxed.zoomAt({ x: 800, y: 450 }, 2).zoom).toBeCloseTo(4)
  })

  it('hält die Map beim Zoomen innerhalb der Fläche', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const zoomed = viewport.zoomAt({ x: 1000, y: 400 }, 2)

    expect(zoomed.offsetX).toBeLessThanOrEqual(0)
    expect(zoomed.offsetX).toBeGreaterThanOrEqual(1600 - zoomed.displayWidth)
    expect(zoomed.offsetY).toBeLessThanOrEqual(0)
    expect(zoomed.offsetY).toBeGreaterThanOrEqual(900 - zoomed.displayHeight)
  })

  it('behält Zoom und angezeigten Mittelpunkt bei neuer Größe', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const zoomed = viewport.zoomAt({ x: 1000, y: 400 }, 2)
    const centerBefore = zoomed.screenToNormalized({ x: 800, y: 450 })
    const resized = zoomed.withScreenSize(600, 600)
    const centerAfter = resized.screenToNormalized({ x: 300, y: 300 })

    expect(resized.zoom).toBeCloseTo(2)
    expect(centerAfter.x).toBeCloseTo(centerBefore.x)
    expect(centerAfter.y).toBeCloseTo(centerBefore.y)
  })

  it('verschiebt die gezoomte Map und begrenzt sie an den Rändern', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const zoomed = viewport.zoomAt({ x: 800, y: 450 }, 2)
    const panned = zoomed.panBy(50, 40)

    expect(panned.offsetX).toBeCloseTo(zoomed.offsetX + 50)
    expect(panned.offsetY).toBeCloseTo(zoomed.offsetY + 40)

    const clamped = zoomed.panBy(100000, 100000)

    expect(clamped.offsetX).toBeCloseTo(0)
    expect(clamped.offsetY).toBeCloseTo(0)
  })

  it('zentriert Achsen, deren Map kleiner als die Fläche ist, beim Pannen', () => {
    const viewport = new MapViewport(1600, 900, 2048, 2048)
    const zoomed = viewport.zoomAt({ x: 800, y: 450 }, 1.2)
    const panned = zoomed.panBy(100, 0)

    expect(panned.offsetX).toBeCloseTo((1600 - zoomed.displayWidth) / 2)
  })

  it('lehnt ungültige Pan-Deltas ab', () => {
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    expect(() => viewport.panBy(Number.NaN, 0)).toThrow(RangeError)
    expect(() => viewport.panBy(0, Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })

  it('lehnt ungültige Zoomfaktoren und Fokuspunkte ab', () => {
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    expect(() => viewport.zoomAt({ x: 500, y: 500 }, 0)).toThrow(RangeError)
    expect(() => viewport.zoomAt({ x: Number.NaN, y: 0 }, 2)).toThrow(RangeError)
  })

  it('lehnt nicht-finite Punkte ab', () => {
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    expect(() => viewport.normalizedToScreen({ x: Number.NaN, y: 0 })).toThrow(RangeError)
    expect(() => viewport.screenToNormalized({ x: 0, y: Number.POSITIVE_INFINITY })).toThrow(
      RangeError,
    )
  })
})
