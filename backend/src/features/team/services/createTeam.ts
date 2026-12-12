import { randomUUID } from 'node:crypto';

import { ObjectId } from '../../../db/mongo.js';
import model from '../models/index.js';
import type { TeamDocument, TeamInput, TeamResponse } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';
import validateTeamName from './validateTeamName.js';

export default async ({
    ownerId,
    input,
}: {
    ownerId: string;
    input: TeamInput;
}): Promise<TeamResponse> => {
    const now = new Date();
    const document: Omit<TeamDocument, 'ownerId'> = {
        _id: `team-${randomUUID()}`,
        name: validateTeamName(input.name),
        members: [
            {
                userId: new ObjectId(ownerId),
                role: 'owner',
                joinedAt: now,
            },
        ],
        createdAt: now,
        updatedAt: now,
        version: 1,
    };

    const team = await model.createTeam({ ownerId, team: document });

    return buildTeamResponse(team);
};
