# Client-Entfernung – Backup

Dieses Verzeichnis enthält Dateien, die aus dem Frontend/Client entfernt wurden,
weil sie nach den Socket.IO- und Architektur-Diagrammen (`docs/socketio-player-move.drawio`
und `docs/player-move-architecture.drawio`) Server-Aufgaben sind.

## Entfernt

### Callout-Erkennung und -Darstellung

- `application/models/PlayerCalloutState.ts`
- `application/useCases/FindCalloutUseCase.ts` + Test
- `domain/entities/mapArea/MapArea.ts`
- `domain/models/MapSilhouette.ts`
- `domain/services/MapAreaService.ts` + Test
- `domain/services/MapAreaDistanceService.ts` + Test
- `domain/valueObjects/Polygon.ts`
- `editor/pixi/containers/CalloutContainer.ts` + Test
- `maps/calloutAreas.integration.test.ts`

### Callout-Daten und Generierung

- `maps/generated/` (Mirage, Dust2, Inferno)
- `maps/import/`
- `scripts/convertCallouts.ts`
- `maps/README.md`

### Unbenutzte Map-Assets

- `de_ancient/`
- `de_anubis/`
- `de_cache/`
- `de_cobblestone/`
- `de_nuke/`
- `manifest.json`
- `maps.json`

## Entfernte Package-Abhängigkeiten

- `d3-contour`
- `pngjs`
- `polygon-clipping`
- `@types/d3-contour`
- `@types/pngjs`
- `tsx`
- Script `convert:callouts`

## Nicht entfernt

- `Player`, `PlayerPosition`, `Step`, `Strategy`
- `PlayerController`, `PlayerContainer`, `MapContainer`, `MapViewport`
- `Editor`, Store und View
- Radar-Assets für Mirage, Dust2 und Inferno
- Lizenzdatei der Map-Assets

## Wiederverwendung

Die Callout-Erkennung, Silhouettenprüfung und Callout-Generierung gehören künftig
in den Server. Die Dateien bleiben hier als Referenz erhalten, sind aber nicht mehr
Teil des Client-Builds.
