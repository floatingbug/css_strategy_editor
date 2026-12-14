import { Bot } from '../../domain/entities/strategy/Bot'
import { BotState } from '../../domain/entities/strategy/BotState'
import { PlayerState } from '../../domain/entities/strategy/PlayerState'
import { Step } from '../../domain/entities/strategy/Step'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import { Utility } from '../../domain/valueObjects/Utility'
import { UtilityInventory } from '../../domain/valueObjects/UtilityInventory'
import { WeaponInventory } from '../../domain/valueObjects/WeaponInventory'
import type { StrategyData } from '../models/StrategyData'

function toWeapons(
  weapons: readonly { weaponId: string; ammoInMagazine: number; ammoInReserve: number }[],
): WeaponInventory[] {
  return weapons.map(
    (weapon) => new WeaponInventory(weapon.weaponId, weapon.ammoInMagazine, weapon.ammoInReserve),
  )
}

function toUtilityInventory(
  utilities: readonly { type: UtilityInventory['type']; amount: number }[],
): UtilityInventory[] {
  return utilities.map((utility) => new UtilityInventory(utility.type, utility.amount))
}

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
        data.team.players.map((player) => new TeamPlayer(player.id, player.name, player.color)),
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
                new BotPosition(
                  entry.botId,
                  entry.position ? new Position(entry.position.x, entry.position.y) : null,
                ),
            ),
            step.utilities.map(
              (utility) =>
                new Utility(
                  utility.id,
                  utility.type,
                  new Position(utility.position.x, utility.position.y),
                  utility.playerId,
                  utility.landingPosition
                    ? new Position(utility.landingPosition.x, utility.landingPosition.y)
                    : undefined,
                ),
            ),
            step.playerStates.map(
              (state) =>
                new PlayerState(
                  state.playerId,
                  state.health,
                  state.armor,
                  state.money,
                  state.helmet,
                  state.defuseKit,
                  toWeapons(state.weapons),
                  toUtilityInventory(state.utilities),
                  state.activeWeaponId,
                ),
            ),
            step.botStates.map(
              (state) =>
                new BotState(
                  state.botId,
                  state.health,
                  state.armor,
                  state.money,
                  state.helmet,
                  state.defuseKit,
                  toWeapons(state.weapons),
                  toUtilityInventory(state.utilities),
                  state.activeWeaponId,
                ),
            ),
            step.actions,
          ),
      ),
      data.createdAt,
      data.updatedAt,
      data.version,
    )
  }
}
