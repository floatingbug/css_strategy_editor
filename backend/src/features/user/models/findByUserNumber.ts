import { getDb } from '../../../db/mongo.js';
import type { UserDocument } from '../../../types/user.js';

export default async ({ userNumber }: { userNumber: number }) => {
    return getDb().collection<UserDocument>('users').findOne({ userNumber });
};
