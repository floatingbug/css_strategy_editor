import type { Rectangle } from 'pixi.js'

import { mirage } from '../../../maps/definitions/mirage'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

export class MirageContainer extends MapContainer {
  constructor(screen: Rectangle, playerContainer: PlayerContainer) {
    super(mirage, screen, playerContainer)
  }
}
