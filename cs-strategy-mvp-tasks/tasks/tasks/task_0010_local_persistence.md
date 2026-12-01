# Task 0010 – Strategien lokal speichern und laden

## Ziel

Strategien im Browser speichern, sodass sie nach einem Neuladen der Seite weiterhin verfügbar sind.

## Anforderungen

1. Implementiere einen Persistenz-Adapter für `localStorage`.
2. Speichere die vollständige Strategie inklusive aller Schritte und deren unabhängiger Zustände.
3. Lade gespeicherte Strategien beim Start des Editors.
4. Speichere Änderungen an der Strategie automatisch oder über eine klar erkennbare Speicheraktion.
5. Verhindere, dass unvollständige oder ungültige Daten unbemerkt den Editor-Zustand beschädigen.
6. Verwende eine versionierte Datenstruktur, damit spätere Änderungen am Datenmodell migriert werden können.
7. Behandle fehlenden, beschädigten oder nicht lesbaren localStorage-Inhalt mit einem sicheren Fallback.
8. Zeige einen verständlichen Speicherstatus an, beispielsweise „Gespeichert“ oder „Speichern fehlgeschlagen“.
9. Halte Persistenzlogik außerhalb der fachlichen Domain-Modelle und PixiJS-Renderer.
10. Vermeide unnötig häufige Schreibzugriffe, beispielsweise durch geeignetes Debouncing, sofern automatisch gespeichert wird.

## Akzeptanzkriterien

- [ ] Eine Strategie wird lokal im Browser gespeichert.
- [ ] Nach einem Neuladen sind Strategie und alle Schritte wieder vorhanden.
- [ ] Spielerpositionen, Blickrichtungen und Laufwege werden vollständig wiederhergestellt.
- [ ] Die Zustände verschiedener Schritte bleiben nach dem Laden voneinander unabhängig.
- [ ] Ungültige oder beschädigte gespeicherte Daten führen nicht zu einem Absturz.
- [ ] Das Speicherformat besitzt eine Versionskennung.
- [ ] Ein Speicherfehler wird dem Benutzer verständlich angezeigt.
- [ ] Die Persistenzlogik ist über einen Adapter bzw. eine klar abgegrenzte Infrastrukturkomponente angebunden.
- [ ] Tests decken Speichern, Laden, ungültige Daten und Wiederherstellung ab.

## Einschränkung

Die Persistenz ist im MVP browserlokal. Es gibt keine Synchronisierung zwischen Geräten und keine serverseitige Sicherung.
