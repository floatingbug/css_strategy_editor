import type { Rectangle } from 'pixi.js'

import type { SupportedMapId } from '../../../maps/definitions'
import { Dust2Container } from './Dust2Container'
import { InfernoContainer } from './InfernoContainer'
import type { MapContainer } from './MapContainer'
import { MirageContainer } from './MirageContainer'
import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

type MapContainerConstructor = new (
  screen: Rectangle,
  playersContainer: PlayersContainer,
  botsContainer: BotsContainer,
) => MapContainer

const mapContainerConstructors: Record<SupportedMapId, MapContainerConstructor> = {
  de_mirage: MirageContainer,
  de_dust2: Dust2Container,
  de_inferno: InfernoContainer,
}

/**
 * Erzeugt den passenden Map-Container für eine Strategie-Map. Unbekannte
 * Maps liefern `null`, damit die View einen verständlichen Fehler zeigen kann.
 */
export function createMapContainer(
  mapId: string,
  screen: Rectangle,
  playersContainer: PlayersContainer,
  botsContainer: BotsContainer,
): MapContainer | null {
  const Constructor: MapContainerConstructor | undefined =
    mapContainerConstructors[mapId as SupportedMapId]

  return Constructor ? new Constructor(screen, playersContainer, botsContainer) : null
}
