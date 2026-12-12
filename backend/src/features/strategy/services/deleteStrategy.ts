import { AppError } from '../../../types/errors.js';
import model from '../models/index.js';
import assertStrategyAccess from './assertStrategyAccess.js';

export default async ({
    strategyId,
    userId,
}: {
    strategyId: string;
    userId: string;
}): Promise<void> => {
    const strategy = await model.findStrategyById({ strategyId });

    if (!strategy) {
        throw new AppError(404, 'Strategy not found');
    }

    await assertStrategyAccess({ strategy, userId });
    await model.deleteStrategy({ strategyId });
};
