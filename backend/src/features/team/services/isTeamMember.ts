import model from '../models/index.js';

export default async ({
    teamId,
    userId,
}: {
    teamId: string;
    userId: string;
}): Promise<boolean> => {
    const team = await model.findTeamById({ teamId });

    return Boolean(team?.members.some((member) => String(member.userId) === userId));
};
