# Task 0006 – Laufwege und Bewegungsrichtungen zeichnen

## Ziel

Für Spieler Laufwege auf der Karte einzeichnen und mit Richtungspfeilen visualisieren können.

## Anforderungen

1. Definiere ein typisiertes Laufwegmodell mit stabiler ID, zugehörigem Spieler, Startposition und einer oder mehreren Wegpositionen.
2. Laufwege verwenden dasselbe normalisierte Koordinatensystem wie Spielerpositionen.
3. Ermögliche, einen Laufweg für einen ausgewählten Spieler durch Setzen von Wegpunkten zu erstellen.
4. Stelle Laufwege als gut erkennbare Linien dar.
5. Stelle die Bewegungsrichtung durch Pfeilspitzen oder vergleichbare Richtungsindikatoren dar.
6. Ermögliche das Abbrechen einer noch nicht abgeschlossenen Zeichnung.
7. Ermögliche das Löschen eines ausgewählten Laufwegs.
8. Laufwege müssen einem Spieler zugeordnet sein, dürfen aber nicht mit dessen aktueller Position verwechselt werden.
9. Laufwege müssen bei Zoom, Pan und Größenänderung korrekt auf der Karte liegen.
10. Trenne Laufwegdaten von PixiJS-Grafikobjekten.

## Akzeptanzkriterien

- [ ] Für einen ausgewählten Spieler kann ein Laufweg erstellt werden.
- [ ] Ein Laufweg kann mehrere Wegpunkte enthalten.
- [ ] Die Verbindung der Wegpunkte wird als Linie dargestellt.
- [ ] Die Laufrichtung ist visuell erkennbar.
- [ ] Ein unvollständiger Laufweg kann abgebrochen werden.
- [ ] Ein bestehender Laufweg kann ausgewählt und gelöscht werden.
- [ ] Laufwege bleiben bei Zoom, Pan und Größenänderung korrekt positioniert.
- [ ] Laufwege sind einem Spieler eindeutig zugeordnet.
- [ ] Die Laufwegdaten können unabhängig von PixiJS gespeichert und getestet werden.
