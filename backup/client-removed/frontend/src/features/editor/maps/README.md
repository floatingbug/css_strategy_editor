# Callout-Import

Dieses Verzeichnis enthält den Importpfad für extrahierte Callout-Daten und die
Kartensilhouetten. Der Konverter ist unabhängig von einer CS2-Installation und von
PixiJS/Vue.

## Ablauf

```text
CS2Callouts-JSON (polygon_2d, Weltkoordinaten)
        ↓  RadarProjection.ts
normalisierte Polygone (0..1)
        ↓  clipPolygonToUnitSquare
auf das Bildrechteck begrenzt
        ↓  intersectWithSilhouette (polygon-clipping)
geometrisch mit der äußeren Kartensilhouette verschnitten
        ↓  toMapAreas.ts
MapArea { id, name, polygons: [{ exterior, holes }] }
        ↓  scripts/convertCallouts.ts
TypeScript-Modul (generated/<map>Areas.ts)
        ↓
MapDefinition.silhouette + MapDefinition.areas
```

Die resultierenden Polygone sind die einzige Geometriequelle für Overlay-Rendering
und `MapAreaService`.

## Rohformat

`import/ExtractedCallout.ts` definiert das Eingabeformat:

```json
{
  "callouts": [
    {
      "name": "Bombsite A",
      "polygon": [
        [-3000, 1500],
        [-2500, 1500],
        [-2500, 1000],
        [-3000, 1000]
      ]
    }
  ]
}
```

CS2Callouts verwendet `polygon_2d`; dafür gibt es im CLI den Schalter
`--from-cs2callouts`, der nur das Feld umbenennt. Es wird kein Code aus CS2Callouts
importiert. Die ursprünglichen JSON-Exporte werden nicht verändert.

## Projektion

`import/RadarProjection.ts` rechnet Weltkoordinaten mit der Radar-Kalibrierung um:

```text
u = (worldX - posX) / (scale * radarSize)
v = (posY - worldY) / (scale * radarSize)
```

Die Y-Achse des Bildes zeigt nach unten. Es wird **nicht** durch die tatsächliche
Bildbreite geteilt. Ein 2048-px-Bild ändert nur die Pixelgröße, nicht die
normalisierten Koordinaten.

## Kartensilhouette

Die Silhouette wird pro Karte aus dem `paint-1`-Clip-Path der jeweiligen SVG-Datei
extrahiert. Dabei werden:

- alle Subpaths separat ausgewertet,
- SVG-Transformationen angewendet,
- die verwendeten Pfadbefehle `M`, `L`, `H`, `V`, `C`, `Q`, `Z` unterstützt,
- Kurven in Liniensegmente zerlegt,
- der flächengrößte Subpath als äußere Silhouette verwendet.

Innere Subpaths werden nicht automatisch als Löcher der äußeren Karte verwendet;
dadurch werden keine gültigen Callout-Bereiche entfernt. Das Domain-Modell
unterstützt dennoch Löcher (`Polygon.holes`).

Die SVG-Silhouette wird mit `pngjs` gegen die Alpha-Maske der Radar-PNG validiert.
Schlägt die Validierung fehl, verwendet der Konverter `extractAlphaSilhouette` aus
`AlphaMaskSilhouette.ts` (größte Alpha-Komponente mit gefüllten inneren Löchern,
Marching Squares über `d3-contour`).

Aktuelle Validierung (IoU / precision / recall):

| Karte   | Quelle |    IoU | Precision | Recall |
| ------- | ------ | -----: | --------: | -----: |
| Mirage  | SVG    | 0.9861 |    1.0000 | 0.9861 |
| Dust2   | SVG    | 0.9690 |    1.0000 | 0.9690 |
| Inferno | SVG    | 0.9835 |    1.0000 | 0.9835 |

Die Werte entstehen durch den Vergleich der Vektorsilhouette mit der gefüllten
Alpha-Hauptkomponente. Kleinere Abweichungen entstehen durch Rasterung und
Anti-Aliasing.

## Clipping

Die Reihenfolge ist:

1. ursprüngliche `polygon_2d`-Geometrie lesen,
2. auf normalisierte Radar-Koordinaten projizieren,
3. gegen das Einheitsquadrat begrenzen,
4. mit der äußeren Silhouette verschneiden,
5. alle resultierenden Polygonteile und Löcher übernehmen.

