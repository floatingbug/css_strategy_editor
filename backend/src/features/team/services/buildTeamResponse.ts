import userServices from '../../user/services/index.js';
import type { TeamDocument, TeamResponse } from '../types.js';
import toTeamResponse from './toTeamResponse.js';

export default async (document: TeamDocument): Promise<TeamResponse> => {
    const users = await userServices.findByIds({
        userIds: document.members.map((member) => String(member.userId)),
    });

    return toTeamResponse(document, users);
};
