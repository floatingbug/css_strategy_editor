import type { UtilityInventory } from '../../valueObjects/UtilityInventory'
import type { WeaponInventory } from '../../valueObjects/WeaponInventory'

/**
 * Zustand eines Bots zu Beginn eines Schritts. Bots verwenden dieselben
 * veränderlichen Werte wie Spieler.
 */
export class BotState {
  constructor(
    readonly botId: string,
    readonly health: number,
    readonly armor: number,
    readonly money: number,
    readonly helmet: boolean,
    readonly defuseKit: boolean,
    readonly weapons: readonly WeaponInventory[],
    readonly utilities: readonly UtilityInventory[],
    readonly activeWeaponId: string | null,
  ) {}
}