Verwendet wird `polygon-clipping` für konkave Polygone, mehrteilige Ergebnisse und
Löcher. Es findet **keine** Verkleinerung und keine Hüllenbildung über getrennte
Flächen statt. `clipPolygonToUnitSquare()` wird nicht als allgemeine
Silhouetten-Lösung verwendet.

## Domain-Modell

`MapArea` enthält nicht mehr ein einzelnes `points`-Array, sondern:

```ts
interface MapArea {
  id: string
  name: string
  polygons: readonly Polygon[]
}

interface Polygon {
  exterior: readonly Position[]
  holes: readonly (readonly Position[])[]
}
```

`MapDefinition` enthält zusätzlich `silhouette: MapSilhouette`. `MapAreaService`
prüft zuerst die Silhouette und danach alle Polygonteile eines Callouts. Bei
Überschneidungen gewinnt weiterhin der erste Bereich in `areas`.

## IDs und Reihenfolge

- Namen werden weiterhin zu Slugs: `Bombsite A` → `bombsite-a`.
- Kollisionen werden deterministisch mit `-2`, `-3`, … aufgelöst.
- Diakritika werden entfernt, leere Namen werden zu `callout`.
- Die Eingabereihenfolge bleibt erhalten und ist die Priorität im `MapAreaService`.

## Reproduzierbarkeit

Erforderliche lokale Eingaben außerhalb des Repositories:

- `/tmp/opencode/CS2Callouts/out/de_mirage_callouts.json`
- `/tmp/opencode/CS2Callouts/out/de_dust2_callouts.json`
- `/tmp/opencode/CS2Callouts/out/de_inferno_callouts.json`

Im Repository vorhandene Assets:

- `src/features/editor/assets/maps/<map-id>/<map-id>.svg`
- `src/features/editor/assets/maps/<map-id>/<map-id>-2048.png`

Generierung aus `frontend/`:

```bash
npm run convert:callouts -- \
  --input /tmp/opencode/CS2Callouts/out/de_mirage_callouts.json \
  --map de_mirage \
  --from-cs2callouts

npm run convert:callouts -- \
  --input /tmp/opencode/CS2Callouts/out/de_dust2_callouts.json \
  --map de_dust2 \
  --from-cs2callouts

npm run convert:callouts -- \
  --input /tmp/opencode/CS2Callouts/out/de_inferno_callouts.json \
  --map de_inferno \
  --from-cs2callouts
```

Die Ausgabe erfolgt nach `src/features/editor/maps/generated/<map>Areas.ts` und
enthält jeweils `<map>Silhouette` und `<map>Areas`.

Die generierten Dateien werden für den Vercel-Build versioniert. Ein frischer Clone
kann daher direkt `npm run type-check`, `npm run test` und `npm run build` ausführen.
Für eine Neugenerierung werden weiterhin die oben genannten externen CS2-Exporte
benötigt.

Aktueller Datenstand:

| Karte   | Callouts | Polygonteile | Flächenanteil nach Silhouetten-Schnitt |
| ------- | -------: | -----------: | -------------------------------------: |
| Mirage  |       23 |           23 |                             ca. 93.3 % |
| Dust2   |       43 |           43 |                             ca. 89.0 % |
| Inferno |       46 |           46 |                             ca. 90.2 % |

Die Flächenangabe bezieht sich auf die Summe der normalisierten Polygonflächen vor
und nach dem Schnitt und dient nur der Plausibilitätskontrolle.

## Lizenz und Herkunft

- `mwridgway/CS2Callouts` hat **keine LICENSE-Datei**; die Nutzung des Codes und der
  extrahierten Daten ist rechtlich nicht geklärt.
- Die extrahierten Callout-Geometrien sind von **Valve-Spieldaten** abgeleitet.
- Die Radar-Bilder und SVG-Silhouetten stammen von **setpos.gg** und stehen unter
  **CC BY 4.0** (siehe `assets/maps/README.md`).
- Die generierten `generated/*Areas.ts` werden für den Vercel-Build versioniert und
  damit öffentlich im Frontend-Bundle ausgeliefert. Die Rohexporte bleiben außerhalb
  des Repositories.
- Die Lizenz- und Redistributionsfrage ist damit nicht geklärt. Die Versionierung
  der abgeleiteten Geometrien ist eine bewusste Betreiberentscheidung.
- In-Game-Callouts sind nicht identisch mit allen Community-Callouts. Zonen wie
  „Ninja“ oder „Under Balcony“ werden später manuell ergänzt.
