import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import type { StrategyResponse } from '../types.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import toStrategyResponse from './toStrategyResponse.js';

export default async ({
    strategyId,
    userId,
}: {
    strategyId: string;
    userId: string;
}): Promise<StrategyResponse> => {
    const document = await model.findStrategyById({ strategyId });

    if (!document) {
        throw new AppError(404, 'Strategy not found');
    }

    await assertStrategyAccess({ strategy: document, userId });

    return toStrategyResponse(document);
};
