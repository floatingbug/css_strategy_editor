import { connect, getDb, _client } from '../src/db/mongo.js';
import type { UserDocument } from '../src/types/user.js';
import generateUserNumber from '../src/utils/userNumber.js';

async function main(): Promise<void> {
    await connect();

    const users = getDb().collection<UserDocument>('users');
    const cursor = users.find({ userNumber: { $exists: false } });
    let count = 0;

    for await (const user of cursor) {
        let userNumber = 0;

        for (let attempt = 0; attempt < 20 && !userNumber; attempt += 1) {
            const candidate = generateUserNumber();
            const existing = await users.findOne({ userNumber: candidate });

            if (!existing) {
                userNumber = candidate;
            }
        }

        if (!userNumber) {
            throw new Error(`Could not allocate a user number for ${String(user._id)}`);
        }

        await users.updateOne({ _id: user._id }, { $set: { userNumber } });
        count += 1;
    }

    console.log(`${count} User mit userNumber ergänzt.`);
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await _client()?.close();
    });
