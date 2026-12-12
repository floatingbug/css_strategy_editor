import { test, before, after } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { ObjectId } from 'mongodb';
import type { Collection } from 'mongodb';
import testServerModule from './helpers/testServer.js';
import type { TestServer } from './helpers/testServer.js';
import type { UserDocument } from '../src/types/user.js';
import type { TeamDocument } from '../src/features/team/types.js';
import type { StrategyDocument } from '../src/features/strategy/types.js';

const { startTestServer } = testServerModule;

let server: TestServer;
let teams: Collection<TeamDocument>;
let strategies: Collection<StrategyDocument>;
let aliceId: ObjectId;
let bobId: ObjectId;
let carolId: ObjectId;
let daveId: ObjectId;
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

async function createUser(name: string, userNumber: number): Promise<ObjectId> {
    const password = await bcrypt.hash('Passwort1', 4);

    const document: UserDocument = {
        userNumber,
        name,
        email: `${name}@example.com`,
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

function strategyPayload(teamId: string): Record<string, unknown> {
    return {
        name: 'Team Strategy',
        mapId: 'de_mirage',
        team: {
            id: teamId,
            side: 'T',
            players: [{ id: 'player-1', name: 'Entry' }],
        },
        bots: [{ id: 'bot-1', name: 'CT 1' }],
        steps: [
            {
                id: 'step-1',
                name: 'Setup',
                order: 0,
                playerPositions: [
                    { playerId: 'player-1', position: { x: 0.2, y: 0.3 } },
                ],
                botPositions: [],
            },
        ],
    };
}

before(async () => {
    server = await startTestServer();
    teams = server.db.collection<TeamDocument>('teams');
    strategies = server.db.collection<StrategyDocument>('strategies');

    aliceId = await createUser('team-alice', 200001);
    bobId = await createUser('team-bob', 200002);
    carolId = await createUser('team-carol', 200003);
    daveId = await createUser('team-dave', 200004);
    aliceToken = await signIn('team-alice');
    bobToken = await signIn('team-bob');
});

after(async () => {
    await server.close();
});

test('Team-API', async (t: TestContext) => {
    let teamId = '';
    let strategyId = '';

    await t.test('legt ein Team mit dem Nutzer als Owner an', async () => {
        const response = await api('/teams', {
            method: 'POST',
            token: aliceToken,
            body: { name: 'Mirage Team' },
        });

        assert.equal(response.status, 201, response.text);
        assert.match(response.body.id, /^team-/);
        assert.equal(response.body.ownerId, String(aliceId));
        assert.equal(response.body.members.length, 1);
        assert.equal(response.body.members[0].userId, String(aliceId));
        assert.equal(response.body.members[0].role, 'owner');
        assert.equal(response.body.members[0].userNumber, 200001);

        teamId = response.body.id;
    });

    await t.test('verweigert fremden Team-Zugriff', async () => {
        const response = await api(`/teams/${teamId}`, { token: bobToken });

        assert.equal(response.status, 404);
    });

    await t.test('listet eigene Teams', async () => {
        const response = await api('/teams', { token: aliceToken });

        assert.equal(response.status, 200);
        assert.ok(response.body.some((team: { id: string }) => team.id === teamId));
    });

    await t.test('fügt Mitglieder per E-Mail, Name und userNumber hinzu', async () => {
        const byEmail = await api(`/teams/${teamId}/members`, {
            method: 'POST',
            token: aliceToken,
            body: { identifier: 'team-bob@example.com' },
        });
        const byName = await api(`/teams/${teamId}/members`, {
            method: 'POST',
            token: aliceToken,
            body: { identifier: 'team-carol' },
        });
        const byNumber = await api(`/teams/${teamId}/members`, {
            method: 'POST',
            token: aliceToken,
            body: { identifier: '200004' },
        });

        assert.equal(byEmail.status, 200, byEmail.text);
        assert.equal(byName.status, 200, byName.text);
        assert.equal(byNumber.status, 200, byNumber.text);
        assert.equal(byNumber.body.members.length, 4);
        assert.equal(byNumber.body.version, 4);
    });

    await t.test('lehnt doppelte Mitglieder ab', async () => {
        const response = await api(`/teams/${teamId}/members`, {
            method: 'POST',
            token: aliceToken,
            body: { identifier: 'team-bob' },
        });

        assert.equal(response.status, 409);
    });

    await t.test('erlaubt Mitgliedern das Lesen des Teams', async () => {
        const response = await api(`/teams/${teamId}`, { token: bobToken });

        assert.equal(response.status, 200);
    });

    await t.test('erlaubt nur dem Owner das Ändern des Teams', async () => {
        const response = await api(`/teams/${teamId}`, {
            method: 'PATCH',
            token: bobToken,
            body: { name: 'Hijacked', version: 4 },
        });

        assert.equal(response.status, 404);
    });

    await t.test('aktualisiert das Team mit Versionsprüfung', async () => {
        const response = await api(`/teams/${teamId}`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Mirage Team v2', version: 4 },
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.name, 'Mirage Team v2');
        assert.equal(response.body.version, 5);

        const stale = await api(`/teams/${teamId}`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Mirage Team v3', version: 4 },
        });

        assert.equal(stale.status, 409);
    });

    await t.test('erlaubt Team-Mitgliedern das Bearbeiten von Team-Strategien', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: strategyPayload(teamId),
        });

        assert.equal(created.status, 201, created.text);

        strategyId = created.body.id;

        const read = await api(`/strategies/${strategyId}`, { token: bobToken });
        const moved = await api(
            `/strategies/${strategyId}/steps/step-1/players/player-1`,
            {
                method: 'PATCH',
                token: bobToken,
                body: { position: { x: 0.5, y: 0.6 }, version: 1 },
            }
        );

        assert.equal(read.status, 200);
        assert.equal(moved.status, 200, moved.text);
        assert.equal(moved.body.version, 2);
    });

    await t.test('entfernt Mitglieder und entzieht den Strategie-Zugriff', async () => {
        const removed = await api(`/teams/${teamId}/members/${String(bobId)}`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(removed.status, 200, removed.text);
        assert.ok(
            !removed.body.members.some(
                (member: { userId: string }) => member.userId === String(bobId)
            )
        );

        const team = await api(`/teams/${teamId}`, { token: bobToken });
        const strategy = await api(`/strategies/${strategyId}`, { token: bobToken });

        assert.equal(team.status, 404);
        assert.equal(strategy.status, 404);
    });

    await t.test('verweigert das Entfernen des Owners', async () => {
        const response = await api(`/teams/${teamId}/members/${String(aliceId)}`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(response.status, 400);
    });

    await t.test('löscht das Team nur als Owner', async () => {
        const foreign = await api(`/teams/${teamId}`, {
            method: 'DELETE',
            token: bobToken,
        });
        const deleted = await api(`/teams/${teamId}`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(foreign.status, 404);
        assert.equal(deleted.status, 204);

        const missing = await api(`/teams/${teamId}`, { token: aliceToken });

        assert.equal(missing.status, 404);
    });
});
