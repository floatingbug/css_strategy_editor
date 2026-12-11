import type { Rectangle } from 'pixi.js'

import { inferno } from '../../../maps/definitions/inferno'
import type { CalloutContainer } from './CalloutContainer'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

export class InfernoContainer extends MapContainer {
  constructor(
    screen: Rectangle,
    calloutContainer: CalloutContainer,
    playerContainer: PlayerContainer,
  ) {
    super(inferno, screen, calloutContainer, playerContainer)
  }
}
