# Map-System

## Implementierungsstand

Aktuell implementiert:

- normalisierte Kartenkoordinaten (`0..1`)
- drei Map-Definitionen: `de_mirage`, `de_dust2`, `de_inferno`
- Map-Auswahl über die `mapId` der geladenen Strategie
- `MapViewport` zum Einpassen und Zentrieren der Map in die Zeichenfläche
- Resize von Renderer, Map und Spieler
- Spieler- und Bot-Positionen pro Strategie-Schritt
- Editor mit genau einem Spieler
- Startposition aus `Step.playerPositions`
- Echtzeit-Vorschau während des Draggings und persistierter Commit beim Loslassen
- serverseitige Callout-Erkennung aus normalisierten Positionen
- exakter und nächstgelegener Callout mit `calloutMatchType`
- Start-Callout per Socket-Ack

Noch nicht implementiert:

- Zoom und Pan (Kamera)
- Laufwege
- Darstellung mehrerer Spieler im Editor
- Schrittauswahl im Editor
- Duplizieren von Schritten
- Abspielen einer Strategie

## Speichern von Koordinaten

```ts
interface Position {
  x: number
  y: number
}
```

- Koordinaten werden normalisiert zwischen `0` und `1` gespeichert.
- `x = 0` entspricht dem linken Kartenrand, `x = 1` dem rechten.
- `y = 0` entspricht dem oberen Kartenrand, `y = 1` dem unteren.
- Koordinaten sind unabhängig von Bildschirmgröße und Auflösung.

## Kartenmodell

```ts
interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
  spawnPoints: {
    T: Position[]
    CT: Position[]
  }
}
```

- Jede Karte besitzt eine eindeutige ID.
- `width` und `height` beschreiben die Originalgröße der Kartengrafik in Pixeln.
- `imagePath` verweist auf die Kartengrafik.
- `spawnPoints` enthält feste normalisierte Spawn-Punkte pro Seite (`T`/`CT`).
- Die Definitionen liegen unter `frontend/src/features/editor/maps/definitions/`.
- `getMapDefinition(mapId)` liefert die Definition oder `null`.
- `createMapContainer(mapId, …)` erzeugt den passenden PixiJS-Container.
- Der Editor verwendet die `mapId` der Strategie; ohne Strategie-Kontext ist Mirage die Default-Map.

## Positionierung von Entities

- Die persistierte Position eines Spielers liegt pro Schritt in `Step.playerPositions`.
- Bot-Positionen liegen pro Schritt in `Step.botPositions`.
- Der Editor hält für jeden Team-Spieler einen lokalen `Player`-Zustand und einen eigenen `PlayerController`.
- Positionen beziehen sich immer auf die gesamte Karte.
- Spielerpositionen werden nicht in PixiJS-Pixeln gespeichert.
- Jeder Strategie-Schritt besitzt seinen eigenen Karten-Zustand.
- Alle Entities verwenden dasselbe Koordinatensystem.
- Laufwege sind geplant, aber noch nicht Teil des Datenmodells.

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

### Container-Hierarchie

```text
MapContainer
  ├── Radar-Sprite
  └── PlayersContainer
        ├── PlayerContainer (Spieler 1)
        ├── PlayerContainer (Spieler 2)
        └── …
```

Der `Editor` erzeugt den `PlayersContainer` in `init()`. Dieser erzeugt pro
`Player` einen `PlayerController` und einen `PlayerContainer` und hängt die
Container als Kinder ein. `MapContainer` delegiert Layout, Klick-Platzierung
und Aufräumen an den `PlayersContainer`.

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
- Die Umrechnung erfolgt zentral im `MapViewport` und nicht individuell in jedem Renderer.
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

> Aktuell nicht implementiert. Die Map wird nur in die Zeichenfläche eingepasst;
> Zoom und Pan gibt es noch nicht.

Geplantes Verhalten:

