export interface MapViewportPoint {
  readonly x: number
  readonly y: number
}

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than 0`)
  }
}

function assertFinitePoint(point: MapViewportPoint, name: string): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError(`${name} must contain finite coordinates`)
  }
}

/**
 * Berechnet die Einpassung der Map in die Pixi-Zeichenfläche.
 *
 * Die Map wird proportional skaliert und zentriert. Normalisierte Koordinaten
 * werden ohne Clamping umgerechnet; Werte außerhalb von 0..1 liegen damit
 * außerhalb der dargestellten Map.
 */
export class MapViewport {
  readonly scale: number
  readonly displayWidth: number
  readonly displayHeight: number
  readonly offsetX: number
  readonly offsetY: number

  constructor(screenWidth: number, screenHeight: number, mapWidth: number, mapHeight: number) {
    assertPositiveFinite(screenWidth, 'screenWidth')
    assertPositiveFinite(screenHeight, 'screenHeight')
    assertPositiveFinite(mapWidth, 'mapWidth')
    assertPositiveFinite(mapHeight, 'mapHeight')

    this.scale = Math.min(screenWidth / mapWidth, screenHeight / mapHeight)
    this.displayWidth = mapWidth * this.scale
    this.displayHeight = mapHeight * this.scale
    this.offsetX = (screenWidth - this.displayWidth) / 2
    this.offsetY = (screenHeight - this.displayHeight) / 2
  }

  normalizedToScreen(position: MapViewportPoint): MapViewportPoint {
    assertFinitePoint(position, 'position')

    return {
      x: this.offsetX + position.x * this.displayWidth,
      y: this.offsetY + position.y * this.displayHeight,
    }
  }

  screenToNormalized(point: MapViewportPoint): MapViewportPoint {
    assertFinitePoint(point, 'point')

    return {
      x: (point.x - this.offsetX) / this.displayWidth,
      y: (point.y - this.offsetY) / this.displayHeight,
    }
  }
}
