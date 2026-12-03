# Task 0011 – Gemeinsamen Editor integrieren

## Ziel
Kartenfläche, Schrittverwaltung und Realtime in einer Editor-Oberfläche zusammenführen.

## Anforderungen
- Editor mit Karte, Werkzeugen, Schrittübersicht und Teilnehmeranzeige aufbauen.
- Pinia hält bestätigten Raumzustand und lokalen UI-Zustand; Vorschauen separat halten.
- UI-Aktionen laufen über Controller/Application Use Cases; Realtime-Transport ist gekapselt.
- Ausstehende, bestätigte und abgelehnte Änderungen unterscheiden.
- Gleichzeitige Bearbeitung in mindestens zwei unabhängigen Browser-Sitzungen ermöglichen.

## Akzeptanzkriterien
- [ ] Zwei Browser können denselben Raum öffnen und gemeinsam bearbeiten.
- [ ] Änderungen erscheinen ohne manuelles Neuladen.
- [ ] Beide Clients können unterschiedliche Schritte betrachten.
- [ ] UI greift nicht direkt auf MongoDB oder Socket.IO zu.
- [ ] Keine doppelten Commands durch Event-Handler; Zwei-Client-Integrationstest vorhanden.
