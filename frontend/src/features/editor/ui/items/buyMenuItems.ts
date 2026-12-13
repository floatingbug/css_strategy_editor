import type { UtilityType } from '../../domain/valueObjects/Utility'

export type BuyMenuCategoryId = 'utilities' | 'weapons' | 'armor' | 'equipment'

export interface BuyMenuItem {
  readonly id: string
  readonly price: number
  readonly utility?: UtilityType
}

export interface BuyMenuCategory {
  readonly id: BuyMenuCategoryId
  readonly items: readonly BuyMenuItem[]
}

/**
 * Fallback-Budget, wenn für den Spieler noch kein Zustand vorliegt. Das
 * tatsächliche Budget kommt aus `PlayerState.money`.
 */
export const BUY_MENU_BUDGET = 800

export const BUY_MENU_CATEGORIES: readonly BuyMenuCategory[] = [
  {
    id: 'utilities',
    items: [
      { id: 'smoke', price: 300, utility: 'smoke' },
      { id: 'flashbang', price: 200, utility: 'flashbang' },
      { id: 'he', price: 300, utility: 'he' },
      { id: 'molotov', price: 400, utility: 'molotov' },
      { id: 'incendiary', price: 600, utility: 'incendiary' },
      { id: 'decoy', price: 50, utility: 'decoy' },
    ],
  },
  {
    id: 'weapons',
    items: [
      { id: 'glock', price: 200 },
      { id: 'mp9', price: 1250 },
      { id: 'ak47', price: 2700 },
      { id: 'm4a1s', price: 2900 },
      { id: 'deagle', price: 700 },
      { id: 'awp', price: 4750 },
    ],
  },
  {
    id: 'armor',
    items: [
      { id: 'kevlar', price: 650 },
      { id: 'kevlarHelmet', price: 1000 },
    ],
  },
  {
    id: 'equipment',
    items: [
      { id: 'defuseKit', price: 400 },
      { id: 'zeus', price: 200 },
    ],
  },
]
