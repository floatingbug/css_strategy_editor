# Task 0004 – Spieler-Marker auf der Karte

## Ziel

Bis zu fünf Spieler auf der Karte darstellen und ihre Positionen bearbeiten können.

## Anforderungen

1. Definiere ein typisiertes Spielermodell mit stabiler ID, Spielerkennung und Kartenposition.
2. Stelle fünf unterscheidbare Spieler-Marker bereit, beispielsweise Spieler 1 bis Spieler 5 mit unterschiedlichen Farben oder Nummern.
3. Ermögliche das Platzieren der Spieler auf der Karte.
4. Ermögliche das Auswählen eines Spielers durch Anklicken.
5. Ermögliche das Verschieben eines ausgewählten Spielers per Drag-and-drop.
6. Ermögliche das Drehen bzw. Ändern der Blickrichtung eines Spielers.
7. Ermögliche das Entfernen eines Spielers aus der Karte.
8. Spielerpositionen müssen in normalisierten Kartenkoordinaten gespeichert werden.
9. Die Marker müssen bei Zoom und Pan an der korrekten Position bleiben und eine gut erkennbare Größe behalten.
10. Zeige den ausgewählten Spieler visuell erkennbar an.
11. Halte das Spielermodell unabhängig von PixiJS-Display-Objekten.

## Akzeptanzkriterien

- [ ] Bis zu fünf unterscheidbare Spieler können auf der Karte platziert werden.
- [ ] Jeder Spieler kann einzeln ausgewählt werden.
- [ ] Ein Spieler kann per Drag-and-drop verschoben werden.
- [ ] Die Blickrichtung eines Spielers kann geändert werden und wird sichtbar dargestellt.
- [ ] Ein Spieler kann entfernt werden.
- [ ] Spieler bleiben bei Zoom und Pan an ihrer korrekten Kartenposition.
- [ ] Die gespeicherten Positionen sind normalisiert und unabhängig von der Bildauflösung.
- [ ] Die Darstellung wird aus dem Anwendungszustand abgeleitet und ist nicht selbst die einzige Quelle der Spieldaten.
- [ ] Die zentralen Positions- und Auswahlfunktionen sind getestet.

## Nicht Bestandteil

- Keine Gegner.
- Keine Utility-Objekte.
- Keine Spieleranimation.
