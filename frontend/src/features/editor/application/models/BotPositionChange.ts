import type { Position } from '../../domain/valueObjects/Position'

/**
 * Ergebnis eines abgeschlossenen Bot-Drags. Der Editor speichert die Position
 * und übernimmt anschließend den frischen Strategie-Stand.
 */
export interface BotPositionChange {
  readonly botId: string
  readonly position: Position
}
