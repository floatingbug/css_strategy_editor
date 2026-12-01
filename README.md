# Counter-Strike Strategy Editor

Taktischer Strategy-Editor für Counter-Strike: Map von oben, Spieler positionieren, Laufwege zeichnen und Strategien in mehreren Schritten planen und abspielen.

## Aufbau

```
backend/     Node.js + Express (Auth/User/Account, MongoDB)
frontend/    Vue 3 + Vite (SPA)
contracts/   API-Vertrag (OpenAPI)
```

Details zu Architektur und Befehlen: `AGENTS.md`, `backend/AGENTS.md`, `frontend/AGENTS.md`.

## Lokale Entwicklung

```bash
# Backend (Terminal 1)
cd backend && npm install && npm run dev

# Frontend (Terminal 2)
cd frontend && npm install && npm run dev
```

Das Frontend läuft auf `http://localhost:5173` und spricht das Backend über `VITE_API_URL` an (siehe `frontend/.env.example`).

## Deployment

Das Frontend wird über Vercel mit Git-Integration deployed: Push auf `main` löst einen Production-Deploy aus, Pull Requests erzeugen Preview-Deploys.

- Vercel-Projekt: Root Directory `frontend`, Framework-Preset Vite (Build `npm run build`, Output `dist`)
- Production Branch: `main`
- Environment Variable `VITE_API_URL`: Basis-URL des Backends (ohne abschließenden Slash)
- SPA-Fallback und Cache-Header: `frontend/vercel.json`
- CI (Type-Check, Tests, Build, Formatierung): `.github/workflows/ci.yml`

Aktuell ist nur das Frontend deployed. Die Auth-Seiten (Login, Registrierung, Passwort-Reset) sind daher im MVP nicht funktionsfähig; der Editor arbeitet ohne Backend.
