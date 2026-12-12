import teamServices from '../../team/services/index.js';
import model from '../models/index.js';
import type { StrategySummary } from '../types.js';
import toStrategySummary from './toStrategySummary.js';

export default async ({
    userId,
}: {
    userId: string;
}): Promise<StrategySummary[]> => {
    const teamIds = await teamServices.getTeamIdsForUser({ userId });
    const documents = await model.findStrategiesForUser({ ownerId: userId, teamIds });

    return documents.map(toStrategySummary);
};
