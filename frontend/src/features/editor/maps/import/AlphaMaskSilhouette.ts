import { contours } from 'd3-contour'
import { PNG } from 'pngjs'

import type { MapSilhouette } from '../../domain/models/MapSilhouette'
import type { Polygon } from '../../domain/value-objects/Polygon'
import { Position } from '../../domain/value-objects/Position'
import type { RawPoint } from './ExtractedCallout'

export interface AlphaMask {
  readonly width: number
  readonly height: number
  readonly values: readonly boolean[]
}

export interface SilhouetteValidation {
  readonly iou: number
  readonly precision: number
  readonly recall: number
  readonly samples: number
}

function indexOf(x: number, y: number, width: number): number {
  return y * width + x
}

function floodFill(
  mask: AlphaMask,
  startIndex: number,
  target: boolean,
  labels: Int32Array,
  label: number,
): number {
  const { width, height, values } = mask
  const stack = new Int32Array(values.length)
  let stackSize = 0
  let count = 0

  stack[stackSize++] = startIndex
  labels[startIndex] = label

  while (stackSize > 0) {
    const index = stack[--stackSize]!
    const x = index % width
    const y = Math.floor(index / width)
    count += 1

    const neighbors = [
      x > 0 ? index - 1 : -1,
      x + 1 < width ? index + 1 : -1,
      y > 0 ? index - width : -1,
      y + 1 < height ? index + width : -1,
    ]

    for (const neighbor of neighbors) {
      if (neighbor >= 0 && values[neighbor] === target && labels[neighbor] === -1) {
        labels[neighbor] = label
        stack[stackSize++] = neighbor
      }
    }
  }

  return count
}

function filledMainMask(mask: AlphaMask): AlphaMask {
  const labels = new Int32Array(mask.values.length).fill(-1)
  let bestLabel = -1
  let bestSize = 0
  let nextLabel = 0

  for (let index = 0; index < mask.values.length; index += 1) {
    if (mask.values[index] && labels[index] === -1) {
      const size = floodFill(mask, index, true, labels, nextLabel)

      if (size > bestSize) {
        bestSize = size
        bestLabel = nextLabel
      }

      nextLabel += 1
    }
  }

  if (bestLabel < 0) {
    throw new RangeError('PNG alpha mask contains no opaque pixels')
  }

  const mainValues = mask.values.map((_value, index) => labels[index] === bestLabel)
  const exteriorLabels = new Int32Array(mask.values.length).fill(-1)
  const mainMask: AlphaMask = { ...mask, values: mainValues }

  for (let x = 0; x < mask.width; x += 1) {
    for (const y of [0, mask.height - 1]) {
      const index = indexOf(x, y, mask.width)

      if (!mainValues[index] && exteriorLabels[index] === -1) {
        floodFill(mainMask, index, false, exteriorLabels, 1)
      }
    }
  }

  for (let y = 0; y < mask.height; y += 1) {
    for (const x of [0, mask.width - 1]) {
      const index = indexOf(x, y, mask.width)

      if (!mainValues[index] && exteriorLabels[index] === -1) {
        floodFill(mainMask, index, false, exteriorLabels, 1)
      }
    }
  }

  return {
    width: mask.width,
    height: mask.height,
    values: mainValues.map((isMain, index) => isMain || exteriorLabels[index] !== 1),
  }
}

function downsampleMask(mask: AlphaMask, maxSize = 512): AlphaMask {
  const width = Math.min(maxSize, mask.width)
  const height = Math.min(maxSize, mask.height)
  const values = new Array<boolean>(width * height).fill(false)

  for (let y = 0; y < height; y += 1) {
    const sourceYStart = Math.floor((y * mask.height) / height)
    const sourceYEnd = Math.max(sourceYStart + 1, Math.floor(((y + 1) * mask.height) / height))

    for (let x = 0; x < width; x += 1) {
      const sourceXStart = Math.floor((x * mask.width) / width)
      const sourceXEnd = Math.max(sourceXStart + 1, Math.floor(((x + 1) * mask.width) / width))

      let filled = false

      for (let sourceY = sourceYStart; sourceY < sourceYEnd && !filled; sourceY += 1) {
        for (let sourceX = sourceXStart; sourceX < sourceXEnd; sourceX += 1) {
          if (mask.values[indexOf(sourceX, sourceY, mask.width)]) {
            filled = true
            break
          }
        }
      }

      values[indexOf(x, y, width)] = filled
    }
  }

  return { width, height, values }
}

