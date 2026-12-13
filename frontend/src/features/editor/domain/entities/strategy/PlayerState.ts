import type { UtilityInventory } from '../../valueObjects/UtilityInventory'
import type { WeaponInventory } from '../../valueObjects/WeaponInventory'

/**
 * Vollständiger Spielerzustand zu Beginn eines Schritts. Die Werte werden aus
 * den Actions des vorherigen Schritts abgeleitet.
 */
export class PlayerState {
  constructor(
    readonly playerId: string,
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
