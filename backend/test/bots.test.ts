import { test, before, after } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { ObjectId } from 'mongodb';
import type { Collection } from 'mongodb';
import testServerModule from './helpers/testServer.js';
import type { TestServer } from './helpers/testServer.js';
import type { UserDocument } from '../src/types/user.js';
import type { StrategyDocument } from '../src/features/strategy/types.js';
import type { TeamDocument } from '../src/features/team/types.js';

const { startTestServer } = testServerModule;

let server: TestServer;
let strategies: Collection<StrategyDocument>;
let aliceId: ObjectId;
let aliceToken: string;
let bobToken: string;

interface ApiOptions {
    method?: string;
    body?: unknown;
    token?: string;
}

interface ApiResponse {
    status: number;
    body: any;
    text: string;
}

async function api(path: string, { method = 'GET', body, token }: ApiOptions = {}): Promise<ApiResponse> {
    const headers: Record<string, string> = {};

    if (body !== undefined) {
        headers['content-type'] = 'application/json';
    }

    if (token) {
        headers.authorization = `Bearer ${token}`;
    }

    const response = await fetch(server.baseUrl + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await response.text();
    let parsed: any = null;

    if (text) {
        try {
            parsed = JSON.parse(text);
        }
        catch {
            parsed = text;
        }
    }

    return { status: response.status, body: parsed, text };
}

async function createUser(name: string, email: string, userNumber: number): Promise<ObjectId> {
    const password = await bcrypt.hash('Passwort1', 4);

    const document: UserDocument = {
        userNumber,
        name,
        email,
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiresAt: null,
        password,
        emailVerified: true,
        emailTokenHash: null,
        emailTokenExpiresAt: null,
        createdAt: new Date(),
    };

    const result = await server.db.collection<UserDocument>('users').insertOne(document);

    return result.insertedId;
}

async function signIn(name: string): Promise<string> {
    const response = await api('/auth/sign-in', {
        method: 'POST',
        body: { nameOrEmail: name, password: 'Passwort1' },
    });

    assert.equal(response.status, 200, response.text);

    return response.body.accessToken;
}

async function createStrategy(token: string = aliceToken): Promise<ApiResponse> {
    return api('/strategies', {
        method: 'POST',
        token,
        body: {
            name: 'Bot Strategy',
            mapId: 'de_mirage',
            team: { id: 'team-bots', side: 'T' },
            bots: [],
            steps: [],
        },
    });
}

function addBot(strategyId: string, name: string, token: string = aliceToken): Promise<ApiResponse> {
    return api(`/strategies/${strategyId}/bots`, {
        method: 'POST',
        token,
        body: { name },
    });
}

function moveBot(
    strategyId: string,
    botId: string,
    position: unknown,
    version: number,
    token: string = aliceToken
): Promise<ApiResponse> {
    return api(`/strategies/${strategyId}/steps/step-1/bots/${botId}`, {
        method: 'PATCH',
        token,
        body: { position, version },
    });
}

function renameBot(
    strategyId: string,
    botId: string,
    name: string,
    token: string = aliceToken
): Promise<ApiResponse> {
    return api(`/strategies/${strategyId}/bots/${botId}`, {
        method: 'PATCH',
        token,
        body: { name },
    });
}

function deleteBot(strategyId: string, botId: string, token: string = aliceToken): Promise<ApiResponse> {
    return api(`/strategies/${strategyId}/bots/${botId}`, {
        method: 'DELETE',
        token,
    });
}

function findBotPosition(strategy: any, stepIndex: number, botId: string): any {
    return strategy.steps[stepIndex].botPositions.find((entry: any) => entry.botId === botId);
}

before(async () => {
    server = await startTestServer();
    strategies = server.db.collection<StrategyDocument>('strategies');

    aliceId = await createUser('bots-alice', 'bots-alice@example.com', 200001);
    const bobId = await createUser('bots-bob', 'bots-bob@example.com', 200002);
    aliceToken = await signIn('bots-alice');
    bobToken = await signIn('bots-bob');

    const now = new Date();

    await server.db.collection<TeamDocument>('teams').insertMany([
        {
            _id: 'team-bots',
            name: 'Bots Team',
            ownerId: aliceId,
            members: [{ userId: aliceId, role: 'owner', joinedAt: now }],
            createdAt: now,
            updatedAt: now,
            version: 1,
        },
        {
            _id: 'team-bob',
            name: 'Bob Team',
            ownerId: bobId,
            members: [{ userId: bobId, role: 'owner', joinedAt: now }],
            createdAt: now,
            updatedAt: now,
            version: 1,
        },
        {
            _id: 'team-two',
            name: 'Two Player Team',
            ownerId: aliceId,
            members: [
                { userId: aliceId, role: 'owner', joinedAt: now },
                { userId: bobId, role: 'member', joinedAt: now },
            ],
            createdAt: now,
            updatedAt: now,
            version: 1,
        },
    ]);
});

after(async () => {
    await server.close();
});

test('Bot-API', async (t: TestContext) => {
    let strategyId = '';
    let seedBotId = '';
    let firstBotId = '';
    let secondBotId = '';
    let version = 1;

    await t.test('verlangt Authentifizierung', async () => {
        const response = await api('/strategies/any/bots', { method: 'POST', body: { name: 'Bot' } });

        assert.equal(response.status, 401);
    });

    await t.test('legt beim Anlegen automatisch einen Bot pro Spieler an', async () => {
        const response = await createStrategy();

        assert.equal(response.status, 201, response.text);
        assert.equal(response.body.bots.length, 1);
        assert.match(response.body.bots[0].id, /^bot-/);
        assert.equal(response.body.bots[0].name, 'Bot 1');

        const botId = response.body.bots[0].id;

        assert.deepEqual(response.body.steps[0].botPositions, [{ botId, position: null }]);
        assert.deepEqual(
            response.body.steps[0].botStates.map((state: any) => state.botId),
            [botId]
        );

        strategyId = response.body.id;
        seedBotId = botId;
        version = response.body.version;
    });

    await t.test('legt für zwei Team-Spieler zwei Bots an', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: {
                name: 'Two Player Strategy',
                mapId: 'de_mirage',
                team: { id: 'team-two', side: 'CT' },
                bots: [],
                steps: [],
            },
        });

        assert.equal(response.status, 201, response.text);
        assert.deepEqual(
            response.body.bots.map((bot: any) => bot.name),
            ['Bot 1', 'Bot 2']
        );
        assert.equal(response.body.steps[0].botPositions.length, 2);
        assert.equal(response.body.steps[0].botStates.length, 2);
    });

    await t.test('legt einen Bot mit Positionseintrag und Zustand an', async () => {
        const response = await addBot(strategyId, 'Enemy 1');

        assert.equal(response.status, 201, response.text);
        assert.equal(response.body.bots.length, 2);
        assert.equal(response.body.version, version + 1);

        const botId = response.body.bots[1].id;
        assert.match(botId, /^bot-/);
        assert.equal(response.body.bots[1].name, 'Enemy 1');
        assert.deepEqual(findBotPosition(response.body, 0, botId), { botId, position: null });
        assert.equal(
            response.body.steps[0].botStates.find((state: any) => state.botId === botId).health,
            100
        );

        firstBotId = botId;
        version = response.body.version;
    });

    await t.test('legt für jeden bestehenden Schritt Einträge an', async () => {
        const step = await api(`/strategies/${strategyId}/steps`, {
            method: 'POST',
            token: aliceToken,
        });

        assert.equal(step.status, 201, step.text);
        version = step.body.version;

        const response = await addBot(strategyId, 'Enemy 2');

        assert.equal(response.status, 201, response.text);
        assert.equal(response.body.bots.length, 3);
        assert.equal(response.body.steps.length, 2);

        const botId = response.body.bots[2].id;

        for (const entry of response.body.steps) {
            assert.equal(
                entry.botPositions.filter((position: any) => position.botId === botId).length,
                1
            );
            assert.equal(
                entry.botStates.filter((state: any) => state.botId === botId).length,
                1
            );
        }

        secondBotId = botId;
        version = response.body.version;
    });

    await t.test('lehnt leere Bot-Namen ab', async () => {
        const response = await addBot(strategyId, '   ');

        assert.equal(response.status, 400, response.text);
    });

    await t.test('lehnt fremde Strategien ab', async () => {
        const response = await addBot(strategyId, 'Fremder Bot', bobToken);

        assert.equal(response.status, 404, response.text);
    });

    await t.test('platziert einen unplatzierten Bot', async () => {
        const response = await moveBot(strategyId, firstBotId, { x: 0.42, y: 0.58 }, version);

        assert.equal(response.status, 200, response.text);
        assert.deepEqual(findBotPosition(response.body, 0, firstBotId).position, { x: 0.42, y: 0.58 });
        assert.equal(findBotPosition(response.body, 1, firstBotId).position, null);

        version = response.body.version;
    });

    await t.test('lehnt ungültige Positionen ab', async () => {
        const response = await moveBot(strategyId, firstBotId, { x: 1.4, y: 0.5 }, version);

        assert.equal(response.status, 400, response.text);
    });

    await t.test('lehnt veraltete Versionen ab', async () => {
        const response = await moveBot(strategyId, firstBotId, { x: 0.1, y: 0.1 }, version - 1);

        assert.equal(response.status, 409, response.text);
    });

    await t.test('lehnt unbekannte Bots beim Verschieben ab', async () => {
        const response = await moveBot(strategyId, 'bot-unbekannt', { x: 0.1, y: 0.1 }, version);

        assert.equal(response.status, 404, response.text);
    });

    await t.test('benennt einen Bot um', async () => {
        const response = await renameBot(strategyId, secondBotId, 'Enemy 2 (rename)');

        assert.equal(response.status, 200, response.text);
        assert.equal(
            response.body.bots.find((bot: any) => bot.id === secondBotId).name,
            'Enemy 2 (rename)'
        );
        assert.deepEqual(findBotPosition(response.body, 0, firstBotId).position, { x: 0.42, y: 0.58 });
        assert.equal(response.body.steps[0].botStates.length, 3);

        version = response.body.version;
    });

    await t.test('lehnt unbekannte Bots beim Umbenennen ab', async () => {
        const response = await renameBot(strategyId, 'bot-unbekannt', 'Geist');

        assert.equal(response.status, 404, response.text);
    });

    await t.test('löscht einen Bot samt Positionen und Zuständen', async () => {
        const response = await deleteBot(strategyId, firstBotId);

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.bots.length, 2);
        assert.equal(
            response.body.bots.some((bot: any) => bot.id === firstBotId),
            false
        );

        for (const entry of response.body.steps) {
            assert.equal(
                entry.botPositions.some((position: any) => position.botId === firstBotId),
                false
            );
            assert.equal(
                entry.botStates.some((state: any) => state.botId === firstBotId),
                false
            );
        }

        version = response.body.version;
    });

    await t.test('lehnt unbekannte Bots beim Löschen ab', async () => {
        const response = await deleteBot(strategyId, firstBotId);

        assert.equal(response.status, 404, response.text);
    });

    await t.test('lehnt fremdes Löschen ab', async () => {
        const response = await deleteBot(strategyId, secondBotId, bobToken);

        assert.equal(response.status, 404, response.text);
    });

    await t.test('entfernt gelöschte Bots auch in der Datenbank', async () => {
        const document = await strategies.findOne({ _id: strategyId });

        assert.deepEqual(document!.bots.map((bot) => bot.id), [seedBotId, secondBotId]);

        for (const step of document!.steps) {
            assert.equal(
                step.botPositions.some((entry) => entry.botId === firstBotId),
                false
            );
            assert.equal(
                step.botStates.some((entry) => entry.botId === firstBotId),
                false
            );
        }
    });

    await t.test('akzeptiert unplatzierte Bots beim Aktualisieren der Strategie', async () => {
        const current = await api(`/strategies/${strategyId}`, { token: aliceToken });

        assert.equal(current.status, 200, current.text);

        const updated = await api(`/strategies/${strategyId}`, {
            method: 'PUT',
            token: aliceToken,
            body: {
                name: 'Bot Strategy',
                mapId: 'de_mirage',
                team: current.body.team,
                bots: current.body.bots,
                steps: current.body.steps.map((step: any) => ({
                    ...step,
                    botPositions: step.botPositions.map((entry: any) => ({
                        botId: entry.botId,
                        position: null,
                    })),
                })),
                version: current.body.version,
            },
        });

        assert.equal(updated.status, 200, updated.text);
        assert.deepEqual(findBotPosition(updated.body, 0, secondBotId).position, null);
    });

    await t.test('ergänzt fehlende Positionseinträge beim Aktualisieren', async () => {
        const current = await api(`/strategies/${strategyId}`, { token: aliceToken });

        assert.equal(current.status, 200, current.text);

        const updated = await api(`/strategies/${strategyId}`, {
            method: 'PUT',
            token: aliceToken,
            body: {
                name: 'Bot Strategy',
                mapId: 'de_mirage',
                team: current.body.team,
                bots: current.body.bots,
                steps: current.body.steps.map((step: any) => ({
                    ...step,
                    botPositions: [],
                })),
                version: current.body.version,
            },
        });

        assert.equal(updated.status, 200, updated.text);

        for (const step of updated.body.steps) {
            assert.deepEqual(
                step.botPositions.map((entry: any) => entry.botId),
                [seedBotId, secondBotId]
            );
            assert.equal(step.botPositions[0].position, null);
        }
    });
});
