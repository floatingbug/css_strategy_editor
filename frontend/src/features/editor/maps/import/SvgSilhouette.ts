import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import { Position } from '../../domain/value-objects/Position'
import type { RawPoint } from './ExtractedCallout'

interface ViewBox {
  readonly minX: number
  readonly minY: number
  readonly width: number
  readonly height: number
}

type Matrix = readonly [number, number, number, number, number, number]

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0]
const CURVE_STEPS = 20

interface Token {
  readonly command?: string
  readonly number?: number
}

export interface SvgSilhouetteExtraction {
  readonly silhouette: MapSilhouette
  readonly subpaths: readonly RawPoint[][]
  readonly viewBox: ViewBox
}

function tokenize(pathData: string): Token[] {
  const tokens: Token[] = []
  const pattern = /([MLHVCQZmlhvcqz])|([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)/g

  for (const match of pathData.matchAll(pattern)) {
    if (match[1]) {
      tokens.push({ command: match[1] })
    } else if (match[2] !== undefined) {
      tokens.push({ number: Number(match[2]) })
    }
  }

  return tokens
}

function applyMatrix(matrix: Matrix, point: RawPoint): RawPoint {
  const [a, b, c, d, e, f] = matrix
  const [x, y] = point

  return [a * x + c * y + e, b * x + d * y + f]
}

function multiplyMatrices(first: Matrix, second: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = first
  const [a2, b2, c2, d2, e2, f2] = second

  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ]
}

function parseTransform(value: string | undefined): Matrix {
  if (!value) {
    return IDENTITY
  }

  let matrix = IDENTITY

  for (const match of value.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
    const name = match[1]!.toLowerCase()
    const values = (match[2] ?? '')
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)

    let next: Matrix

    switch (name) {
      case 'translate':
        next = [1, 0, 0, 1, values[0] ?? 0, values[1] ?? 0]
        break
      case 'scale':
        next = [values[0] ?? 1, 0, 0, values[1] ?? values[0] ?? 1, 0, 0]
        break
      case 'matrix':
        if (values.length !== 6 || values.some((entry) => !Number.isFinite(entry))) {
          throw new RangeError('Invalid SVG matrix transform')
        }
        next = values as unknown as Matrix
        break
      default:
        throw new RangeError(`Unsupported SVG transform: ${name}`)
    }

    matrix = multiplyMatrices(matrix, next)
  }

  return matrix
}

function parseViewBox(svgText: string): ViewBox {
  const viewBoxMatch = svgText.match(/viewBox="([^"]+)"/)

  if (viewBoxMatch) {
    const values = viewBoxMatch[1]!
      .trim()
      .split(/[\s,]+/)
      .map(Number)

    if (values.length === 4 && values.every(Number.isFinite)) {
      const [minX, minY, width, height] = values

      if (width! > 0 && height! > 0) {
        return { minX: minX!, minY: minY!, width: width!, height: height! }
      }
    }
  }

  const width = Number(svgText.match(/\bwidth="([^"]+)"/)?.[1])
  const height = Number(svgText.match(/\bheight="([^"]+)"/)?.[1])

  if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
    return { minX: 0, minY: 0, width, height }
  }

  throw new RangeError('SVG viewBox or positive width/height is required')
}

function cubicPoint(
  start: RawPoint,
  control1: RawPoint,
  control2: RawPoint,
  end: RawPoint,
  t: number,
): RawPoint {
  const inverse = 1 - t
  const a = inverse ** 3
  const b = 3 * inverse ** 2 * t
  const c = 3 * inverse * t ** 2
  const d = t ** 3

  return [
    a * start[0] + b * control1[0] + c * control2[0] + d * end[0],
    a * start[1] + b * control1[1] + c * control2[1] + d * end[1],
  ]
}

function quadraticPoint(start: RawPoint, control: RawPoint, end: RawPoint, t: number): RawPoint {
  const inverse = 1 - t
  const a = inverse ** 2
  const b = 2 * inverse * t
  const c = t ** 2

  return [a * start[0] + b * control[0] + c * end[0], a * start[1] + b * control[1] + c * end[1]]
}

