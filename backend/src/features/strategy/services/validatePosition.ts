import { AppError } from '../../../types/errors.js';
import type { StrategyPosition } from '../types.js';

export default function validatePosition(position: StrategyPosition): void {
    const valid = Number.isFinite(position.x)
        && position.x >= 0
        && position.x <= 1
        && Number.isFinite(position.y)
        && position.y >= 0
        && position.y <= 1;

    if (!valid) {
        throw new AppError(400, 'position muss normalisierte Koordinaten zwischen 0 und 1 enthalten');
    }
}
