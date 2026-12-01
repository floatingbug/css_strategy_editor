# Task 0007 – Datenmodell und State-Management für Strategie-Schritte

## Ziel

Ein fachliches Datenmodell und einen zentralen Anwendungszustand für Strategien und ihre Schritte einführen. Jeder Schritt speichert einen vollständigen, unabhängigen Karten-Zustand.

## Anforderungen

1. Definiere ein Strategie-Modell mit stabiler ID, Name, ausgewählter Map und geordneter Liste von Schritten.
2. Definiere ein Schritt-Modell mit stabiler ID, Name und vollständigem Zustand.
3. Der Zustand eines Schritts enthält mindestens:
   - Position und Blickrichtung aller auf der Karte vorhandenen Spieler
   - alle Laufwege dieses Schritts
4. Ein Schritt muss seinen Zustand vollständig enthalten. Der Zustand darf nicht ausschließlich durch das Aufsummieren vorheriger Schritte entstehen.
5. Definiere eine klare Regel für Spieler, die in einem Schritt nicht auf der Karte platziert sind.
6. Implementiere die Anwendungszustände und Aktionen in Pinia oder passend zur vorhandenen State-Management-Struktur.
7. Unterstütze das Erstellen eines ersten Schritts.
8. Unterstütze das Duplizieren eines Schritts inklusive vollständiger Kopie seines Zustands.
9. Unterstütze das Umbenennen eines Schritts.
10. Unterstütze das Löschen eines Schritts. Eine Strategie muss mindestens einen Schritt behalten.
11. Unterstütze die Änderung der Reihenfolge von Schritten.
12. Änderungen an einem Schritt dürfen keine anderen Schritte verändern.
13. Verwende stabile IDs statt Array-Indizes als Identität von Schritten und Spielern.

## Akzeptanzkriterien

- [ ] Eine Strategie kann mehrere Schritte enthalten.
- [ ] Jeder Schritt enthält einen vollständigen Zustand mit Spielern und Laufwegen.
- [ ] Ein Schritt kann erstellt, umbenannt, dupliziert und gelöscht werden.
- [ ] Die Reihenfolge der Schritte kann verändert werden.
- [ ] Eine Strategie besitzt immer mindestens einen Schritt.
- [ ] Das Duplizieren erzeugt eine unabhängige Kopie des vollständigen Zustands.
- [ ] Änderungen an Schritt A verändern Schritt B nicht.
- [ ] Schritt- und Spieleridentitäten beruhen auf stabilen IDs und nicht auf Array-Indizes.
- [ ] Die fachlichen Regeln besitzen automatisierte Tests, insbesondere für Kopieren, Löschen und Zustandsisolation.

## Wichtige fachliche Regel

Wenn Schritt 1 und Schritt 2 dieselben Spieler enthalten, sind ihre Positionsobjekte trotzdem getrennte Daten. Eine Positionsänderung in Schritt 2 darf Schritt 1 nicht verändern.
