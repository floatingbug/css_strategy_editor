import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import * as prettier from 'prettier'

import type { MapArea } from '../src/features/editor/domain/entities/mapArea/MapArea'
import type { MapSilhouette as SilhouetteModel } from '../src/features/editor/domain/models/MapSilhouette'
import type { Polygon } from '../src/features/editor/domain/valueObjects/Polygon'
import type { Position } from '../src/features/editor/domain/valueObjects/Position'
import {
  createAlphaMask,
  extractAlphaSilhouette,
  validateSilhouette,
} from '../src/features/editor/maps/import/AlphaMaskSilhouette'
import type {
  CoordinateSpace,
  RadarCalibration,
  RawExtractedCallout,
  RawPolygon,
} from '../src/features/editor/maps/import/ExtractedCallout'
import { extractSvgSilhouette } from '../src/features/editor/maps/import/SvgSilhouette'
import { toMapAreas } from '../src/features/editor/maps/import/toMapAreas'

interface MapConfig {
  slug: string
  exportName: string
  calibration: RadarCalibration
}

const MAPS = {
  de_mirage: {
    slug: 'mirage',
    exportName: 'mirageAreas',
    calibration: { posX: -3230, posY: 1713, scale: 5, radarSize: 1024 },
  },
  de_dust2: {
    slug: 'dust2',
    exportName: 'dust2Areas',
    calibration: { posX: -2476, posY: 3239, scale: 4.4, radarSize: 1024 },
  },
  de_inferno: {
    slug: 'inferno',
    exportName: 'infernoAreas',
    calibration: { posX: -2087, posY: 3870, scale: 4.9, radarSize: 1024 },
  },
} as const satisfies Record<string, MapConfig>

type MapId = keyof typeof MAPS

interface CliOptions {
  input: string
  mapId: MapId
  out: string
  coordinateSpace: CoordinateSpace
  fromCs2Callouts: boolean
}

interface LoadedSilhouette {
  readonly model: SilhouetteModel
  readonly source: 'svg' | 'alpha'
  readonly iou: number
  readonly precision: number
  readonly recall: number
  readonly subpathCount: number
}

