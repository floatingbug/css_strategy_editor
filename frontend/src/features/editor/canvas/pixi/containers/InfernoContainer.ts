import type { Rectangle } from 'pixi.js'

import { inferno } from '../../../maps/definitions/inferno'
import { MapContainer } from './MapContainer'
import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

export class InfernoContainer extends MapContainer {
  constructor(screen: Rectangle, playersContainer: PlayersContainer, botsContainer: BotsContainer) {
    super(inferno, screen, playersContainer, botsContainer)
  }
}
