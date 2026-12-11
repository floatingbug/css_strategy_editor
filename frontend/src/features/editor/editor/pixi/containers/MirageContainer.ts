import type { Rectangle } from 'pixi.js'

import { mirage } from '../../../maps/definitions/mirage'
import type { CalloutContainer } from './CalloutContainer'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

export class MirageContainer extends MapContainer {
  constructor(
    screen: Rectangle,
    calloutContainer: CalloutContainer,
    playerContainer: PlayerContainer,
  ) {
    super(mirage, screen, calloutContainer, playerContainer)
  }
}
