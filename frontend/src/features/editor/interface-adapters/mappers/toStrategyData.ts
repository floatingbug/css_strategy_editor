import type { Strategy as StrategyDto } from '@/shared/api/types'

import type { StrategyData } from '../../application/models/StrategyData'

/**
 * Wandelt den API-DTO in reine Application-Daten um. Es werden bewusst keine
 * Domain-Entities oder Value Objects erzeugt.
 */
export function toStrategyData(dto: StrategyDto): StrategyData {
  return {
    id: dto.id,
    name: dto.name,
    mapId: dto.mapId,
    team: {
      id: dto.team.id,
      side: dto.team.side,
      players: dto.team.players.map((player) => ({
        id: player.id,
        name: player.name,
        color: player.color,
        utilities: player.utilities ?? [],
      })),
    },
    bots: dto.bots.map((bot) => ({
      id: bot.id,
      name: bot.name,
    })),
    steps: dto.steps.map((step) => ({
      id: step.id,
      name: step.name,
      order: step.order,
      playerPositions: step.playerPositions.map((entry) => ({
        playerId: entry.playerId,
        position: entry.position
          ? {
              x: entry.position.x,
              y: entry.position.y,
            }
          : null,
      })),
      botPositions: step.botPositions.map((entry) => ({
        botId: entry.botId,
        position: {
          x: entry.position.x,
          y: entry.position.y,
        },
      })),
      utilities: step.utilities.map((utility) => ({
        id: utility.id,
        type: utility.type,
        position: {
          x: utility.position.x,
          y: utility.position.y,
        },
        playerId: utility.playerId,
      })),
    })),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    version: dto.version,
  }
}
