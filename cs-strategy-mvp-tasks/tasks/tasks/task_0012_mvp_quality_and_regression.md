# Task 0012 – MVP-Qualitätssicherung und Regressionstests

## Ziel

Das vollständige MVP anhand der fachlichen Anforderungen prüfen und kritische Fehler vor dem Abschluss beheben.

## Anforderungen

1. Prüfe alle Akzeptanzkriterien der Tasks `0001` bis `0011`.
2. Ergänze oder vervollständige Unit-Tests für Koordinatenumrechnung, Schrittverwaltung, Zustandskopien und Wiedergabe.
3. Ergänze Integrationstests für den Wechsel zwischen Schritten und die Isolation ihrer Zustände.
4. Prüfe den vollständigen Ablauf manuell im Browser:
   - Editor öffnen
   - Spieler auf der Karte platzieren
   - Spieler verschieben und drehen
   - Laufwege zeichnen
   - neuen Schritt erstellen
   - Spieler und Laufwege im neuen Schritt verändern
   - zwischen den Schritten wechseln
   - Strategie abspielen
   - Seite neu laden
   - PNG exportieren
5. Prüfe typische Randfälle:
   - keine Spieler platziert
   - Spieler am Kartenrand
   - Schritt ohne Laufwege
   - Duplizieren und anschließendes Ändern eines Schritts
   - Löschen eines Schritts
   - beschädigte lokale Speicherdaten
   - schnelles Wechseln zwischen Schritten während der Wiedergabe
6. Prüfe, dass keine Timer, Event-Listener oder PixiJS-Ressourcen unnötig weiterlaufen.
7. Behebe gefundene Fehler und dokumentiere bekannte Einschränkungen.
8. Führe Build, TypeScript-Prüfung, Linting und alle relevanten Tests aus.

## Akzeptanzkriterien

- [ ] Alle Akzeptanzkriterien der vorherigen MVP-Tasks wurden überprüft.
- [ ] Der beschriebene manuelle End-to-End-Ablauf funktioniert.
- [ ] Die Schritt-Zustände bleiben unabhängig voneinander.
- [ ] Es gibt keine bekannten kritischen Fehler im MVP-Ablauf.
- [ ] Build, TypeScript-Prüfung, Linting und Tests laufen erfolgreich durch.
- [ ] Ressourcen und Event-Listener werden korrekt aufgeräumt.
- [ ] Bekannte Einschränkungen sind dokumentiert.
- [ ] Das MVP ist lokal startbar und kann von einem anderen Entwickler anhand der Dokumentation geprüft werden.

## QA-Regel

Ein Task darf nicht allein deshalb als bestanden gelten, weil seine Oberfläche existiert. Die zugrunde liegende Funktion muss tatsächlich ausführbar und anhand der Akzeptanzkriterien überprüfbar sein.
