import type { FederatedPointerEvent } from 'pixi.js'

import type { MapController } from '../../../interface-adapters/controllers/MapController'
import type { PixiApp } from '../PixiApp'

/**
 * Registriert die PixiJS-Events und leitet ausschließlich die rohen
 * Bildschirmkoordinaten an den MapController weiter. Koordinatenumrechnung,
 * Silhouettenprüfung und Callout-Erkennung bleiben beim Interface-Adapter.
 */
export class PixiMapController {
  private readonly app: PixiApp
  private readonly mapController: MapController
  private attached = false

  constructor(app: PixiApp, mapController: MapController) {
    this.app = app
    this.mapController = mapController
  }

  attach(): void {
    if (this.attached) {
      return
    }

    const { stage, screen } = this.app

    stage.eventMode = 'static'
    stage.hitArea = screen
    stage.on('pointerdown', this.onPointerDown)
    stage.on('pointermove', this.onPointerMove)
    stage.on('pointerup', this.onPointerUp)
    stage.on('pointerupoutside', this.onPointerUp)
    this.attached = true
  }

  detach(): void {
    if (!this.attached) {
      return
    }

    const { stage } = this.app

    stage.off('pointerdown', this.onPointerDown)
    stage.off('pointermove', this.onPointerMove)
    stage.off('pointerup', this.onPointerUp)
    stage.off('pointerupoutside', this.onPointerUp)
    this.mapController.handlePointerUp()
    this.attached = false
  }

  destroy(): void {
    this.detach()
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0) {
      return
    }

    event.stopPropagation()
    this.mapController.handlePointerDown({ x: event.global.x, y: event.global.y }, event.button)
  }

  private readonly onPointerMove = (event: FederatedPointerEvent): void => {
    event.stopPropagation()
    this.mapController.handlePointerMove({ x: event.global.x, y: event.global.y })
  }

  private readonly onPointerUp = (event: FederatedPointerEvent): void => {
    event.stopPropagation()
    this.mapController.handlePointerUp()
  }
}
