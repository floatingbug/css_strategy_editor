# Task 0008 – Spieler-Marker platzieren und bearbeiten

## Ziel
Spieler auf der Karte platzieren und gemeinsam bearbeiten können.

## Anforderungen
- Spieler-Marker mit stabiler ID und Spielerkennung modellieren; bis zu fünf Spieler unterstützen.
- Marker platzieren, auswählen, verschieben, drehen und entfernen.
- Positionen normalisiert speichern und PixiJS-Display-Objekte von Domain-Modellen trennen.
- Dauerhafte Änderungen als Realtime-Commands senden; während Drag optional flüchtige Vorschauen übertragen.
- Endgültige Position erst beim Loslassen dauerhaft speichern; bei Ablehnung bestätigten Zustand wiederherstellen.

## Akzeptanzkriterien
- [ ] Marker können erstellt, ausgewählt, verschoben, gedreht und gelöscht werden.
- [ ] Alle Teilnehmer sehen bestätigte Änderungen zeitnah.
- [ ] Drag erzeugt nicht für jedes Pixel eine dauerhafte Datenbankänderung.
- [ ] Vorschauen werden nicht persistiert; abgelehnte Änderungen rollen sichtbar zurück.
- [ ] Domain- und Realtime-Verhalten ist getestet.
