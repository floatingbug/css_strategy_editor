import type { EquipmentItem } from '../types.js';
import { CATALOG_DEFINITION } from './catalogDefinition.js';
import { toItem } from './getCatalog.js';

/**
 * Liefert ein Katalog-Item inklusive Preis und Kauf-Actions anhand seiner ID.
 */
export default function findEquipmentItem(itemId: string): EquipmentItem | undefined {
    const entry = CATALOG_DEFINITION
        .flatMap((category) => category.entries)
        .find((candidate) => candidate.id === itemId);

    return entry ? toItem(entry) : undefined;
}
