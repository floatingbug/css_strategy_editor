import model from '../models/index.js';

export default async ({ userId }: { userId: string }): Promise<string[]> => {
    return model.findTeamIdsByMember({ userId });
};
