import { getDb } from '../../../db/mongo.js';
import type { UserDocument } from '../../../types/user.js';

export default async ({ email }: { email: string }) => {
    return getDb().collection<UserDocument>('users').findOne({ email });
};
