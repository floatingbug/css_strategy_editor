import { apiFetch } from '@/shared/api/apiFetch'
import type { EquipmentCatalog } from '@/shared/api/types'

export function getEquipmentCatalogApi(): Promise<EquipmentCatalog> {
  return apiFetch<EquipmentCatalog>('/equipment/catalog')
}
