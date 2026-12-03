import config from '../src/config/index.js';
import { connect, getDb, _client } from '../src/db/mongo.js';
import type { UserDocument } from '../src/types/user.js';
import password from '../src/utils/password.js';

const { hashPassword } = password;

const TEST_USER_COUNT = 8;
const EMAIL_DOMAIN = 'example.test';

function nameFor(index: number): string {
    return index === 1 ? 'user' : `user${index}`;
}

async function main(): Promise<void> {
    if (config.env === 'production') {
        throw new Error('Test-User werden in Produktion nicht angelegt.');
    }

    await connect();

    const users = getDb().collection<UserDocument>('users');
    const createdAt = new Date();

    for (let index = 1; index <= TEST_USER_COUNT; index += 1) {
        const name = nameFor(index);
        const email = `${name}@${EMAIL_DOMAIN}`;
        const hashedPassword = await hashPassword(name);

        await users.updateOne(
            { name },
            {
                $set: {
                    name,
                    email,
                    password: hashedPassword,
                    emailVerified: true,
                    pendingEmail: null,
                    pendingEmailToken: null,
                    pendingEmailExpiresAt: null,
                    emailTokenHash: null,
                    emailTokenExpiresAt: null,
                    passwordResetTokenHash: null,
                    passwordResetExpiresAt: null,
                    emailChangeLastRequestedAt: null,
                },
                $setOnInsert: { createdAt },
            },
            { upsert: true },
        );

        console.log(`${name} // ${name}`);
    }

    console.log(
        `\n${TEST_USER_COUNT} Test-User in "${config.dbName}" angelegt bzw. aktualisiert.`
    );
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await _client()?.close();
    });
