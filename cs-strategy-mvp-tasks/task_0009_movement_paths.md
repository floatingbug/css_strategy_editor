# Task 0009 – Laufwege und Richtungsanzeigen

## Ziel
Spielerbezogene Laufwege auf der Karte zeichnen und gemeinsam bearbeiten.

## Anforderungen
- MovementPath mit stabiler ID, Spielerbezug und normalisierten Wegpunkten modellieren.
- Laufwege zeichnen, abbrechen, auswählen und löschen; Richtungspfeile darstellen.
- Laufwege gehören genau zu einem Schritt.
- Dauerhafte Änderungen als Commands speichern und verteilen; optionale Zeichenvorschau bleibt flüchtig.
- Vorschauen bei Abschluss, Abbruch, Timeout oder Disconnect entfernen.

## Akzeptanzkriterien
- [ ] Nutzer kann Laufweg zeichnen und Spieler zuordnen.
- [ ] Alle Teilnehmer sehen bestätigte Laufwege im gleichen Schritt.
- [ ] Wegpunkte sind normalisiert und korrekt gerendert.
- [ ] Laufwege eines Schritts erscheinen nicht automatisch in anderen Schritten.
- [ ] Vorschau-Bereinigung und CRUD sind getestet.
