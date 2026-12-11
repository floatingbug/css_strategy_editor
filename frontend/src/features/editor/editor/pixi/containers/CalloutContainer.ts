import { Container, Graphics, Text } from 'pixi.js'
import type { DestroyOptions } from 'pixi.js'

import type { MapArea } from '../../../domain/entities/mapArea/MapArea'
import type { Polygon } from '../../../domain/valueObjects/Polygon'
import type { MapViewport, MapViewportPoint } from '../MapViewport'

const FILL_COLOR = 0x38bdf8
const FILL_ALPHA = 0.14
const STROKE_COLOR = 0x7dd3fc
const STROKE_ALPHA = 0.85
const STROKE_WIDTH = 1.5
const LABEL_COLOR = 0xf8fafc
const LABEL_STROKE_COLOR = 0x0b1220
const LABEL_STROKE_WIDTH = 3
const LABEL_FONT_SIZE_MIN = 10
const LABEL_FONT_SIZE_MAX = 16
const LABEL_FONT_SIZE_RATIO = 0.022
const LABEL_WIDTH_RATIO = 0.2
const LABEL_WIDTH_MIN = 56
const EPSILON = 1e-9

function clamp(value: number, min: number, max: number): number {
  if (min > max) {
    return (min + max) / 2
  }

  return Math.min(Math.max(value, min), max)
}

function isPointOnSegment(
  point: MapViewportPoint,
  start: MapViewportPoint,
  end: MapViewportPoint,
): boolean {
  const lengthX = end.x - start.x
  const lengthY = end.y - start.y
  const lengthSquared = lengthX ** 2 + lengthY ** 2

  if (lengthSquared <= EPSILON) {
    return Math.abs(point.x - start.x) <= EPSILON && Math.abs(point.y - start.y) <= EPSILON
  }

  const cross = (point.y - start.y) * lengthX - (point.x - start.x) * lengthY

  if (Math.abs(cross) > EPSILON) {
    return false
  }

  const dot = (point.x - start.x) * lengthX + (point.y - start.y) * lengthY

  return dot >= -EPSILON && dot <= lengthSquared + EPSILON
}

function isPointInPolygon(point: MapViewportPoint, polygon: readonly MapViewportPoint[]): boolean {
  if (polygon.length < 3) {
    return false
  }

  let inside = false

  for (
    let index = 0, previousIndex = polygon.length - 1;
    index < polygon.length;
    previousIndex = index++
  ) {
    const current = polygon[index]!
    const previous = polygon[previousIndex]!

    if (isPointOnSegment(point, previous, current)) {
      return true
    }

    const crossesRay =
      current.y > point.y !== previous.y > point.y &&
      point.x <
        ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x

    if (crossesRay) {
      inside = !inside
    }
  }

  return inside
}

function polygonCentroid(points: readonly MapViewportPoint[]): MapViewportPoint | null {
  let twiceArea = 0
  let centerX = 0
  let centerY = 0

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    const cross = current.x * next.y - next.x * current.y

    twiceArea += cross
    centerX += (current.x + next.x) * cross
    centerY += (current.y + next.y) * cross
  }

  if (Math.abs(twiceArea) <= EPSILON) {
    return null
  }

  return {
    x: centerX / (3 * twiceArea),
    y: centerY / (3 * twiceArea),
  }
}

function polygonBounds(points: readonly MapViewportPoint[]): {
  minX: number
  minY: number
  maxX: number
  maxY: number
} {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  for (const point of points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }

  return { minX, minY, maxX, maxY }
}

function findHorizontalScanlineAnchor(
  points: readonly MapViewportPoint[],
  y: number,
  isValidAnchor: (point: MapViewportPoint) => boolean,
): MapViewportPoint | null {
  const intersections: number[] = []

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!

    if ((current.y <= y && next.y > y) || (next.y <= y && current.y > y)) {
      const ratio = (y - current.y) / (next.y - current.y)
      intersections.push(current.x + ratio * (next.x - current.x))
    }
  }

  intersections.sort((first, second) => first - second)

  let bestWidth = Number.NEGATIVE_INFINITY
  let bestAnchor: MapViewportPoint | null = null

  for (let index = 0; index + 1 < intersections.length; index += 2) {
    const left = intersections[index]!
    const right = intersections[index + 1]!
    const width = right - left

    if (width > bestWidth) {
      bestWidth = width
      bestAnchor = { x: (left + right) / 2, y }
    }
  }

  return bestAnchor && isValidAnchor(bestAnchor) ? bestAnchor : null
}

function findVerticalScanlineAnchor(
  points: readonly MapViewportPoint[],
  x: number,
  isValidAnchor: (point: MapViewportPoint) => boolean,
): MapViewportPoint | null {
  const intersections: number[] = []

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!

    if ((current.x <= x && next.x > x) || (next.x <= x && current.x > x)) {
      const ratio = (x - current.x) / (next.x - current.x)
      intersections.push(current.y + ratio * (next.y - current.y))
    }
  }

  intersections.sort((first, second) => first - second)

  let bestHeight = Number.NEGATIVE_INFINITY
  let bestAnchor: MapViewportPoint | null = null

  for (let index = 0; index + 1 < intersections.length; index += 2) {
    const top = intersections[index]!
    const bottom = intersections[index + 1]!
    const height = bottom - top

    if (height > bestHeight) {
      bestHeight = height
      bestAnchor = { x, y: (top + bottom) / 2 }
    }
  }

  return bestAnchor && isValidAnchor(bestAnchor) ? bestAnchor : null
}

