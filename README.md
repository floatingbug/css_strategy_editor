# Counter-Strike Strategy Editor

Taktischer Strategy-Editor für Counter-Strike: Map von oben, Spieler positionieren, Laufwege zeichnen und Strategien in mehreren Schritten planen und abspielen.

## Aufbau

```
backend/     Node.js + Express (Auth/User/Account, MongoDB)
frontend/    Vue 3 + Vite (SPA, PixiJS für die Kartenfläche)
contracts/   API-Vertrag (OpenAPI)
```

Details zu Architektur und Befehlen: `AGENTS.md`, `backend/AGENTS.md`, `frontend/AGENTS.md`.

## Aktueller Stand

Der Strategie-Editor ist die Startseite der App. Die Kartenfläche wird mit
PixiJS gerendert und zeigt aktuell einen Platzhalter mit Raster; Spieler, Laufwege, Schritte und
Export folgen laut `docs/cs-strategy-mvp-tasks/`.

## Lokale Entwicklung

Voraussetzung: eine laufende MongoDB (Standard `mongodb://localhost:27017`, Datenbank
`cs_stats_editor`).

```bash
npm install      # Root-Werkzeuge (concurrently)
npm run setup    # Abhängigkeiten für backend/ und frontend/
npm run dev      # startet Backend und Frontend gemeinsam
```

Einzeln starten: `npm run dev:backend` bzw. `npm run dev:frontend`. `Ctrl+C` beendet beide
Server.

Das Frontend läuft auf `http://localhost:5173` und spricht das Backend über `VITE_API_URL` an (siehe `frontend/.env.example`). Der Editor öffnet sich direkt unter `http://localhost:5173/`; `/editor` funktioniert ebenfalls.

## Deployment

- **Frontend**: Vercel mit Git-Integration (Projekt `css-strategy-editor`). Push auf `main`
  löst einen Production-Deploy aus, Pull Requests erzeugen Preview-Deploys.
  - Root Directory `frontend`, Framework-Preset Vite (Build `npm run build`, Output `dist`)
  - Production Branch: `main`
  - Environment Variable `VITE_API_URL`: Basis-URL des Backends (ohne abschließenden Slash)
  - SPA-Fallback und Cache-Header: `frontend/vercel.json`
- **Backend**: VPS `194.195.241.51` unter `https://api.cs-strategy.tasse-voll-code.de`,
  pm2-App `css-strategy-api` hinter nginx. Der Deploy läuft über GitHub Actions
  (`.github/workflows/ci.yml`): Push auf `main`, CI grün, dann SSH → `deploy/deploy.sh`
  (Pull, `npm ci`, Build, `pm2 reload`, Health-Check, automatischer Rollback).
- **CI**: Type-Check, Tests und Build für Frontend und Backend; Formatierung nur im Frontend.

Details, Secrets und einmaliges Server-Setup: `docs/deployment.md`.
