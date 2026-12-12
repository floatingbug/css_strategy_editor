import type { Strategy as StrategyDto } from '@/shared/api/types'

import { Bot } from '../../domain/entities/strategy/Bot'
import { Step } from '../../domain/entities/strategy/Step'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'

function toPosition(position: { x: number; y: number }): Position {
  return new Position(position.x, position.y)
}

/**
 * Wandelt die Strategie-Antwort des Servers in das Domain-Entity um.
 * API-Typen bleiben im Interface-Adapter; die Domain erhält nur Entities und
 * Value Objects.
 */
export function toStrategyEntity(dto: StrategyDto): Strategy {
  return new Strategy(
    dto.id,
    dto.name,
    dto.mapId,
    new Team(
      dto.team.id,
      dto.team.side,
      dto.team.players.map((player) => new TeamPlayer(player.id, player.name)),
    ),
    dto.bots.map((bot) => new Bot(bot.id, bot.name)),
    dto.steps.map(
      (step) =>
        new Step(
          step.id,
          step.name,
          step.order,
          step.playerPositions.map(
            (entry) => new PlayerPosition(entry.playerId, toPosition(entry.position)),
          ),
          step.botPositions.map(
            (entry) => new BotPosition(entry.botId, toPosition(entry.position)),
          ),
        ),
    ),
    dto.createdAt,
    dto.updatedAt,
    dto.version,
  )
}
