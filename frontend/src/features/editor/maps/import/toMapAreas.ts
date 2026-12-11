import { MapArea } from '../../domain/entities/mapArea/MapArea'
import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import { Position } from '../../domain/valueObjects/Position'
import { intersectWithSilhouette } from './clipToSilhouette'
import type { CoordinateSpace, RadarCalibration, RawExtractedCallout } from './ExtractedCallout'
import { projectPolygon } from './RadarProjection'

export interface ToMapAreasOptions {
  coordinateSpace?: CoordinateSpace
}

/**
 * Wandelt extrahierte Callouts in Domain-MapAreas um. Nach der Projektion
 * und der Begrenzung auf das Bildrechteck erfolgt die eigentliche geometrische
 * Intersection mit der Kartensilhouette. Alle Ergebnis-Polygonteile bleiben
 * erhalten. Die Eingabereihenfolge bleibt die Priorität im MapAreaService.
 */
export function toMapAreas(
  callouts: readonly RawExtractedCallout[],
  calibration: RadarCalibration,
  silhouette: MapSilhouette,
  { coordinateSpace = 'world' }: ToMapAreasOptions = {},
): MapArea[] {
  const usedIds = new Set<string>()
  const areas: MapArea[] = []

  for (const callout of callouts) {
    const points = projectPolygon(callout.polygon, calibration, coordinateSpace)

    if (points.length < 3) {
      continue
    }

    const polygons = intersectWithSilhouette(
      {
        exterior: points.map((point) => new Position(point.x, point.y)),
        holes: [],
      },
      silhouette,
    )

    if (polygons.length === 0) {
      continue
    }

    const name = callout.name.trim() || 'Callout'
    const id = createAreaId(name, usedIds)

    areas.push(new MapArea(id, name, polygons))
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
