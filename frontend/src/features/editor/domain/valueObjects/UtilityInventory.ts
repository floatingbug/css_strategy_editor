import type { UtilityType } from './Utility'

export class UtilityInventory {
  constructor(
    readonly type: UtilityType,
    readonly amount: number,
  ) {}
}
