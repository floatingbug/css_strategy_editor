# Counter-Strike Strategy Editor – MVP Tasks

Dieses Verzeichnis enthält die umsetzbaren Tasks für das erste MVP eines taktischen Strategy-Editors.

## Produktziel

Spieler sollen eine Counter-Strike-Map aus der Vogelperspektive öffnen, bis zu fünf eigene Spieler darauf positionieren, Laufwege einzeichnen und eine Strategie in mehreren Schritten planen und abspielen können.

**Zentrale Produktentscheidung:** Jeder Schritt speichert einen vollständigen, unabhängigen Karten-Zustand. Ein Schritt ist keine bloße Textnotiz und keine Ansammlung von Änderungen, die erst aus allen vorherigen Schritten zusammengesetzt werden muss.

## MVP-Grenzen

Im MVP enthalten:
- eine konfigurierte Map
- fünf unterscheidbare Spieler-Marker
- Spieler auswählen, verschieben, drehen und entfernen
- Laufwege mit Richtungspfeilen
- Schritte anlegen, umbenennen, duplizieren, löschen und wechseln
- jeder Schritt besitzt seinen eigenen vollständigen Zustand
- einfache Wiedergabe der Strategie
- lokales Speichern und Laden im Browser
- Export des aktuellen Schritts als PNG

Nicht Bestandteil des MVP:
- Benutzerkonten und Backend
- Multiplayer bzw. Echtzeit-Kollaboration
- Utility-Planung (Smoke, Flash, Molotov, HE)
- Gegner-KI oder Simulation echter Spielmechaniken
- öffentliche Strategie-Bibliothek
- Kommentare, Chat oder Teamverwaltung
- mehrere Maps gleichzeitig

## Technische Leitplanken

Die Tasks gehen von folgendem Stack aus:
- Vue 3 mit Composition API und TypeScript
- Pinia für anwendungsweiten Zustand
- PixiJS für die interaktive Kartenfläche
- Browser `localStorage` für die MVP-Persistenz

Falls im bestehenden Repository bereits Konventionen oder eine Architektur vorgegeben sind, sollen diese beibehalten werden. Keine bestehende Struktur ohne Grund ersetzen.

### Daten- und Koordinatenregeln

- Kartenpositionen werden in einem von der Bildauflösung unabhängigen Koordinatensystem gespeichert.
- Für persistierte Kartenpositionen werden normalisierte Koordinaten verwendet: `x` und `y` liegen zwischen `0` und `1`.
- Zoom und Pan verändern ausschließlich die Darstellung, nicht die gespeicherten Weltkoordinaten.
- Spieler- und Laufwegdaten eines Schritts müssen vollständig und unabhängig von anderen Schritten sein.
- Beim Duplizieren eines Schritts wird dessen Zustand kopiert. Anschließende Änderungen dürfen das Original nicht verändern.
- Keine direkten Referenzen auf verschachtelte Objekte zwischen verschiedenen Schritten teilen.

### Umgang mit Map-Grafiken

Die Anwendung muss eine Map-Grafik über eine klar definierte Asset-Konfiguration laden können. Falls keine freigegebene Counter-Strike-Map-Grafik im Repository vorhanden ist, soll zunächst ein eindeutig als Platzhalter gekennzeichnetes Testbild verwendet werden. Keine Spiel-Dateien aus Counter-Strike extrahieren oder ungeprüft weiterverteilen.

## Reihenfolge und Parallelisierung

Die Task-Nummern geben die empfohlene Reihenfolge an. Tasks dürfen parallel bearbeitet werden, wenn ihre Abhängigkeiten erfüllt sind:

- `0001` zuerst.
- `0002` und `0003` bauen auf `0001` auf.
- `0004` baut auf `0002` und `0003` auf.
- `0005` baut auf `0004` auf.
- `0006` kann nach `0004` parallel zu `0005` vorbereitet werden, muss aber in die Schritt-Datenstruktur integrierbar sein.
- `0007` kann nach `0001` beginnen; die Integration mit Spieler- und Laufwegdaten erfolgt nach `0004` und `0006`.
- `0008` benötigt `0004`, `0006` und `0007`.
- `0009` benötigt `0008`.
- `0010` benötigt das Datenmodell aus `0007` und die Editor-Integration aus `0008`.
- `0011` benötigt die Kartenfläche aus `0002` und die integrierte Oberfläche aus `0008`.
- `0012` prüft das vollständige MVP.

Jeder Task muss mit Tests abgeschlossen werden, soweit für die jeweilige Funktion sinnvoll. Ein Task gilt nicht als abgeschlossen, wenn nur die Oberfläche vorhanden ist und die beschriebenen Interaktionen nicht funktionieren.
