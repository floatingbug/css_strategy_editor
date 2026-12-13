# Deployment

| Teil | Wo | Auslöser |
| --- | --- | --- |
| Frontend | Vercel (Projekt `css-strategy-editor`) | Push auf `main` über die Vercel-Git-Integration |
| Backend | VPS `194.195.241.51`, pm2-App `css-strategy-api` | Push auf `main`, nachdem die CI (Frontend + Backend) grün ist |

Die API läuft unter `https://api.cs-strategy.tasse-voll-code.de`. nginx terminiert TLS und
proxyt auf `127.0.0.1:3004`; der Port ist von außen nicht erreichbar.

## GitHub Actions

`.github/workflows/ci.yml` hat drei Jobs:

1. `frontend`: Type-Check, Tests, Build, Format-Check.
2. `backend`: Type-Check und Tests gegen eine MongoDB-7-Service-Instanz.
3. `deploy`: startet nur bei einem Push auf `main`, wenn beide Jobs grün sind. Der Job
   verbindet sich per SSH und löst `deploy/deploy.sh` auf dem Server aus.

Der SSH-Key des Deploy-Jobs ist auf dem Server eingeschränkt:

```
restrict,command="/home/tom/projects/css_strategy_editor/deploy/deploy.sh" ssh-ed25519 AAAA...
```

Damit kann der Key ausschließlich das Deploy-Script starten (kein Shell-Zugriff, keine
Portweiterleitung).

Benötigte Repository-Secrets (Settings → Secrets and variables → Actions):

| Secret | Inhalt |
| --- | --- |
| `VPS_HOST` | `194.195.241.51` |
| `VPS_USER` | `tom` |
| `VPS_SSH_KEY` | privater Schlüssel des Deploy-Keys |
| `VPS_KNOWN_HOSTS` | Ausgabe von `ssh-keyscan -t ed25519 194.195.241.51` |

Setzen mit der GitHub CLI:

```bash
ssh-keyscan -t ed25519 194.195.241.51 > /tmp/vps_known_hosts
gh secret set VPS_HOST --body "194.195.241.51"
gh secret set VPS_USER --body "tom"
gh secret set VPS_SSH_KEY < /tmp/vps_deploy_key
gh secret set VPS_KNOWN_HOSTS < /tmp/vps_known_hosts
```

## Ablauf eines Deploys

`deploy/deploy.sh` (auf dem Server unter
`/home/tom/projects/css_strategy_editor/deploy/deploy.sh`):

1. `flock` – parallele Deploys werden serialisiert.
2. Abbruch, wenn der Arbeitsbaum auf dem Server Änderungen hat.
3. `git fetch` + `git merge --ff-only origin/main`.
4. `npm ci` und `npm run build` im Backend (der `prebuild`-Schritt bündelt den API-Vertrag).
5. `pm2 startOrReload deploy/ecosystem.config.cjs --only css-strategy-api` und `pm2 save`.
6. Health-Check gegen `http://127.0.0.1:3004/` (erwartet HTTP 404 – die App antwortet auf
   unbekannte Routen mit 404).
7. Schlägt ein Schritt fehl, wird der vorherige Commit ausgecheckt, neu gebaut und neu
   geladen.

Ausgabe landet in `~/logs/css-strategy-deploy.log` und im Actions-Log des Deploy-Jobs.

Ein Deploy dauert typischerweise ein bis zwei Minuten. `pm2 reload` in der
`fork`-Ausführung entspricht einem kurzen Neustart; Socket.IO-Clients verbinden sich
automatisch neu.

### Manuell deployen

```bash
ssh vps 'bash /home/tom/projects/css_strategy_editor/deploy/deploy.sh'
```

## Einmaliges Server-Setup

Ausgangslage: Ubuntu mit nginx, Certbot und pm2, Node über nvm unter
`/home/tom/.nvm/versions/node/v22.19.0`, MongoDB auf `127.0.0.1:27017`.

1. DNS: A-Record `api.cs-strategy` → `194.195.241.51`.
2. Repository klonen: `git clone git@github.com:floatingbug/css_strategy_editor.git ~/projects/css_strategy_editor`.
3. MongoDB-Benutzer: Die Instanz läuft mit `authorization` und Replica-Set `rs0`, jeder
   App-Zugriff braucht einen eigenen DB-Benutzer (Muster der anderen Projekte:
   `app_<name>` mit `readWrite` auf genau seine Datenbank). Für dieses Projekt existieren

   ```
   ~/.config/mongo-app-cs-strategy   # mongodb://app_cs_strategy:…@127.0.0.1:27017/?authSource=cs_stats_editor
   ~/.config/mongo-admin-uri         # Admin-Zugang, nur für Benutzerverwaltung
   ```

   (beide Mode `600`). Fehlt der Admin-Zugang, lässt er sich nur über ein kurzes
   Wartungsfenster neu setzen: `mongod` stoppen, mit deaktivierter `authorization`
   starten, `csadmin` (root) und `app_cs_strategy` per `createUser`/`changeUserPassword`
   anlegen bzw. zurücksetzen, danach Original-Config zurück und Dienst starten.