function isPointInPolygonWithHoles(point: MapViewportPoint, polygon: Polygon): boolean {
  if (!isPointInPolygon(point, polygon.exterior)) {
    return false
  }

  return !polygon.holes.some((hole) => isPointInPolygon(point, hole))
}

/**
 * Sucht einen Punkt innerhalb des Polygons für die Beschriftung. Zuerst werden
 * Flächenschwerpunkt und Bounding-Box-Mitte geprüft. Bei konkaven Polygonen
 * wird anschließend ein gültiger Punkt über eine Scanline bestimmt. Innere
 * Löcher werden bei allen Kandidaten berücksichtigt.
 */
function findLabelAnchor(polygon: Polygon): MapViewportPoint | null {
  const points = polygon.exterior

  if (points.length < 3) {
    return null
  }

  const isValidAnchor = (point: MapViewportPoint): boolean =>
    isPointInPolygonWithHoles(point, polygon)
  const centroid = polygonCentroid(points)

  if (centroid && isValidAnchor(centroid)) {
    return centroid
  }

  const bounds = polygonBounds(points)
  const boundsCenter = {
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2,
  }

  if (isValidAnchor(boundsCenter)) {
    return boundsCenter
  }

  return (
    findHorizontalScanlineAnchor(points, boundsCenter.y, isValidAnchor) ??
    findVerticalScanlineAnchor(points, boundsCenter.x, isValidAnchor)
  )
}

interface AreaPolygonLabel {
  readonly polygon: Polygon
  readonly label: Text
}

/**
 * Zeichnet alle Callout-Polygone über dem Radar und beschriftet sie mit ihrem
 * Namen. Alle Koordinaten werden ausschließlich über den übergebenen
 * MapViewport umgerechnet.
 */
export class CalloutContainer extends Container {
  private readonly labels: AreaPolygonLabel[] = []
  private readonly graphics = new Graphics()
  private disposed = false

  constructor(areas: readonly MapArea[]) {
    super()

    this.addChild(this.graphics)

    for (const area of areas) {
      for (const polygon of area.polygons) {
        const label = new Text({
          text: area.name,
          anchor: 0.5,
          style: {
            fill: LABEL_COLOR,
            fontFamily: 'Instrument Sans Variable, system-ui, sans-serif',
            fontSize: LABEL_FONT_SIZE_MIN,
            fontWeight: '600',
            align: 'center',
            wordWrap: true,
            wordWrapWidth: LABEL_WIDTH_MIN,
            stroke: {
              color: LABEL_STROKE_COLOR,
              width: LABEL_STROKE_WIDTH,
            },
          },
        })

        this.labels.push({ polygon, label })
        this.addChild(label)
      }
    }

    this.visible = false
  }

  render(viewport: MapViewport): void {
    if (this.disposed) {
      return
    }

    this.graphics.clear()

    const fontSize = Math.round(
      Math.max(
        LABEL_FONT_SIZE_MIN,
        Math.min(LABEL_FONT_SIZE_MAX, viewport.displayWidth * LABEL_FONT_SIZE_RATIO),
      ),
    )
    const labelWrapWidth = Math.max(LABEL_WIDTH_MIN, viewport.displayWidth * LABEL_WIDTH_RATIO)

    for (const { polygon, label } of this.labels) {
      if (polygon.exterior.length < 3) {
        label.visible = false
        continue
      }

      const screenPoints = polygon.exterior.map((point) => viewport.normalizedToScreen(point))

      this.graphics.poly(
        screenPoints.flatMap((point) => [point.x, point.y]),
        true,
      )

      for (const hole of polygon.holes) {
        const screenHole = hole.map((point) => viewport.normalizedToScreen(point))

        this.graphics.poly(
          screenHole.flatMap((point) => [point.x, point.y]),
          true,
        )
        this.graphics.cut()
      }

      this.graphics.fill({ color: FILL_COLOR, alpha: FILL_ALPHA })
      this.graphics.stroke({ width: STROKE_WIDTH, color: STROKE_COLOR, alpha: STROKE_ALPHA })

      const anchor = findLabelAnchor(polygon)

      if (!anchor) {
        label.visible = false
        continue
      }

      const screenAnchor = viewport.normalizedToScreen(anchor)
      label.style.fontSize = fontSize
      label.style.wordWrapWidth = labelWrapWidth
      label.visible = true

      const halfLabelWidth = label.width / 2
      const halfLabelHeight = label.height / 2

      label.position.set(
        clamp(
          screenAnchor.x,
          viewport.offsetX + halfLabelWidth,
          viewport.offsetX + viewport.displayWidth - halfLabelWidth,
        ),
        clamp(
          screenAnchor.y,
          viewport.offsetY + halfLabelHeight,
          viewport.offsetY + viewport.displayHeight - halfLabelHeight,
        ),
      )
    }

    this.visible = true
  }

  override destroy(options?: DestroyOptions): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.graphics.destroy()

    for (const { label } of this.labels) {
      label.destroy({ style: true })
    }

    this.labels.length = 0
    super.destroy({ children: false })
  }
}