function parseArgs(argv: readonly string[]): CliOptions {
  const values = new Map<string, string>()
  let fromCs2Callouts = false

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]!

    if (argument === '--from-cs2callouts') {
      fromCs2Callouts = true
      continue
    }

    if (!argument.startsWith('--')) {
      throw new Error(`Unbekanntes Argument: ${argument}`)
    }

    const key = argument.slice(2)
    const value = argv[index + 1]

    if (!value || value.startsWith('--')) {
      throw new Error(`Wert für --${key} fehlt`)
    }

    values.set(key, value)
    index += 1
  }

  const input = values.get('input')
  const mapId = values.get('map')

  if (!input) {
    throw new Error('--input <datei> ist erforderlich')
  }

  if (!mapId || !(mapId in MAPS)) {
    throw new Error(`--map muss eine der Karten sein: ${Object.keys(MAPS).join(', ')}`)
  }

  const coordinateSpace = values.get('space') ?? 'world'

  if (coordinateSpace !== 'world' && coordinateSpace !== 'radar') {
    throw new Error('--space muss "world" oder "radar" sein')
  }

  const config = MAPS[mapId as MapId]
  const out =
    values.get('out') ??
    resolve(process.cwd(), 'src/features/editor/maps/generated', `${config.slug}Areas.ts`)

  return {
    input,
    mapId: mapId as MapId,
    out,
    coordinateSpace,
    fromCs2Callouts,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parsePolygon(value: unknown, index: number): RawPolygon {
  if (!Array.isArray(value)) {
    throw new Error(`Callout ${index}: polygon fehlt oder ist kein Array`)
  }

  return value.map((point) => {
    if (
      !Array.isArray(point) ||
      point.length < 2 ||
      typeof point[0] !== 'number' ||
      typeof point[1] !== 'number'
    ) {
      throw new Error(`Callout ${index}: ungültiger Polygonpunkt`)
    }

    return [point[0], point[1]] as const
  })
}

function parseExtractedCallouts(value: unknown, fromCs2Callouts: boolean): RawExtractedCallout[] {
  if (!isRecord(value) || !Array.isArray(value.callouts)) {
    throw new Error('Eingabe muss ein Objekt mit "callouts" sein')
  }

  return value.callouts.map((entry, index) => {
    if (!isRecord(entry) || typeof entry.name !== 'string') {
      throw new Error(`Callout ${index}: name fehlt`)
    }

    const polygon = fromCs2Callouts ? entry.polygon_2d : entry.polygon

    return {
      name: entry.name,
      polygon: parsePolygon(polygon, index),
    }
  })
}

function loadSilhouette(mapId: MapId): LoadedSilhouette {
  const assetDirectory = resolve(process.cwd(), 'src/features/editor/assets/maps', mapId)
  const svgText = readFileSync(resolve(assetDirectory, `${mapId}.svg`), 'utf8')
  const mask = createAlphaMask(readFileSync(resolve(assetDirectory, `${mapId}-2048.png`)))
  const { silhouette, subpaths } = extractSvgSilhouette(svgText)
  const validation = validateSilhouette(silhouette, mask)

  if (validation.iou >= 0.85 && validation.precision >= 0.85 && validation.recall >= 0.85) {
    return {
      model: silhouette,
      source: 'svg',
      iou: validation.iou,
      precision: validation.precision,
      recall: validation.recall,
      subpathCount: subpaths.length,
    }
  }

  const fallback = extractAlphaSilhouette(mask)
  const fallbackValidation = validateSilhouette(fallback, mask)

  return {
    model: fallback,
    source: 'alpha',
    iou: fallbackValidation.iou,
    precision: fallbackValidation.precision,
    recall: fallbackValidation.recall,
    subpathCount: subpaths.length,
  }
}

function formatNumber(value: number): string {
  const rounded = Number(value.toFixed(12))

  return Object.is(rounded, -0) ? '0' : String(rounded)
}

function quote(value: string): string {
  return `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')}'`
}

function renderPosition(point: Position): string {
  return `new Position(${formatNumber(point.x)}, ${formatNumber(point.y)})`
}

function renderPolygon(polygon: Polygon, indent: string): string {
  const exterior = polygon.exterior
    .map((point) => `${indent}  ${renderPosition(point)},`)
    .join('\n')
  const holes = polygon.holes
    .map((hole) => {
      const points = hole.map((point) => `${indent}    ${renderPosition(point)},`).join('\n')

      return `${indent}  [\n${points}\n${indent}  ],`
    })
    .join('\n')

  return [
    `${indent}{`,
    `${indent}  exterior: [`,
    exterior,
    `${indent}  ],`,
    `${indent}  holes: [`,
    holes,
    `${indent}  ],`,
    `${indent}},`,
  ].join('\n')
}

function renderSilhouette(silhouette: SilhouetteModel, exportName: string): string {
  const polygons = silhouette.polygons.map((polygon) => renderPolygon(polygon, '    ')).join('\n')

  return [
    `export const ${exportName}Silhouette: MapSilhouette = {`,
    '  polygons: [',
    polygons,
    '  ],',
    '}',
  ].join('\n')
}

function renderAreasModule(
  areas: readonly MapArea[],
  silhouette: SilhouetteModel,
  exportName: string,
): string {
  const entries = areas
    .map((area) => {
      const polygons = area.polygons.map((polygon) => renderPolygon(polygon, '      ')).join('\n')

      return [`  new MapArea(${quote(area.id)}, ${quote(area.name)}, [`, polygons, '  ]),'].join(
        '\n',
      )
    })
    .join('\n')

  return [
    '// AUTO-GENERATED by scripts/convertCallouts.ts – nicht von Hand bearbeiten.',
    '// Quelle: extrahierte CS2-Callout-Daten und SVG-/Alpha-Kartensilhouette.',
    '// Die Callouts wurden projiziert, auf das Bildrechteck begrenzt und',
    '// geometrisch mit der äußeren Kartensilhouette verschnitten.',
    "import { MapArea } from '../../domain/entities/mapArea/MapArea'",
    "import type { MapSilhouette } from '../../domain/models/MapSilhouette'",
    "import { Position } from '../../domain/valueObjects/Position'",
    '',
    renderSilhouette(silhouette, exportName.replace(/Areas$/, '')),
    '',
    `export const ${exportName}: readonly MapArea[] = [`,
    entries,
    ']',
    '',
  ].join('\n')
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  const config = MAPS[options.mapId]
  const raw: unknown = JSON.parse(readFileSync(options.input, 'utf8'))
  const callouts = parseExtractedCallouts(raw, options.fromCs2Callouts)
  const silhouette = loadSilhouette(options.mapId)
  const areas = toMapAreas(callouts, config.calibration, silhouette.model, {
    coordinateSpace: options.coordinateSpace,
  })

  if (areas.length === 0) {
    throw new Error('Keine gültigen Polygone in der Eingabe gefunden')
  }

  const content = renderAreasModule(areas, silhouette.model, config.exportName)
  const prettierOptions = (await prettier.resolveConfig(options.out)) ?? {}
  const formatted = await prettier.format(content, {
    ...prettierOptions,
    parser: 'typescript',
  })

  mkdirSync(dirname(options.out), { recursive: true })
  writeFileSync(options.out, formatted, 'utf8')

  const polygonCount = areas.reduce((sum, area) => sum + area.polygons.length, 0)

  console.log(
    `${options.mapId}: Silhouette=${silhouette.source}, IoU=${silhouette.iou.toFixed(4)}, ` +
      `precision=${silhouette.precision.toFixed(4)}, recall=${silhouette.recall.toFixed(4)}, ` +
      `Subpaths=${silhouette.subpathCount}`,
  )
  console.log(
    `${areas.length} Callouts mit ${polygonCount} Polygonteilen geschrieben: ${options.out}`,
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