function parsePathData(pathData: string): RawPoint[][] {
  const tokens = tokenize(pathData)
  const subpaths: RawPoint[][] = []
  let subpath: RawPoint[] | null = null
  let current: RawPoint = [0, 0]
  let start: RawPoint = [0, 0]
  let index = 0
  let command: string | null = null

  const readNumber = (): number => {
    const token = tokens[index++]

    if (!token || token.number === undefined || !Number.isFinite(token.number)) {
      throw new RangeError('Invalid SVG path data: expected number')
    }

    return token.number
  }

  const readPoint = (relative: boolean): RawPoint => {
    const x = readNumber()
    const y = readNumber()

    return relative ? [current[0] + x, current[1] + y] : [x, y]
  }

  const lineTo = (point: RawPoint): void => {
    if (!subpath) {
      throw new RangeError('Invalid SVG path data: line before move')
    }

    subpath.push(point)
    current = point
  }

  const closePath = (): void => {
    if (subpath && subpath.length >= 3) {
      subpaths.push(subpath)
    }

    subpath = null
  }

  while (index < tokens.length) {
    const token = tokens[index]!

    if (token.command) {
      command = token.command
      index += 1

      if (command.toUpperCase() === 'Z') {
        closePath()
        current = start
        command = null
        continue
      }
    }

    if (!command) {
      throw new RangeError('Invalid SVG path data: coordinate without command')
    }

    const relative: boolean = command === command.toLowerCase()

    switch (command.toUpperCase()) {
      case 'M': {
        const point = readPoint(relative)
        closePath()
        subpath = [point]
        current = point
        start = point
        command = relative ? 'l' : 'L'
        break
      }
      case 'L':
        lineTo(readPoint(relative))
        break
      case 'H': {
        const x = readNumber()
        lineTo([relative ? current[0] + x : x, current[1]])
        break
      }
      case 'V': {
        const y = readNumber()
        lineTo([current[0], relative ? current[1] + y : y])
        break
      }
      case 'C': {
        const control1 = readPoint(relative)
        const control2 = readPoint(relative)
        const end = readPoint(relative)

        for (let step = 1; step <= CURVE_STEPS; step += 1) {
          lineTo(cubicPoint(current, control1, control2, end, step / CURVE_STEPS))
        }
        break
      }
      case 'Q': {
        const control = readPoint(relative)
        const end = readPoint(relative)

        for (let step = 1; step <= CURVE_STEPS; step += 1) {
          lineTo(quadraticPoint(current, control, end, step / CURVE_STEPS))
        }
        break
      }
      default:
        throw new RangeError(`Unsupported SVG path command: ${command}`)
    }
  }

  closePath()
  return subpaths
}

function normalizeSubpaths(subpaths: readonly RawPoint[][], viewBox: ViewBox): RawPoint[][] {
  return subpaths.map((subpath) =>
    subpath.map(([x, y]) => [
      (x - viewBox.minX) / viewBox.width,
      (y - viewBox.minY) / viewBox.height,
    ]),
  )
}

function polygonArea(points: readonly RawPoint[]): number {
  let sum = 0

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!

    sum += current[0] * next[1] - next[0] * current[1]
  }

  return sum / 2
}

function parsePaint1Paths(svgText: string): { data: string; transform?: string }[] {
  const clipPath = svgText.match(/<clipPath\s+id="paint-1"[^>]*>([\s\S]*?)<\/clipPath>/)

  if (!clipPath) {
    throw new RangeError('SVG clipPath paint-1 not found')
  }

  return [...clipPath[1]!.matchAll(/<path\b[^>]*>/g)].map((match) => {
    const tag = match[0]
    const data = tag.match(/\bd="([^"]+)"/)?.[1]

    if (!data) {
      throw new RangeError('paint-1 path data is missing')
    }

    return {
      data,
      transform: tag.match(/\btransform="([^"]+)"/)?.[1],
    }
  })
}

/**
 * Extrahiert die äußere Silhouette aus dem paint-1-Clip-Path. Alle Subpaths
 * werden separat zurückgegeben; als äußere Silhouette wird der flächengrößte
 * Subpath verwendet. Innere Subpaths bleiben dadurch diagnostizierbar und
 * werden nicht als Löcher in die äußere Kartenbegrenzung übernommen.
 */
export function extractSvgSilhouette(svgText: string): SvgSilhouetteExtraction {
  const viewBox = parseViewBox(svgText)
  const paths = parsePaint1Paths(svgText)
  const subpaths: RawPoint[][] = []

  for (const path of paths) {
    const matrix = parseTransform(path.transform)
    const transformed = parsePathData(path.data).map((subpath) =>
      subpath.map((point) => applyMatrix(matrix, point)),
    )

    subpaths.push(...transformed)
  }

  const normalized = normalizeSubpaths(subpaths, viewBox)

  if (normalized.length === 0) {
    throw new RangeError('paint-1 contains no closed subpaths')
  }

  const outer = normalized.reduce((largest, candidate) =>
    Math.abs(polygonArea(candidate)) > Math.abs(polygonArea(largest)) ? candidate : largest,
  )

  return {
    silhouette: {
      polygons: [
        {
          exterior: outer.map(([x, y]) => new Position(x, y)),
          holes: [],
        },
      ],
    },
    subpaths: normalized,
    viewBox,
  }
}
