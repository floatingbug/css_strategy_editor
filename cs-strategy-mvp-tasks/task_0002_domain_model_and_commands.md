# Task 0002 – Domain-Modell und Änderungsbefehle

## Ziel
Das fachliche Modell für Strategien, Schritte, Spieler und Laufwege unabhängig von Frameworks definieren.

## Anforderungen
- Domain-Modelle für Strategy, StrategyStep, Player, Position und MovementPath definieren.
- Jeder Schritt enthält einen vollständigen, unabhängigen Karten-Zustand.
- Positionen und Wegpunkte verwenden normalisierte Koordinaten von 0 bis 1.
- Fachliche Regeln für Erstellen, Ändern, Duplizieren und Löschen von Schritten definieren.
- Commands mit operationId, baseVersion, Typ und Payload sowie Validierungsregeln modellieren.
- Aktive Schritt-Auswahl ausdrücklich als lokalen UI-Zustand behandeln.

## Akzeptanzkriterien
- [ ] Domain-Modelle sind frei von Framework- und Infrastruktur-Abhängigkeiten.
- [ ] Jeder Schritt kann unabhängig serialisiert und wiederhergestellt werden.
- [ ] Duplizieren erzeugt eine tiefe Kopie ohne geteilte veränderbare Objekt-Referenzen.
- [ ] Ungültige Koordinaten und fachlich unzulässige Operationen werden erkannt; Unit-Tests decken Regeln ab.
