# Task 0014 – Persistenz, Versionierung und Wiederherstellung

## Ziel
Verhindern, dass bestätigte Änderungen bei Fehlern oder Serverneustarts verloren gehen.

## Anforderungen
- Persistierung und Erhöhung der Raum-Version konsistent durchführen.
- Kein Erfolgs-Event und kein Broadcast vor erfolgreicher Persistierung.
- Datenbankfehler führen zu Ablehnung und keiner scheinbar bestätigten Änderung.
- Snapshot nach Serverneustart vollständig aus MongoDB wiederherstellen.
- Idempotenzinformationen angemessen speichern/begrenzen; Retry ohne doppelte Ausführung definieren.
- Gleichzeitige Commands gegen dieselbe Raumversion sicher verarbeiten; Backup/Wiederherstellung dokumentieren.

## Akzeptanzkriterien
- [ ] Bestätigter Zustand bleibt nach Backend-Neustart erhalten.
- [ ] Datenbankfehler erzeugen keinen Broadcast einer nicht gespeicherten Änderung.
- [ ] Doppelte Operations-IDs erzeugen keine doppelte Änderung.
- [ ] Raum-Version bleibt konsistent und parallele Commands haben eindeutiges Ergebnis.
- [ ] Persistenzfehler, Neustart und konkurrierende Commands sind getestet.
