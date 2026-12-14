import type { Rectangle } from 'pixi.js'

import { dust2 } from '../../../maps/definitions/dust2'
import { MapContainer } from './MapContainer'
import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

export class Dust2Container extends MapContainer {
  constructor(screen: Rectangle, playersContainer: PlayersContainer, botsContainer: BotsContainer) {
    super(dust2, screen, playersContainer, botsContainer)
  }
}
