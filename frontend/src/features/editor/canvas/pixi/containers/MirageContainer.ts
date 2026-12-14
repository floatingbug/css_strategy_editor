import type { Rectangle } from 'pixi.js'

import { mirage } from '../../../maps/definitions/mirage'
import { MapContainer } from './MapContainer'
import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

export class MirageContainer extends MapContainer {
  constructor(screen: Rectangle, playersContainer: PlayersContainer, botsContainer: BotsContainer) {
    super(mirage, screen, playersContainer, botsContainer)
  }
}
