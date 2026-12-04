# Map-System

## Speichern von Koordinaten

```ts
interface Position {
  x: number
  y: number
}
```

- Koordinaten werden normalisiert zwischen `0` und `1` gespeichert.
- `x = 0` entspricht dem linken Kartenrand, `x = 1` dem rechten.
- `y = 0` entspricht dem oberen Kartenrand, `y = 1` dem unteren Kartenrand.
- Koordinaten sind unabhängig von Bildschirmgröße und Auflösung.

## Kartenmodell

```ts
interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
}
```

- Jede Karte besitzt eine eindeutige ID.
- `width` und `height` beschreiben die Originalgröße der Kartengrafik in Pixeln.
- `imagePath` verweist auf die Kartengrafik.

## Positionierung von Entities

- Jeder Spieler besitzt eine Position.
- Laufwege bestehen aus mehreren Positionen.
- Positionen beziehen sich immer auf die gesamte Karte.
- Spielerpositionen werden nicht in PixiJS-Pixeln gespeichert.
- Jeder Strategyschritt besitzt seinen eigenen Karten-Zustand.
- Alle Entities verwenden dasselbe Koordinatensystem.

## Gespeicherte Koordinaten in PixiJS-Koordinaten umrechnen

- Normalisierte Koordinaten werden erst bei der Darstellung in PixiJS-Pixel umgerechnet.
- `pixelX = position.x * mapWidth`
- `pixelY = position.y * mapHeight`
- Die Umrechnung erfolgt zentral und nicht individuell in jedem Renderer.
- Bei Änderungen der Darstellungsgröße werden die Pixelkoordinaten neu berechnet.

## Kamera und Zoom

- Die Kamera beeinflusst ausschließlich die Darstellung, niemals die gespeicherten Positionen.
- Zoom vergrößert oder verkleinert die Kartenansicht.
- Die Karte kann innerhalb des Viewports verschoben werden.
- Benutzerinteraktionen werden unter Berücksichtigung von Zoom und Kameraposition in Kartenkoordinaten umgerechnet.
- Spieler und Laufwege bleiben an ihrer Kartenposition.

## Echtzeit-Kollaboration

- Alle Teilnehmer verwenden dasselbe Koordinatensystem.
- Positionsänderungen werden als normalisierte Koordinaten übertragen.
- Der Server validiert und speichert bestätigte Änderungen.
- Bestätigte Änderungen werden an alle Raumteilnehmer verteilt.
- Temporäre Drag-Vorschauen werden nicht dauerhaft gespeichert.
- Die lokale Kamera und Zoomstufe werden nicht synchronisiert.
- Jeder Teilnehmer kann unabhängig zoomen, die Karte verschieben und einen Strategyschritt auswählen.

## Berechnung Koordinate → Kartenbereich

### MapArea

- Jede Karte kann mehrere definierte Bereiche besitzen (z. B. A-Spot, B-Spot, Mid, T-Spawn).
- Bereiche werden als Polygone definiert.
- Die Eckpunkte der Polygone verwenden normalisierte Koordinaten zwischen `0` und `1`.
- Jeder Bereich besitzt eine eindeutige ID und einen Namen.

### MapAreaService

Datei: `domain/services/MapAreaService.ts`

- `findAreaAtPosition():` Ermittelt anhand einer Position, in welchem Kartenbereich sich ein Spieler befindet.
- Die Ermittlung erfolgt durch einen Point-in-Polygon-Algorithmus.
- Liegt die Position in keinem definierten Bereich, wird `null` zurückgegeben.
- Liegt die Position in mehreren Bereichen, gilt eine festgelegte Priorität der Bereiche.
