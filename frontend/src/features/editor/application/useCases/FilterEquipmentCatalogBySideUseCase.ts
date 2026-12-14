import type { EquipmentCatalog } from '@/shared/api/types'

import type { TeamSide } from '../../domain/entities/strategy/Team'

function isVisible(
  side: EquipmentCatalog['categories'][number]['items'][number]['side'],
  teamSide: TeamSide,
): boolean {
  return side === 'both' || side === teamSide
}

/**
 * Filtert den Ausrüstungs-Katalog auf die Items, die die Team-Seite kaufen
 * darf. Kategorien ohne sichtbare Items entfallen.
 */
export class FilterEquipmentCatalogBySideUseCase {
  execute(catalog: EquipmentCatalog, side: TeamSide): EquipmentCatalog {
    return {
      startingMoney: catalog.startingMoney,
      categories: catalog.categories
        .map((category) => ({
          id: category.id,
          items: category.items.filter((item) => isVisible(item.side, side)),
        }))
        .filter((category) => category.items.length > 0),
    }
  }
}
