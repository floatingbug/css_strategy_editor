export interface MapViewportPoint {
  readonly x: number
  readonly y: number
}

interface MapViewportState {
  readonly zoom: number
  readonly offsetX: number
  readonly offsetY: number
}

const MIN_ZOOM = 1
const MAX_ZOOM = 4

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than 0`)
  }
}

function assertFiniteNumber(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number`)
  }
}

function assertFinitePoint(point: MapViewportPoint, name: string): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError(`${name} must contain finite coordinates`)
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function clampOffset(offset: number, displaySize: number, screenSize: number): number {
  if (displaySize <= screenSize) {
    return (screenSize - displaySize) / 2
  }

  return clamp(offset, screenSize - displaySize, 0)
}

/**
 * Berechnet die Einpassung der Map in die Pixi-Zeichenfläche.
 *
 * Die Map wird proportional skaliert und zentriert. Der Zoomfaktor ist relativ
 * zur eingepassten Ansicht (1 = ganze Map sichtbar). Normalisierte Koordinaten
 * werden ohne Clamping umgerechnet; Werte außerhalb von 0..1 liegen damit
 * außerhalb der dargestellten Map.
 */
export class MapViewport {
  readonly scale: number
  readonly displayWidth: number
  readonly displayHeight: number
  readonly offsetX: number
  readonly offsetY: number
  readonly zoom: number
  private readonly screenWidth: number
  private readonly screenHeight: number
  private readonly mapWidth: number
  private readonly mapHeight: number

  constructor(
    screenWidth: number,
    screenHeight: number,
    mapWidth: number,
    mapHeight: number,
    state?: MapViewportState,
  ) {
    assertPositiveFinite(screenWidth, 'screenWidth')
    assertPositiveFinite(screenHeight, 'screenHeight')
    assertPositiveFinite(mapWidth, 'mapWidth')
    assertPositiveFinite(mapHeight, 'mapHeight')

    const requestedZoom = state?.zoom ?? MIN_ZOOM

    assertPositiveFinite(requestedZoom, 'zoom')

    this.screenWidth = screenWidth
    this.screenHeight = screenHeight
    this.mapWidth = mapWidth
    this.mapHeight = mapHeight
    this.zoom = clamp(requestedZoom, MIN_ZOOM, MAX_ZOOM)

    const fitScale = Math.min(screenWidth / mapWidth, screenHeight / mapHeight)

    this.scale = fitScale * this.zoom
    this.displayWidth = mapWidth * this.scale
    this.displayHeight = mapHeight * this.scale

    if (state) {
      assertFiniteNumber(state.offsetX, 'offsetX')
      assertFiniteNumber(state.offsetY, 'offsetY')
      this.offsetX = clampOffset(state.offsetX, this.displayWidth, screenWidth)
      this.offsetY = clampOffset(state.offsetY, this.displayHeight, screenHeight)
    } else {
      this.offsetX = (screenWidth - this.displayWidth) / 2
      this.offsetY = (screenHeight - this.displayHeight) / 2
    }
  }

  /**
   * Gibt einen gezoomten Viewport zurück, bei dem die normalisierte Position
   * unter `focalPoint` unverändert bleibt. Der Zoom wird auf 1..4 begrenzt.
   */
  zoomAt(focalPoint: MapViewportPoint, factor: number): MapViewport {
    assertFinitePoint(focalPoint, 'focalPoint')
    assertPositiveFinite(factor, 'factor')

    const nextZoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM)

    if (nextZoom === this.zoom) {
      return this
    }

    const normalized = this.screenToNormalized(focalPoint)
    const fitScale = Math.min(this.screenWidth / this.mapWidth, this.screenHeight / this.mapHeight)
    const scale = fitScale * nextZoom
    const displayWidth = this.mapWidth * scale
    const displayHeight = this.mapHeight * scale

    return new MapViewport(this.screenWidth, this.screenHeight, this.mapWidth, this.mapHeight, {
      zoom: nextZoom,
      offsetX: focalPoint.x - normalized.x * displayWidth,
      offsetY: focalPoint.y - normalized.y * displayHeight,
    })
  }

  /**
   * Verschiebt die gezoomte Map um die angegebene Bildschirmdistanz und
   * begrenzt den Offset dabei auf die sichtbare Fläche.
   */
  panBy(deltaX: number, deltaY: number): MapViewport {
    assertFiniteNumber(deltaX, 'deltaX')
    assertFiniteNumber(deltaY, 'deltaY')

    const next = new MapViewport(
      this.screenWidth,
      this.screenHeight,
      this.mapWidth,
      this.mapHeight,
      {
        zoom: this.zoom,
        offsetX: this.offsetX + deltaX,
        offsetY: this.offsetY + deltaY,
      },
    )

    if (next.offsetX === this.offsetX && next.offsetY === this.offsetY) {
      return this
    }

    return next
  }

  /**
   * Passt den Viewport an eine neue Zeichenfläche an und behält Zoom sowie
   * angezeigten Mittelpunkt der Map bei.
   */
  withScreenSize(screenWidth: number, screenHeight: number): MapViewport {
    assertPositiveFinite(screenWidth, 'screenWidth')
    assertPositiveFinite(screenHeight, 'screenHeight')

    const center = this.screenToNormalized({
      x: this.screenWidth / 2,
      y: this.screenHeight / 2,
    })
    const fitScale = Math.min(screenWidth / this.mapWidth, screenHeight / this.mapHeight)
    const scale = fitScale * this.zoom
    const displayWidth = this.mapWidth * scale
    const displayHeight = this.mapHeight * scale

    return new MapViewport(screenWidth, screenHeight, this.mapWidth, this.mapHeight, {
      zoom: this.zoom,
      offsetX: screenWidth / 2 - center.x * displayWidth,
      offsetY: screenHeight / 2 - center.y * displayHeight,
    })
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
