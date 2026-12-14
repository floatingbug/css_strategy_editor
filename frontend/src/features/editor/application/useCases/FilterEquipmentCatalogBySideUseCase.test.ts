import { describe, expect, it } from 'vitest'

import type { EquipmentCatalog } from '@/shared/api/types'

import { FilterEquipmentCatalogBySideUseCase } from './FilterEquipmentCatalogBySideUseCase'

function catalog(): EquipmentCatalog {
  return {
    startingMoney: 800,
    categories: [
      {
        id: 'utilities',
        items: [
          {
            id: 'smoke',
            price: 300,
            side: 'both',
            purchases: [{ type: 'buy_utility', utilityType: 'smoke' }],
          },
          {
            id: 'molotov',
            price: 400,
            side: 'T',
            purchases: [{ type: 'buy_utility', utilityType: 'molotov' }],
          },
          {
            id: 'incendiary',
            price: 600,
            side: 'CT',
            purchases: [{ type: 'buy_utility', utilityType: 'incendiary' }],
          },
        ],
      },
      {
        id: 'rifles',
        items: [
          {
            id: 'ak47',
            price: 2700,
            side: 'T',
            purchases: [{ type: 'buy_weapon', weaponId: 'ak47' }],
          },
          {
            id: 'm4a4',
            price: 3100,
            side: 'CT',
            purchases: [{ type: 'buy_weapon', weaponId: 'm4a4' }],
          },
          {
            id: 'awp',
            price: 4750,
            side: 'both',
            purchases: [{ type: 'buy_weapon', weaponId: 'awp' }],
          },
        ],
      },
      {
        id: 'equipment',
        items: [
          { id: 'defuseKit', price: 400, side: 'CT', purchases: [{ type: 'buy_defuse_kit' }] },
        ],
      },
    ],
  }
}

function itemIds(result: EquipmentCatalog): string[] {
  return result.categories.flatMap((category) => category.items.map((item) => item.id))
}

describe('FilterEquipmentCatalogBySideUseCase', () => {
  const useCase = new FilterEquipmentCatalogBySideUseCase()

  it('zeigt der T-Seite nur ihre Waffen', () => {
    const result = useCase.execute(catalog(), 'T')

    expect(itemIds(result)).toEqual(['smoke', 'molotov', 'ak47', 'awp'])
  })

  it('zeigt der CT-Seite nur ihre Waffen', () => {
    const result = useCase.execute(catalog(), 'CT')

    expect(itemIds(result)).toEqual(['smoke', 'incendiary', 'm4a4', 'awp', 'defuseKit'])
  })

  it('entfernt Kategorien ohne sichtbare Items', () => {
    const result = useCase.execute(catalog(), 'T')

    expect(result.categories.map((category) => category.id)).toEqual(['utilities', 'rifles'])
  })

  it('behält das Startbudget und die Reihenfolge der Kategorien', () => {
    const result = useCase.execute(catalog(), 'CT')

    expect(result.startingMoney).toBe(800)
    expect(result.categories.map((category) => category.id)).toEqual([
      'utilities',
      'rifles',
      'equipment',
    ])
  })
})
