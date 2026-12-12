import config from '../src/config/index.js';
import { connect, getDb, _client } from '../src/db/mongo.js';
import type { UserDocument } from '../src/types/user.js';
import password from '../src/utils/password.js';

const { hashPassword } = password;

const TEST_USER_COUNT = 8;
const EMAIL_DOMAIN = 'example.test';
const USER_NUMBER_BASE = 900_000;

function nameFor(index: number): string {
    return index === 1 ? 'user' : `user${index}`;
}

async function main(): Promise<void> {
    if (config.env === 'production') {
        throw new Error('Test-User werden in Produktion nicht angelegt.');
    }

    await connect();

    const users = getDb().collection<UserDocument>('users');
    const testEmailPattern = new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`);

    const deleted = await users.deleteMany({ email: testEmailPattern });
    const createdAt = new Date();
    const documents: UserDocument[] = [];

    for (let index = 1; index <= TEST_USER_COUNT; index += 1) {
        const name = nameFor(index);
        const email = `${name}@${EMAIL_DOMAIN}`;
        const hashedPassword = await hashPassword(name);

        documents.push({
            userNumber: USER_NUMBER_BASE + index,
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
            createdAt,
        });
    }

    const inserted = await users.insertMany(documents);

    console.log(
        `${deleted.deletedCount} bestehende Test-User gelöscht, ${inserted.insertedCount} Test-User neu angelegt.`
    );

    for (const document of documents) {
        console.log(`${document.name} // ${document.name} // #${document.userNumber}`);
    }
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await _client()?.close();
    });
