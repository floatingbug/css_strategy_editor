import type { UtilityType } from './Utility'

export type PlayerAction =
  | {
      readonly type: 'throw_utility'
      readonly playerId: string
      readonly utilityType: UtilityType
      readonly placedUtilityId?: string
    }
  | {
      readonly type: 'fire_weapon'
      readonly playerId: string
      readonly weaponId: string
      readonly shots: number
    }
  | {
      readonly type: 'take_damage'
      readonly playerId: string
      readonly healthDamage: number
      readonly armorDamage: number
    }
  | {
      readonly type: 'reload'
      readonly playerId: string
      readonly weaponId: string
    }
  | {
      readonly type: 'buy_weapon'
      readonly playerId: string
      readonly weaponId: string
    }
  | {
      readonly type: 'buy_utility'
      readonly playerId: string
      readonly utilityType: UtilityType
      readonly amount?: number
    }
  | { readonly type: 'buy_armor'; readonly playerId: string }
  | { readonly type: 'buy_helmet'; readonly playerId: string }
  | { readonly type: 'buy_defuse_kit'; readonly playerId: string }
