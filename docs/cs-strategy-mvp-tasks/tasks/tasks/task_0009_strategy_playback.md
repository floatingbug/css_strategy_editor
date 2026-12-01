# Task 0009 – Strategie Schritt für Schritt abspielen

## Ziel

Eine erstellte Strategie als zeitliche Abfolge der gespeicherten Schritte abspielen können.

## Anforderungen

1. Ergänze Steuerelemente zum Starten, Pausieren und Beenden der Wiedergabe.
2. Ermögliche das manuelle Wechseln zum vorherigen und nächsten Schritt.
3. Während der Wiedergabe werden die Schritte in ihrer gespeicherten Reihenfolge durchlaufen.
4. Zeige den aktuell abgespielten Schritt deutlich an.
5. Spielerbewegungen zwischen zwei Schritten sollen visuell animiert werden, soweit Spieler in beiden Schritten vorhanden sind.
6. Wenn ein Spieler nur in einem der beiden Schritte vorhanden ist, soll er ohne fehlerhafte Positionsinterpolation ein- oder ausgeblendet werden.
7. Laufwege des jeweils aktiven Schritts sollen sichtbar sein.
8. Die Wiedergabe darf die gespeicherten Schritt-Zustände nicht verändern.
9. Beim Pausieren bleibt die aktuelle Darstellung erhalten.
10. Beim Beenden wird die Wiedergabe gestoppt und der Editor kehrt in einen klar definierten Zustand zurück.
11. Verhindere mehrere gleichzeitig laufende Wiedergabe-Timer oder Animationsschleifen.

## Akzeptanzkriterien

- [ ] Die Wiedergabe kann gestartet, pausiert und beendet werden.
- [ ] Vorheriger und nächster Schritt können manuell ausgewählt werden.
- [ ] Die automatische Wiedergabe durchläuft die Schritte in der richtigen Reihenfolge.
- [ ] Der aktive Schritt ist jederzeit erkennbar.
- [ ] Spieler werden zwischen zwei Schritten nachvollziehbar animiert, sofern sie in beiden Schritten vorhanden sind.
- [ ] Ein- und Ausblenden von Spielern funktioniert, wenn diese nur in einem Schritt vorhanden sind.
- [ ] Die gespeicherten Schritt-Daten bleiben durch die Wiedergabe unverändert.
- [ ] Pausieren und Fortsetzen funktionieren ohne Sprünge durch doppelte Timer.
- [ ] Beim Verlassen der Ansicht oder Beenden werden laufende Timer und Animationen aufgeräumt.
- [ ] Die Wiedergabe besitzt Tests für Reihenfolge, Pause, Ende und unveränderte Quelldaten.