function isPointOnSegment(point: RawPoint, start: RawPoint, end: RawPoint): boolean {
  const [x, y] = point
  const lengthX = end[0] - start[0]
  const lengthY = end[1] - start[1]
  const lengthSquared = lengthX ** 2 + lengthY ** 2

  if (lengthSquared <= 1e-18) {
    return Math.abs(x - start[0]) <= 1e-9 && Math.abs(y - start[1]) <= 1e-9
  }

  const cross = (y - start[1]) * lengthX - (x - start[0]) * lengthY

  if (Math.abs(cross) > 1e-9) {
    return false
  }

  const dot = (x - start[0]) * lengthX + (y - start[1]) * lengthY

  return dot >= 0 && dot <= lengthSquared + 1e-18
}

function pointInRing(point: RawPoint, ring: readonly RawPoint[]): boolean {
  const [x, y] = point
  let inside = false

  for (
    let index = 0, previousIndex = ring.length - 1;
    index < ring.length;
    previousIndex = index++
  ) {
    const current = ring[index]!
    const previous = ring[previousIndex]!

    if (isPointOnSegment(point, previous, current)) {
      return true
    }

    const crossesRay =
      current[1] > y !== previous[1] > y &&
      x < ((previous[0] - current[0]) * (y - current[1])) / (previous[1] - current[1]) + current[0]

    if (crossesRay) {
      inside = !inside
    }
  }

  return inside
}

function pointInPolygon(point: RawPoint, polygon: Polygon): boolean {
  const exterior = polygon.exterior.map((position) => [position.x, position.y] as RawPoint)

  if (!pointInRing(point, exterior)) {
    return false
  }

  return !polygon.holes.some((hole) =>
    pointInRing(
      point,
      hole.map((position) => [position.x, position.y] as RawPoint),
    ),
  )
}

export function isPointInsideSilhouette(point: RawPoint, silhouette: MapSilhouette): boolean {
  return silhouette.polygons.some((polygon) => pointInPolygon(point, polygon))
}

export function createAlphaMask(buffer: Buffer): AlphaMask {
  const png = PNG.sync.read(buffer)
  const values: boolean[] = []

  for (let index = 0; index < png.width * png.height; index += 1) {
    values.push(png.data[index * 4 + 3]! > 0)
  }

  return { width: png.width, height: png.height, values }
}

export function validateSilhouette(
  silhouette: MapSilhouette,
  mask: AlphaMask,
  step = 4,
): SilhouetteValidation {
  const filled = filledMainMask(mask)
  let intersection = 0
  let candidateArea = 0
  let maskArea = 0
  let samples = 0

  for (let y = 0; y < mask.height; y += step) {
    for (let x = 0; x < mask.width; x += step) {
      const point: RawPoint = [(x + 0.5) / mask.width, (y + 0.5) / mask.height]
      const candidate = isPointInsideSilhouette(point, silhouette)
      const actual = filled.values[indexOf(x, y, mask.width)]
      samples += 1

      if (candidate) {
        candidateArea += 1
      }

      if (actual) {
        maskArea += 1
      }

      if (candidate && actual) {
        intersection += 1
      }
    }
  }

  const union = candidateArea + maskArea - intersection

  return {
    iou: union === 0 ? 1 : intersection / union,
    precision: candidateArea === 0 ? 1 : intersection / candidateArea,
    recall: maskArea === 0 ? 1 : intersection / maskArea,
    samples,
  }
}

/**
 * Fallback: extrahiert die äußere Silhouette aus der Alpha-Maske des PNGs.
 * Die Maske wird zunächst auf die größte Komponente mit gefüllten inneren
 * Löchern reduziert und anschließend über Marching Squares vektorisiert.
 */
export function extractAlphaSilhouette(mask: AlphaMask): MapSilhouette {
  const filled = filledMainMask(mask)
  const sampled = downsampleMask(filled)
  const values = sampled.values.map((value) => (value ? 1 : 0))
  const [contour] = contours()
    .size([sampled.width, sampled.height])
    .smooth(false)
    .thresholds([0.5])(values)

  if (!contour) {
    throw new RangeError('Could not extract silhouette from alpha mask')
  }

  const polygons: Polygon[] = contour.coordinates.map((rings) => {
    const [exterior, ...holes] = rings

    if (!exterior || exterior.length < 3) {
      throw new RangeError('Alpha silhouette contains an invalid exterior ring')
    }

    return {
      exterior: exterior.map(([x, y]) => new Position(x! / sampled.width, y! / sampled.height)),
      holes: holes.map((hole) =>
        hole.map(([x, y]) => new Position(x! / sampled.width, y! / sampled.height)),
      ),
    }
  })

  return { polygons }
}
