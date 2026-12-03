# Task 0016 – MVP-QA, Sicherheit und Regression

## Ziel
Das vollständige MVP anhand der Akzeptanzkriterien prüfen.

## Anforderungen
- Alle vorherigen Tasks gegen Akzeptanzkriterien prüfen.
- E2E-Tests mit mindestens zwei unabhängigen Browser-Clients durchführen.
- Raumerstellung, Einladung, Gastbeitritt und parallele Änderungen an gleichen/verschiedenen Spielern testen.
- Parallele Betrachtung unterschiedlicher Schritte, lokale Schritt-Auswahl und lokale Wiedergabe testen.
- Disconnect, Reconnect, Reload, Snapshot-Abgleich, doppelte Commands/Events und Versionslücken testen.
- Nicht autorisierte Zugriffe, manipulierte Payloads, Rate-Limits und Payload-Größen testen.
- Cleanup, Build, Linting, Unit-, Integrations- und E2E-Tests ausführen.

## Akzeptanzkriterien
- [ ] Mindestens zwei Clients bearbeiten zuverlässig gemeinsam eine Strategie.
- [ ] Alle bestätigten Änderungen werden bei berechtigten Teilnehmern konsistent dargestellt.
- [ ] Teilnehmer betrachten Schritte unabhängig und synchronisieren nach Reconnect wieder.
- [ ] Nicht autorisierte Nutzer können keine Raumdaten lesen oder verändern.
- [ ] Bestätigter Zustand übersteht normalen Serverneustart.
- [ ] Builds und automatisierte Tests sind erfolgreich; Einschränkungen sind dokumentiert.
