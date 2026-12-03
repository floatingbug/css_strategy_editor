# Task 0005 – Socket.IO-Raumprotokoll und serverautoritatives Realtime

## Ziel
Dauerhafte Änderungen zuverlässig und geordnet an alle Teilnehmer verteilen.

## Anforderungen
- Authentifizierte Socket.IO-Raum-Mitgliedschaft implementieren.
- Typisierte Client-Commands und Server-Events definieren.
- Commands enthalten operationId, roomId, baseVersion, type und payload; actorId wird serverseitig abgeleitet.
- Server validiert Mitgliedschaft, Berechtigung und Domain-Regeln und verarbeitet Commands je Raum geordnet.
- Doppelte Operationen idempotent behandeln; nach erfolgreicher Persistierung Version erhöhen und bestätigtes Event verteilen.
- Typisierte Fehler, Payload-Limits und Rate-Limits ergänzen.

## Akzeptanzkriterien
- [ ] Gültiger Command wird validiert und dauerhaft gespeichert.
- [ ] Alle verbundenen Teilnehmer erhalten dasselbe bestätigte Event mit derselben neuen Version.
- [ ] Keine Erfolgsbestätigung und kein Broadcast vor erfolgreicher Persistierung.
- [ ] Doppelte Commands erzeugen keine doppelte Änderung; Nicht-Mitglieder können nicht teilnehmen.
- [ ] Reihenfolge, Berechtigungen, Idempotenz und Fehlerfälle sind getestet.