4. `backend/.env` anlegen (Vorlage: `backend/.env.example`, Rechte `600`). In Production
   gesetzt: `NODE_ENV=production`, `PORT=3004`, `MONGO_URI` (App-Benutzer aus Schritt 3,
   inklusive `authSource=cs_stats_editor`), `DB_NAME=cs_stats_editor`,
   `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, SMTP-Zugang,
   `CLIENT_BASE_URL=https://css-strategy-editor.vercel.app` und
   `CORS_ORIGINS=https://css-strategy-editor.vercel.app`.
   Beide JWT-Secrets mit `openssl rand -hex 32` erzeugen.
5. nginx-Site installieren und Zertifikat holen (nach dem DNS-Eintrag):

   ```bash
   ssh vps 'sudo bash /home/tom/projects/css_strategy_editor/deploy/setup-nginx.sh'
   ```

   Das Script kopiert `deploy/nginx-api.conf` nach
   `/etc/nginx/sites-available/api.cs-strategy`, verlinkt die Site, prüft die
   Konfiguration, lädt nginx neu und ruft `certbot --nginx` auf. Die Vorlage proxyt
   auf `127.0.0.1:3004` und setzt die `Upgrade`/`Connection`-Header für Socket.IO.
   Der `map`-Name ist projektspezifisch, damit er nicht mit dem Map der anderen Sites
   kollidiert. Erneutes Ausführen ist unschädlich.
6. pm2: `bash deploy/deploy.sh` startet die App; `pm2 save` im Script sorgt dafür, dass
   `pm2-boot.sh` sie nach einem Reboot wieder hochfährt.

## Umgebungsvariablen (Production)

| Variable | Zweck |
| --- | --- |
| `NODE_ENV=production` | aktiviert Helmet, CORS-Origin-Liste, Rate-Limits, sichere Cookies |
| `PORT=3004` | Port hinter nginx |
| `MONGO_URI` | `mongodb://app_cs_strategy:…@127.0.0.1:27017/?authSource=cs_stats_editor` |
| `DB_NAME` | `cs_stats_editor` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Token-Signatur, zufällig und lang |
| `SMTP_*`, `MAIL_FROM` | Mailversand; ohne SMTP wirft der Mailer in Production |
| `CLIENT_BASE_URL` | Frontend-Origin, wird für Links in Mails verwendet |
| `CORS_ORIGINS` | erlaubte Browser-Origins, kommagetrennt; Fallback `CLIENT_BASE_URL` |

Vercel braucht `VITE_API_URL=https://api.cs-strategy.tasse-voll-code.de`. Der Wert wird beim
Build ins Frontend eingebettet, Änderungen daran erfordern einen neuen Vercel-Deploy.
Vercel-Preview-Deploys sind nicht in `CORS_ORIGINS` enthalten und erreichen die
Production-API daher nicht.

## Logs

| Log | Pfad |
| --- | --- |
| Deploy | `~/logs/css-strategy-deploy.log` |
| App (stdout/stderr, pino) | `~/.pm2/logs/css-strategy-api-out.log`, `~/.pm2/logs/css-strategy-api-error.log` |
| pm2-ReBoot | `~/.pm2/logs/resurrect.log` |

Rotation auf dem Server:

- `pm2-logrotate` (pm2-Modul): alle pm2-Logs, 10 MB pro Datei, 14 Dateien, komprimiert.
- `/etc/logrotate.d/css-strategy-deploy`: Deploy-Log wöchentlich, 8 Dateien, komprimiert,
  `copytruncate` (das Deploy-Script schreibt ohne Neustart weiter).

## Troubleshooting

- **Deploy-Job schlägt mit `Permission denied (publickey)` fehl**: Public Key fehlt in
  `~/.ssh/authorized_keys` oder das Secret `VPS_SSH_KEY` enthält den falschen Schlüssel.
- **`health check failed`**: `pm2 logs css-strategy-api --lines 100` prüfen. Häufig fehlt
  die MongoDB-Verbindung oder `backend/.env` ist unvollständig.
- **Browser meldet CORS-Fehler**: `CORS_ORIGINS` prüfen (Schema `https://…`, ohne
  abschließenden Slash) und die App danach neu laden (`pm2 reload`).
- **Login liefert 429 nach wenigen Versuchen**: `trust proxy` ist gesetzt; ohne nginx
  davor (lokal) greifen die Limits pro Client-IP.
