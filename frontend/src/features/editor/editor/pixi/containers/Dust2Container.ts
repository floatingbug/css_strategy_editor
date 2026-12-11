import type { Rectangle } from 'pixi.js'

import { dust2 } from '../../../maps/definitions/dust2'
import type { CalloutContainer } from './CalloutContainer'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

export class Dust2Container extends MapContainer {
  constructor(
    screen: Rectangle,
    calloutContainer: CalloutContainer,
    playerContainer: PlayerContainer,
  ) {
    super(dust2, screen, calloutContainer, playerContainer)
  }
}
