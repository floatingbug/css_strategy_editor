# Task 0001 – Projektgrundlage und technische Basis

## Ziel
Eine startbare Frontend- und Backend-Grundstruktur für den gemeinsamen Strategieraum schaffen.

## Anforderungen
- Frontend mit Vue 3, TypeScript und Pinia einrichten; PixiJS integrieren.
- Backend mit Node.js und TypeScript sowie MongoDB-Anbindung einrichten.
- Socket.IO-Server und Socket.IO-Client integrieren.
- Eine Schichtenstruktur für Domain, Application, Interface Adapters und Infrastructure anlegen.
- Gemeinsame typisierte Verträge, Umgebungsvariablen, Linting, Formatierung, Tests und Build-Skripte einrichten.

## Akzeptanzkriterien
- [ ] Frontend und Backend lassen sich lokal starten.
- [ ] PixiJS kann initialisiert und sauber zerstört werden.
- [ ] Backend verbindet sich mit MongoDB; ein Client kann Socket.IO verbinden.
- [ ] HTTP-Healthcheck und Socket-Verbindungsstatus sind verfügbar.
- [ ] Domain/Application importieren keine Framework- oder Infrastruktur-Implementierungen; keine Secrets sind eingecheckt.
