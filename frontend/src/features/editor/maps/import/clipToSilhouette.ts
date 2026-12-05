import polygonClipping from 'polygon-clipping'
import type {
  MultiPolygon as ClippingMultiPolygon,
  Polygon as ClippingPolygon,
  Ring as ClippingRing,
} from 'polygon-clipping'

import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import type { MultiPolygon, Polygon } from '../../domain/value-objects/Polygon'
import { Position } from '../../domain/value-objects/Position'

const MIN_AREA = 1e-12

function toClippingRing(points: Polygon['exterior']): ClippingRing {
  if (points.length < 3) {
    throw new RangeError('Polygon rings must contain at least three points')
  }

  return points.map((point) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new RangeError('Polygon coordinates must be finite')
    }

    return [point.x, point.y]
  })
}

function toClippingPolygon(polygon: Polygon): ClippingPolygon {
  return [toClippingRing(polygon.exterior), ...polygon.holes.map((hole) => toClippingRing(hole))]
}

function ringArea(points: ClippingRing): number {
  let sum = 0

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!

    sum += current[0] * next[1] - next[0] * current[1]
  }

  return sum / 2
}

function toPositions(ring: ClippingRing): Position[] {
  return ring.map(([x, y]) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError('Clipping returned a non-finite coordinate')
    }

    return new Position(x, y)
  })
}

function fromClippingMultiPolygon(multiPolygon: ClippingMultiPolygon): MultiPolygon {
  const polygons: Polygon[] = []

  for (const rings of multiPolygon) {
    const [exterior, ...holes] = rings

    if (!exterior || exterior.length < 3 || Math.abs(ringArea(exterior)) <= MIN_AREA) {
      continue
    }

    polygons.push({
      exterior: toPositions(exterior),
      holes: holes.filter((hole) => hole.length >= 3).map((hole) => toPositions(hole)),
    })
  }

  return polygons
}

/**
 * Bildet die echte geometrische Intersection zwischen einem Callout-Polygon
 * und einer Kartensilhouette. Die Operation kann konkave oder mehrteilige
 * Ergebnisse sowie innere Löcher liefern.
 */
export function intersectWithSilhouette(polygon: Polygon, silhouette: MapSilhouette): MultiPolygon {
  if (silhouette.polygons.length === 0) {
    return []
  }

  const clipped = polygonClipping.intersection(
    toClippingPolygon(polygon),
    silhouette.polygons.map((part) => toClippingPolygon(part)),
  )

  return fromClippingMultiPolygon(clipped)
}
