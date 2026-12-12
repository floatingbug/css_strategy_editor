import { getDb, ObjectId } from '../../../db/mongo.js';
import type { UserDocument } from '../../../types/user.js';

export default async ({ userIds }: { userIds: string[] }): Promise<UserDocument[]> => {
    if (userIds.length === 0) {
        return [];
    }

    return getDb()
        .collection<UserDocument>('users')
        .find({ _id: { $in: userIds.map((userId) => new ObjectId(userId)) } })
        .toArray();
};
