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

## Zeichenfläche und MapViewport

Drei Stellen sind beteiligt:

**Renderer**
- kennt die Zeichenfläche
- `renderer.resize(w, h)` aktualisiert `renderer.screen`

**MapContainer**
- bekommt `renderer.screen` im Konstruktor
- weiß dadurch, wie groß die Zeichenfläche ist
- nutzt es für `hitArea` (Klicks) und für den `MapViewport`

**MapViewport**
- bekommt `screen.width`, `screen.height` und `map.width`, `map.height`
- berechnet daraus:

```ts
scale         = min(screen.width / map.width, screen.height / map.height)
displayWidth  = map.width * scale
displayHeight = map.height * scale
offsetX       = (screen.width - displayWidth) / 2
offsetY       = (screen.height - displayHeight) / 2
```

- `renderer.screen` ist die logische Größe in CSS-Pixeln, nicht die Bitmap-Größe.
- `displayWidth`/`displayHeight` sind die tatsächlich gezeichnete Map-Größe, nicht die Zeichenfläche.
- `offsetX`/`offsetY` zentrieren die Map in der Zeichenfläche.

### Umrechnung

```ts
screenX = offsetX + position.x * displayWidth
screenY = offsetY + position.y * displayHeight
```

Und zurück:

```ts
position.x = (screenX - offsetX) / displayWidth
position.y = (screenY - offsetY) / displayHeight
```

- Normalisierte Koordinaten werden erst bei der Darstellung in PixiJS-Koordinaten umgerechnet.
- Die Umrechnung erfolgt zentral im MapViewport und nicht individuell in jedem Renderer.
- Bei Änderungen der Darstellungsgröße wird der Viewport neu berechnet.

### Resize

```text
Editor.resize(w, h)
  → renderer.resize(w, h)     // aktualisiert renderer.screen
  → mapContainer.resize()      // liest screen.width / screen.height
      → neuer MapViewport
      → Radar und Player neu auslegen
```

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

> Die Callout-Erkennung läuft serverseitig. Die frühere Client-Implementierung
> (`MapArea`, `MapAreaService`, generierte Callout-Daten) liegt unter
> `backup/client-removed/`.

### MapArea

- Jede Karte kann mehrere definierte Bereiche besitzen (z. B. A-Spot, B-Spot, Mid, T-Spawn).
- Bereiche werden als Polygone definiert.
- Die Eckpunkte der Polygone verwenden normalisierte Koordinaten zwischen `0` und `1`.
- Jeder Bereich besitzt eine eindeutige ID und einen Namen.

### MapAreaService

Datei: Server-Domain (früher `domain/services/MapAreaService.ts`, jetzt Backup)

- `findAreaAtPosition():` Ermittelt anhand einer Position, in welchem Kartenbereich sich ein Spieler befindet.
- Die Ermittlung erfolgt durch einen Point-in-Polygon-Algorithmus.
- Liegt die Position in keinem definierten Bereich, wird `null` zurückgegeben.
- Liegt die Position in mehreren Bereichen, gilt eine festgelegte Priorität der Bereiche.
