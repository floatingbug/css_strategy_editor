import type { Rectangle } from 'pixi.js'

import { inferno } from '../../../maps/definitions/inferno'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

export class InfernoContainer extends MapContainer {
  constructor(screen: Rectangle, playerContainer: PlayerContainer) {
    super(inferno, screen, playerContainer)
  }
}
