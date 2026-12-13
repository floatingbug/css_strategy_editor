import { connect, getDb, _client } from '../src/db/mongo.js';
import type { StrategyDocument } from '../src/features/strategy/types.js';
import migrateStrategyDocument from './migrateStrategyDocument.js';
import type { LegacyStrategyDocument } from './migrateStrategyDocument.js';

async function main(): Promise<void> {
    await connect();

    const strategies = getDb().collection<StrategyDocument>('strategies');
    let count = 0;

    for await (const strategy of strategies.find({})) {
        const migrated = migrateStrategyDocument(strategy as unknown as LegacyStrategyDocument);

        await strategies.updateOne(
            { _id: strategy._id },
            { $set: { team: migrated.team, steps: migrated.steps } }
        );

        count += 1;
    }

    console.log(`${count} Strategien auf das Player-State-Modell migriert.`);
}

main()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await _client()?.close();
    });
