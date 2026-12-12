import model from '../models/index.js';
import type { TeamResponse } from '../types.js';
import buildTeamResponse from './buildTeamResponse.js';

export default async ({ userId }: { userId: string }): Promise<TeamResponse[]> => {
    const teams = await model.findTeamsByMember({ userId });

    return Promise.all(teams.map((team) => buildTeamResponse(team)));
};
