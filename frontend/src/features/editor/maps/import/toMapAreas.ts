import { MapArea } from '../../domain/entities/MapArea'
import { Position } from '../../domain/value-objects/Position'
import type { CoordinateSpace, RadarCalibration, RawExtractedCallout } from './ExtractedCallout'
import { projectPolygon } from './RadarProjection'

export interface ToMapAreasOptions {
  coordinateSpace?: CoordinateSpace
}

/**
 * Wandelt extrahierte Callouts in Domain-MapAreas um. Die Reihenfolge der
 * Eingabe bleibt erhalten und dient dem MapAreaService als Priorität.
 */
export function toMapAreas(
  callouts: readonly RawExtractedCallout[],
  calibration: RadarCalibration,
  { coordinateSpace = 'world' }: ToMapAreasOptions = {},
): MapArea[] {
  const usedIds = new Set<string>()
  const areas: MapArea[] = []

  for (const callout of callouts) {
    const points = projectPolygon(callout.polygon, calibration, coordinateSpace)

    if (points.length < 3) {
      continue
    }

    const name = callout.name.trim() || 'Callout'
    const id = createAreaId(name, usedIds)
    const positions = points.map((point) => new Position(point.x, point.y))

    areas.push(new MapArea(id, name, positions))
  }

  return areas
}

function createAreaId(name: string, usedIds: Set<string>): string {
  const base = slugify(name) || 'callout'

  if (!usedIds.has(base)) {
    usedIds.add(base)
    return base
  }

  let suffix = 2

  while (usedIds.has(`${base}-${suffix}`)) {
    suffix += 1
  }

  const id = `${base}-${suffix}`
  usedIds.add(id)

  return id
}

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
