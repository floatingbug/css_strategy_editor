import type {
  CoordinateSpace,
  NormalizedPoint,
  RadarCalibration,
  RawPolygon,
} from './ExtractedCallout'

const EPSILON = 1e-9

/**
 * Projektiert eine Weltkoordinate über die Radar-Kalibrierung auf 0..1.
 * Die Y-Achse des Bildes zeigt nach unten, deshalb wird worldY invertiert.
 */
export function worldToNormalized(
  worldX: number,
  worldY: number,
  calibration: RadarCalibration,
): NormalizedPoint {
  const size = calibration.scale * calibration.radarSize

  return {
    x: (worldX - calibration.posX) / size,
    y: (calibration.posY - worldY) / size,
  }
}

/**
 * Projektiert eine bereits auf Radar-Pixel abgebildete Koordinate auf 0..1.
 * Es wird ausschließlich durch die Radar-Größe geteilt, nicht durch die
 * tatsächliche Bildbreite.
 */
export function radarToNormalized(
  radarX: number,
  radarY: number,
  calibration: RadarCalibration,
): NormalizedPoint {
  return {
    x: radarX / calibration.radarSize,
    y: radarY / calibration.radarSize,
  }
}

export function projectPolygon(
  polygon: RawPolygon,
  calibration: RadarCalibration,
  coordinateSpace: CoordinateSpace = 'world',
): NormalizedPoint[] {
  if (polygon.length < 3) {
    return []
  }

  if (polygon.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) {
    return []
  }

  const projected = polygon.map(([x, y]) =>
    coordinateSpace === 'world'
      ? worldToNormalized(x, y, calibration)
      : radarToNormalized(x, y, calibration),
  )

  const clipped = clipPolygonToUnitSquare(projected)

  if (clipped.length < 3 || polygonArea(clipped) <= EPSILON) {
    return []
  }

  return clipped
}

interface ClipEdge {
  inside: (point: NormalizedPoint) => boolean
  intersect: (start: NormalizedPoint, end: NormalizedPoint) => NormalizedPoint
}

const CLIP_EDGES: readonly ClipEdge[] = [
  {
    inside: (point) => point.x >= 0,
    intersect: (start, end) => intersectVertical(0, start, end),
  },
  {
    inside: (point) => point.x <= 1,
    intersect: (start, end) => intersectVertical(1, start, end),
  },
  {
    inside: (point) => point.y >= 0,
    intersect: (start, end) => intersectHorizontal(0, start, end),
  },
  {
    inside: (point) => point.y <= 1,
    intersect: (start, end) => intersectHorizontal(1, start, end),
  },
]

/**
 * Schneidet ein Polygon mit Sutherland-Hodgman gegen das Einheitsquadrat.
 * Kein Clamping einzelner Punkte: teilweise außenliegende Polygone werden
 * korrekt beschnitten, vollständig außenliegende liefern eine leere Liste.
 */
export function clipPolygonToUnitSquare(points: readonly NormalizedPoint[]): NormalizedPoint[] {
  if (points.length < 3) {
    return []
  }

  let output = [...points]

  for (const edge of CLIP_EDGES) {
    output = clipAgainstEdge(output, edge)

    if (output.length === 0) {
      return []
    }
  }

  return dedupePoints(output)
}

function clipAgainstEdge(points: readonly NormalizedPoint[], edge: ClipEdge): NormalizedPoint[] {
  const output: NormalizedPoint[] = []

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const previous = points[(index + points.length - 1) % points.length]!
    const currentInside = edge.inside(current)
    const previousInside = edge.inside(previous)

    if (currentInside) {
      if (!previousInside) {
        output.push(edge.intersect(previous, current))
      }

      output.push(current)
    } else if (previousInside) {
      output.push(edge.intersect(previous, current))
    }
  }

  return output
}

function intersectVertical(
  x: number,
  start: NormalizedPoint,
  end: NormalizedPoint,
): NormalizedPoint {
  const deltaX = end.x - start.x

  if (Math.abs(deltaX) <= EPSILON) {
    return { x, y: start.y }
  }

  const t = (x - start.x) / deltaX

  return { x, y: start.y + t * (end.y - start.y) }
}

function intersectHorizontal(
  y: number,
  start: NormalizedPoint,
  end: NormalizedPoint,
): NormalizedPoint {
  const deltaY = end.y - start.y

  if (Math.abs(deltaY) <= EPSILON) {
    return { x: start.x, y }
  }

  const t = (y - start.y) / deltaY

  return { x: start.x + t * (end.x - start.x), y }
}

function dedupePoints(points: readonly NormalizedPoint[]): NormalizedPoint[] {
  const result: NormalizedPoint[] = []

  for (const point of points) {
    const last = result[result.length - 1]

    if (!last || Math.abs(last.x - point.x) > EPSILON || Math.abs(last.y - point.y) > EPSILON) {
      result.push(point)
    }
  }

  if (result.length > 1) {
    const first = result[0]!
    const last = result[result.length - 1]!

    if (Math.abs(first.x - last.x) <= EPSILON && Math.abs(first.y - last.y) <= EPSILON) {
      result.pop()
    }
  }

  return result
}

function polygonArea(points: readonly NormalizedPoint[]): number {
  let sum = 0

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!

    sum += current.x * next.y - next.x * current.y
  }

  return Math.abs(sum) / 2
}