- Die Kamera beeinflusst ausschließlich die Darstellung, niemals die gespeicherten Positionen.
- Zoom vergrößert oder verkleinert die Kartenansicht.
- Die Karte kann innerhalb des Viewports verschoben werden.
- Benutzerinteraktionen werden unter Berücksichtigung von Zoom und Kameraposition in Kartenkoordinaten umgerechnet.
- Spieler und Laufwege bleiben an ihrer Kartenposition.

## Echtzeit-Kollaboration

Implementiert:

- Alle Teilnehmer verwenden dasselbe Koordinatensystem.
- Positionsänderungen werden als normalisierte Koordinaten übertragen.
- Der Server validiert und speichert bestätigte Änderungen.
- Bestätigte Änderungen werden an alle Raumteilnehmer verteilt.
- Temporäre Drag-Vorschauen werden nicht dauerhaft gespeichert.
- Vorschauen werden nur an die anderen Clients im Strategie-Room gesendet.
- Der Commit wird an alle Clients inklusive Sender bestätigt.
- Der Server berechnet den Callout für Vorschau, Commit und Startposition.
- Callouts werden nicht persistiert, sondern bei Bedarf aus Position und
  Karten-Geometrie berechnet.

Noch nicht implementiert:

- unabhängige Kamera-/Zoom-Synchronisation
- Auswahl eines Strategie-Schritts im Editor

## Berechnung Koordinate → Callout

Die Callout-Erkennung läuft vollständig im Backend unter
`backend/src/features/map/`. Das Frontend enthält keine Kartenbereichs- oder
Callout-Geometrie und führt keine Point-in-Polygon- oder Distanzberechnung aus.

### Datenmodell

- `MapCalloutData` enthält `mapId`, `silhouette` und `areas`.
- `MapArea` ist ein benannter Bereich mit einem oder mehreren Polygonen.
- `Polygon` besteht aus einem Außenring und optionalen inneren Löchern.
- `MapSilhouette` begrenzt die begehbare Fläche der Karte.
- Alle Koordinaten sind normalisiert zwischen `0` und `1`.
- Die generierten Geometrien für `de_mirage`, `de_dust2` und `de_inferno`
  liegen unter `backend/src/features/map/data/generated/`.

### MapAreaService

- `findAreaAtPosition()` ermittelt den exakten Kartenbereich einer Position.
- Die Ermittlung erfolgt durch einen Point-in-Polygon-Algorithmus inklusive
  Kanten, Löchern und mehrteiligen Polygonen.
- Liegt die Position in mehreren Bereichen, gewinnt der erste Eintrag in
  `areas`.

### findCallout

- `findCallout(mapId, position)` liefert einen `CalloutResult`.
- Exakter Polygontreffer → `matchType: 'exact'`.
- Innerhalb der Silhouette, aber in keinem Callout → nächstgelegener Callout
  mit `matchType: 'nearest'`.
- Außerhalb der Silhouette → `null`.
- Unbekannte `mapId` oder fehlende Geometrie → `null`.
- Der Callout wird nicht persistiert.

### Übertragung

- `player:move` und `player:move:end` enthalten `callout` und
  `calloutMatchType`.
- `player:callout-request` liefert den Callout für die Startposition per Ack,
  ohne zu persistieren oder zu broadcasten.
- Das Frontend zeigt nur `callout` und `calloutMatchType` an.

## Herkunft der Callout-Geometrien

- Die Callout-Geometrien wurden aus extrahierten CS2-Callout-Daten und den
  Radar-/SVG-Silhouetten der Karten abgeleitet.
- Die Radar- und SVG-Assets unter
  `frontend/src/features/editor/assets/maps/` stammen von **setpos.gg** und
  stehen unter **CC BY 4.0**.
- Die Rechte an den abgeleiteten Callout-Geometrien sind nicht abschließend
  geklärt.
- Die generierten Dateien liegen versioniert unter
  `backend/src/features/map/data/generated/`.
