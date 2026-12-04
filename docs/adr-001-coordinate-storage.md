# ADR-001: Speicherung von Kartenkoordinaten

## Status
Akzeptiert

## Kontext
Spielerpositionen müssen unabhängig von Bildschirmgröße,
Zoom und Auflösung gespeichert werden.

## Entscheidung
Koordinaten werden normalisiert zwischen 0 und 1 gespeichert.

## Begründung
Dadurch bleiben Positionen unabhängig von der
Darstellungsgröße der Karte.

## Konsequenzen
Alle Renderer müssen normalisierte Koordinaten
vor der Darstellung in PixiJS-Pixel umrechnen.
