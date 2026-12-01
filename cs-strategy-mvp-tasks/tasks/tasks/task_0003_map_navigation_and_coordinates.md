# Task 0003 – Karten-Navigation und Koordinatensystem

## Ziel

Die Map soll gezoomt und verschoben werden können. Gleichzeitig wird ein auflösungsunabhängiges Koordinatensystem eingeführt, auf das alle späteren Elemente zugreifen.

## Anforderungen

1. Ermögliche das Hinein- und Herauszoomen in die Karte, beispielsweise über Mausrad oder geeignete UI-Steuerelemente.
2. Ermögliche das Verschieben der Karte durch Ziehen mit einer dafür vorgesehenen Mausinteraktion.
3. Begrenze Zoomstufen auf sinnvolle Minimal- und Maximalwerte.
4. Verhindere, dass die Karte durch Pan vollständig und dauerhaft außerhalb des sichtbaren Editor-Bereichs verschoben werden kann.
5. Definiere eine klare Umrechnung zwischen Bildschirmkoordinaten und normalisierten Kartenkoordinaten.
6. Persistierbare Kartenkoordinaten müssen unabhängig von Zoom, Pan und Bildschirmgröße sein.
7. Stelle Funktionen für die Umrechnung in beide Richtungen bereit und teste sie.
8. Interaktionen mit späteren Markern müssen dieselbe Koordinatenlogik verwenden.

## Akzeptanzkriterien

- [ ] Die Map lässt sich hinein- und herauszoomen.
- [ ] Die Map lässt sich innerhalb des Editor-Bereichs verschieben.
- [ ] Zoom und Pan verändern nicht die zugrunde liegenden Kartenpositionen.
- [ ] Eine Position auf der Karte kann in normalisierte Koordinaten zwischen `0` und `1` umgerechnet werden.
- [ ] Normalisierte Koordinaten können wieder korrekt in die dargestellte Kartenposition umgerechnet werden.
- [ ] Die Umrechnung funktioniert auch nach Zoom, Pan und Größenänderung des Fensters.
- [ ] Die Koordinatenumrechnung besitzt automatisierte Tests für Rand- und typische Fälle.

## Nicht Bestandteil

- Keine Spieler-Marker.
- Keine Laufwege.
- Keine Schrittverwaltung.
