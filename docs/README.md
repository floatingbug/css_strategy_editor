# Counter-Strike Strategy Editor
## Produktziel

Spieler sollen eine Counter-Strike-Map aus der Vogelperspektive öffnen, bis zu fünf eigene Spieler darauf positionieren, Laufwege einzeichnen und eine Strategie in mehreren Schritten planen und abspielen können.

**Zentrale Produktentscheidung:** Jeder Schritt speichert einen vollständigen, unabhängigen Karten-Zustand. Ein Schritt ist keine bloße Textnotiz und keine Ansammlung von Änderungen, die erst aus allen vorherigen Schritten zusammengesetzt werden muss.

## Aktueller Stand

Bereits umgesetzt:

- Authentifizierung, Account- und Team-Verwaltung
- Strategien anlegen (Spieler aus den Teammitgliedern, automatisch ein Bot pro Spieler, erster Step `Setup` mit Spawn-Platzhaltern), auflisten, öffnen und löschen
- Editor mit drei Karten (`de_mirage`, `de_dust2`, `de_inferno`)
- Editor lädt die `mapId`, den ersten Schritt und alle Team-Spieler mit ihren vorhandenen Positionen aus der Strategie
- alle Team-Spieler der Strategie mit eigenem Marker und Controller
- Bot-Marker auf der Karte mit Drag & Drop und Erstplatzierung per Klick
- Echtzeit-Synchronisation der Bot-Positionen über Socket.IO inklusive Callout
- Bot-Verwaltung im Properties-Panel (anlegen, umbenennen, löschen)
- Echtzeit-Synchronisation der Spielerposition über Socket.IO
- Vorschau während des Draggings ohne Persistenz
- persistierter Commit beim Loslassen mit Bestätigung an alle Clients
- serverseitige Callout-Erkennung (exakt und nächstgelegen)
- vollständige Spielerzustände pro Schritt (`playerStates`): HP, Armor, Geld, Helm, Defuse-Kit, Waffen inklusive Munition und Utility-Inventar
- Bot-Zustände pro Schritt (`botStates`) mit denselben veränderlichen Werten
- Bots anlegen, umbenennen und löschen über die API; Positions- und Zustandseinträge werden über alle Schritte gepflegt
- Bot-Positionen pro Schritt (`botPositions`), unplatzierte Bots werden als `null` gespeichert
- typisierte Actions pro Schritt (`actions`) und serverseitige Berechnung des Folgezustands
- Migration bestehender Strategien auf das Zustandsmodell (`npm run migrate:strategy-states` im Backend)
- Utility-Kaufmenü im Editor (Katalog, Preise und Startbudget kommen vom Backend über `GET /equipment/catalog`; die Auswahl wird über `POST /strategies/{id}/steps/{stepId}/players/{playerId}/purchases` als Kauf-Actions gespeichert)

Noch nicht umgesetzt:

- Laufwege
- Zoom und Pan
- Schrittauswahl und Schritt-Duplizierung im Editor
- Step anlegen/löschen/umsortieren über die API
- Abspielen einer Strategie

## Technische Leitplanken

### Daten- und Koordinatenregeln

- Kartenpositionen werden in einem von der Bildauflösung unabhängigen Koordinatensystem gespeichert.
- Für persistierte Kartenpositionen werden normalisierte Koordinaten verwendet: `x` und `y` liegen zwischen `0` und `1`.
- Zoom und Pan verändern ausschließlich die Darstellung, nicht die gespeicherten Weltkoordinaten.
- Spieler- und Laufwegdaten eines Schritts müssen vollständig und unabhängig von anderen Schritten sein.
- Beim Duplizieren eines Schritts wird dessen Zustand kopiert. Anschließende Änderungen dürfen das Original nicht verändern.
- Keine direkten Referenzen auf verschachtelte Objekte zwischen verschiedenen Schritten teilen.

### Umgang mit Map-Grafiken

Die Anwendung muss eine Map-Grafik über eine klar definierte Asset-Konfiguration laden können. Falls keine freigegebene Counter-Strike-Map-Grafik im Repository vorhanden ist, soll zunächst ein eindeutig als Platzhalter gekennzeichnetes Testbild verwendet werden. Keine Spiel-Dateien aus Counter-Strike extrahieren oder ungeprüft weiterverteilen.
