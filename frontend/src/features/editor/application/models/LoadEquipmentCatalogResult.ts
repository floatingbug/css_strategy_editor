import type { EquipmentCatalog } from '@/shared/api/types'

export type LoadEquipmentCatalogResult =
  | {
      readonly catalog: EquipmentCatalog
      readonly errorKey: null
    }
  | {
      readonly catalog: null
      readonly errorKey: string
    }
