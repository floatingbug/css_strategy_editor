import type { Rectangle } from 'pixi.js'

import { dust2 } from '../../../maps/definitions/dust2'
import { MapContainer } from './MapContainer'
import type { PlayersContainer } from './PlayersContainer'

export class Dust2Container extends MapContainer {
  constructor(screen: Rectangle, playersContainer: PlayersContainer) {
    super(dust2, screen, playersContainer)
  }
}
