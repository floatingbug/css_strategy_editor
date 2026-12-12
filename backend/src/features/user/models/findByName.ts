import { getDb } from '../../../db/mongo.js';
import type { UserDocument } from '../../../types/user.js';

export default async ({ name }: { name: string }) => {
    return getDb().collection<UserDocument>('users').findOne({ name });
};
