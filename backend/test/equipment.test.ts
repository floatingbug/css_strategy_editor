import { test, before, after } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import testServerModule from './helpers/testServer.js';
import type { TestServer } from './helpers/testServer.js';
import type { UserDocument } from '../src/types/user.js';

const { startTestServer } = testServerModule;

let server: TestServer;
let token: string;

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

async function createUser(): Promise<void> {
    const password = await bcrypt.hash('Passwort1', 4);

    const document: UserDocument = {
        userNumber: 100101,
        name: 'equipment-user',
        email: 'equipment-user@example.com',
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiresAt: null,
        password,
        emailVerified: true,
        emailTokenHash: null,
        emailTokenExpiresAt: null,
        createdAt: new Date(),
    };

    await server.db.collection<UserDocument>('users').insertOne(document);
}

async function signIn(): Promise<string> {
    const response = await api('/auth/sign-in', {
        method: 'POST',
        body: { nameOrEmail: 'equipment-user', password: 'Passwort1' },
    });

    assert.equal(response.status, 200, response.text);

    return response.body.accessToken;
}

function item(catalog: any, id: string): any {
    return catalog.categories
        .flatMap((category: any) => category.items)
        .find((entry: any) => entry.id === id);
}

before(async () => {
    server = await startTestServer();
    await createUser();
    token = await signIn();
});

after(async () => {
    await server.close();
});

test('Equipment-Catalog-API', async (t: TestContext) => {
    await t.test('verlangt Authentifizierung', async () => {
        const response = await api('/equipment/catalog');

        assert.equal(response.status, 401);
    });

    await t.test('liefert Kategorien, Startbudget und Preise', async () => {
        const response = await api('/equipment/catalog', { token });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.startingMoney, 800);
        assert.deepEqual(
            response.body.categories.map((category: any) => category.id),
            ['utilities', 'weapons', 'armor', 'equipment']
        );
        assert.deepEqual(
            response.body.categories.map((category: any) => category.items.length),
            [6, 6, 2, 2]
        );
    });

    await t.test('leitet Preise und Kauf-Actions aus den Spielregeln ab', async () => {
        const response = await api('/equipment/catalog', { token });

        assert.equal(response.status, 200, response.text);

        const catalog = response.body;

        assert.deepEqual(item(catalog, 'smoke'), {
            id: 'smoke',
            price: 300,
            utilityType: 'smoke',
            purchases: [{ type: 'buy_utility', utilityType: 'smoke' }],
        });
        assert.deepEqual(item(catalog, 'ak47'), {
            id: 'ak47',
            price: 2700,
            purchases: [{ type: 'buy_weapon', weaponId: 'ak47' }],
        });
        assert.deepEqual(item(catalog, 'kevlar'), {
            id: 'kevlar',
            price: 650,
            purchases: [{ type: 'buy_armor' }],
        });
        assert.deepEqual(item(catalog, 'kevlarHelmet'), {
            id: 'kevlarHelmet',
            price: 1000,
            purchases: [{ type: 'buy_armor' }, { type: 'buy_helmet' }],
        });
        assert.deepEqual(item(catalog, 'defuseKit'), {
            id: 'defuseKit',
            price: 400,
            purchases: [{ type: 'buy_defuse_kit' }],
        });
        assert.deepEqual(item(catalog, 'zeus'), {
            id: 'zeus',
            price: 200,
            purchases: [{ type: 'buy_weapon', weaponId: 'zeus' }],
        });
    });
});
