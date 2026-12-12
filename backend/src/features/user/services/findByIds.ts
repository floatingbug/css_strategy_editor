import type { PublicUser } from '../../../types/user.js';
import model from '../models/index.js';
import toPublicUser from './toPublicUser.js';

export default async ({
    userIds,
}: {
    userIds: string[];
}): Promise<PublicUser[]> => {
    const users = await model.findByIds({ userIds });

    return users.map(toPublicUser);
};
