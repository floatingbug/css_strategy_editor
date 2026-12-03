# Task 0010 – Schritte verwalten und Zustände isolieren

## Ziel
Eine Strategie aus mehreren vollständigen Karten-Zuständen aufbauen.

## Anforderungen
- Schrittübersicht/Timeline bereitstellen; Schritte erstellen, umbenennen, duplizieren, löschen und sortieren.
- Jeder Schritt speichert vollständigen Zustand aus Spielern, Positionen, Ausrichtungen und Laufwegen.
- Duplizieren erzeugt tiefe Kopie; mindestens ein Schritt bleibt erhalten.
- Änderungen an einem Schritt verändern keine anderen Schritte.
- Aktive Schritt-Auswahl bleibt lokal; Schrittstruktur und Inhalte werden serverseitig synchronisiert.

## Akzeptanzkriterien
- [ ] Teilnehmer können unterschiedliche Schritte gleichzeitig geöffnet haben.
- [ ] Änderung an Schritt A verändert Schritt B nicht.
- [ ] Duplizierter Schritt ist unabhängig bearbeitbar.
- [ ] Schrittstruktur und Inhalte werden synchronisiert, lokale Auswahl nicht.
- [ ] Tiefe Kopie, Isolation und Randfälle sind getestet.
