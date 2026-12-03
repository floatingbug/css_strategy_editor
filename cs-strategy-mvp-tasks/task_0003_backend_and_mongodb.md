# Task 0003 – Backend-API und MongoDB-Persistenz

## Ziel
Strategieräume und deren bestätigten Zustand dauerhaft speichern und laden können.

## Anforderungen
- Repository-Ports für Strategieräume und Strategiezustände definieren und MongoDB-Adapter implementieren.
- Versioniertes Persistenzmodell für Räume und Strategie-Snapshots anlegen.
- Use Cases zum Erstellen und Laden eines Strategieraums implementieren.
- HTTP-Endpunkte zum Erstellen und Laden eines Raums bereitstellen.
- Benötigte MongoDB-Indizes und kontrollierte Fehlerbehandlung ergänzen.

## Akzeptanzkriterien
- [ ] Ein Raum kann mit initialem Schritt erstellt und gespeichert werden.
- [ ] Ein gespeicherter Raum kann vollständig inklusive aller unabhängigen Schritte geladen werden.
- [ ] Persistenz ist hinter Repository-Ports gekapselt.
- [ ] Repository- und Use-Case-Verhalten ist getestet.
