import type { PublicUser } from '../../../types/user.js';
import type { TeamDocument, TeamResponse } from '../types.js';

export default (document: TeamDocument, users: PublicUser[]): TeamResponse => {
    const usersById = new Map(users.map((user) => [user.id, user]));

    return {
        id: document._id,
        name: document.name,
        ownerId: String(document.ownerId),
        members: document.members.flatMap((member) => {
            const user = usersById.get(String(member.userId));

            if (!user) {
                return [];
            }

            return [{
                userId: String(member.userId),
                userNumber: user.userNumber,
                name: user.name,
                email: user.email,
                role: member.role,
                joinedAt: member.joinedAt.toISOString(),
            }];
        }),
        createdAt: document.createdAt.toISOString(),
        updatedAt: document.updatedAt.toISOString(),
        version: document.version,
    };
};
