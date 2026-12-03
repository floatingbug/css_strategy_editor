# Task 0006 – Snapshot, Synchronisierung und Wiederverbindung

## Ziel
Sicherstellen, dass Clients nach Beitritt oder Verbindungsabbruch denselben bestätigten Zustand erhalten.

## Anforderungen
- Beim Raumbeitritt vollständigen Snapshot inklusive Raum-Version übertragen.
- Bestätigte Events tragen fortlaufende Versionen; Clients erkennen doppelte und veraltete Events.
- Bei Versionslücke aktuellen Snapshot anfordern.
- Nach Reconnect Mitgliedschaft erneut prüfen und Snapshot-Synchronisierung ausführen.
- Verbindungsstatus darstellen und Listener korrekt aufräumen.
- Nicht bestätigte lokale Änderungen niemals als gespeichert anzeigen.

## Akzeptanzkriterien
- [ ] Neu beigetretener Client zeigt aktuellen Raumzustand.
- [ ] Client wird nach Offline-Zustand wieder synchron.
- [ ] Versionslücken lösen Snapshot-Abgleich aus; doppelte Events wirken nicht doppelt.
- [ ] Verbindungsstatus ist sichtbar; Disconnect, Reconnect und Versionslücken sind getestet.
