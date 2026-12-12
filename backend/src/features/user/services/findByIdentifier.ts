import normalize from '../../../utils/normalize.js';
import type { PublicUser } from '../../../types/user.js';
import model from '../models/index.js';
import toPublicUser from './toPublicUser.js';

export default async ({
    identifier,
}: {
    identifier: string;
}): Promise<PublicUser | null> => {
    const value = identifier.trim();

    let user;

    if (value.includes('@')) {
        user = await model.findByEmail({ email: normalize.normalizeEmail(value) });
    }
    else if (/^\d+$/.test(value)) {
        user = await model.findByUserNumber({ userNumber: Number(value) });
    }
    else {
        user = await model.findByName({ name: normalize.normalizeName(value) });
    }

    return user ? toPublicUser(user) : null;
};
