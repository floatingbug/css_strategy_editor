import { describe, expect, it } from 'vitest'

import en from '@/locales/en.json'
import de from '@/locales/de.json'

import { BUY_MENU_BUDGET, BUY_MENU_CATEGORIES } from './buyMenuItems'

const deMenu = de.editor.buyMenu
const enMenu = en.editor.buyMenu
const deItems = deMenu.items as Record<string, string>
const enItems = enMenu.items as Record<string, string>
const deCategories = deMenu.categories as Record<string, string>
const enCategories = enMenu.categories as Record<string, string>

describe('buyMenuItems', () => {
  it('startet mit einem positiven Budget', () => {
    expect(BUY_MENU_BUDGET).toBeGreaterThan(0)
  })

  it('hat eindeutige Item-IDs und gültige Preise', () => {
    const items = BUY_MENU_CATEGORIES.flatMap((category) => category.items)

    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)

    for (const item of items) {
      expect(item.price).toBeGreaterThan(0)
    }
  })

  it('hat für alle Kategorien und Items deutsche und englische Übersetzungen', () => {
    for (const category of BUY_MENU_CATEGORIES) {
      expect(deCategories[category.id]).toBeTruthy()
      expect(enCategories[category.id]).toBeTruthy()

      for (const item of category.items) {
        expect(deItems[item.id]).toBeTruthy()
        expect(enItems[item.id]).toBeTruthy()
      }
    }
  })

  it('ordnet alle sechs Utility-Typen genau einmal zu', () => {
    const utilities = BUY_MENU_CATEGORIES.flatMap((category) => category.items)
      .map((item) => item.utility)
      .filter((utility) => utility !== undefined)

    expect(utilities.sort()).toEqual(['decoy', 'flashbang', 'he', 'incendiary', 'molotov', 'smoke'])
  })
})
