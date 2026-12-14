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
        position: entry.position
          ? {
              x: entry.position.x,
              y: entry.position.y,
            }
          : null,
      })),
      utilities: step.utilities.map((utility) => ({
        id: utility.id,
        type: utility.type,
        position: {
          x: utility.position.x,
          y: utility.position.y,
        },
        landingPosition: utility.landingPosition
          ? {
              x: utility.landingPosition.x,
              y: utility.landingPosition.y,
            }
          : undefined,
        playerId: utility.playerId,
      })),
      playerStates: (step.playerStates ?? []).map((state) => ({
        playerId: state.playerId,
        health: state.health,
        armor: state.armor,
        money: state.money,
        helmet: state.helmet,
        defuseKit: state.defuseKit,
        weapons: state.weapons.map((weapon) => ({
          weaponId: weapon.weaponId,
          ammoInMagazine: weapon.ammoInMagazine,
          ammoInReserve: weapon.ammoInReserve,
        })),
        utilities: state.utilities.map((utility) => ({
          type: utility.type,
          amount: utility.amount,
        })),
        activeWeaponId: state.activeWeaponId,
      })),
      botStates: (step.botStates ?? []).map((state) => ({
        botId: state.botId,
        health: state.health,
        armor: state.armor,
        money: state.money,
        helmet: state.helmet,
        defuseKit: state.defuseKit,
        weapons: state.weapons.map((weapon) => ({
          weaponId: weapon.weaponId,
          ammoInMagazine: weapon.ammoInMagazine,
          ammoInReserve: weapon.ammoInReserve,
        })),
        utilities: state.utilities.map((utility) => ({
          type: utility.type,
          amount: utility.amount,
        })),
        activeWeaponId: state.activeWeaponId,
      })),
      actions: (step.actions ?? []).map((action) => ({ ...action })),
    })),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    version: dto.version,
  }
}
