import { Bot } from '../../domain/entities/strategy/Bot'
import { Step } from '../../domain/entities/strategy/Step'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import { Utility } from '../../domain/valueObjects/Utility'
import type { StrategyData } from '../models/StrategyData'

/**
 * Erzeugt aus gemappten Strategiedaten die vollständige Domain-Strategy.
 */
export class CreateStrategyEntityUseCase {
  execute(data: StrategyData): Strategy {
    return new Strategy(
      data.id,
      data.name,
      data.mapId,
      new Team(
        data.team.id,
        data.team.side,
        data.team.players.map(
          (player) => new TeamPlayer(player.id, player.name, player.color, player.utilities),
        ),
      ),
      data.bots.map((bot) => new Bot(bot.id, bot.name)),
      data.steps.map(
        (step) =>
          new Step(
            step.id,
            step.name,
            step.order,
            step.playerPositions.map(
              (entry) =>
                new PlayerPosition(
                  entry.playerId,
                  entry.position ? new Position(entry.position.x, entry.position.y) : null,
                ),
            ),
            step.botPositions.map(
              (entry) =>
                new BotPosition(entry.botId, new Position(entry.position.x, entry.position.y)),
            ),
            step.utilities.map(
              (utility) =>
                new Utility(
                  utility.id,
                  utility.type,
                  new Position(utility.position.x, utility.position.y),
                  utility.playerId,
                ),
            ),
          ),
      ),
      data.createdAt,
      data.updatedAt,
      data.version,
    )
  }
}
