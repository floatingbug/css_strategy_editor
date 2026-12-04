# Callout-Import

Dieses Verzeichnis enthält den Importpfad für extrahierte Callout-Daten. Der Konverter ist
bewusst unabhängig von einem konkreten Extraktor und von einer CS2-Installation.

## Ablauf

```text
Rohdaten (JSON, Welt- oder Radar-Koordinaten)
        ↓  RadarProjection.ts
normalisierte Polygone (0..1)
        ↓  toMapAreas.ts
MapArea[] mit stabilen IDs
        ↓  scripts/convertCallouts.ts
TypeScript-Modul (generated/<map>Areas.ts)
        ↓
MapDefinition.areas
```

## Rohformat

`import/ExtractedCallout.ts` definiert das Format:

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
importiert.

## Projektion

`import/RadarProjection.ts` rechnet Weltkoordinaten mit der Radar-Kalibrierung um:

```text
u = (worldX - posX) / (scale * radarSize)
v = (posY - worldY) / (scale * radarSize)
```

Die Y-Achse des Bildes zeigt nach unten; ein größeres `worldY` ergibt ein kleineres `v`.
Es wird **nicht** durch die Bildbreite geteilt. Ein 2048-px-Bild ändert nur die Pixelgröße,
nicht die normalisierten Koordinaten.

## Polygone außerhalb des Kartenbereichs

Es findet kein Clamping einzelner Eckpunkte statt. Polygone werden mit Sutherland-Hodgman
gegen das Einheitsquadrat beschnitten. Vollständig außerhalb liegende, zu kurze, nicht-finite
oder flächenlose Polygone werden verworfen.

## IDs und Reihenfolge

- Namen werden zu Slugs: `Bombsite A` → `bombsite-a`.
- Kollisionen werden deterministisch mit `-2`, `-3`, … aufgelöst.
- Diakritika werden entfernt (`Über` → `uber`), leere Namen werden zu `callout`.
- Die Reihenfolge der Eingabe bleibt erhalten und ist die Priorität im `MapAreaService`
  (erster Treffer gewinnt).

## Näherung

CS2Callouts bildet aus den Callout-Volumes einen **Convex Hull**. Das ist eine Näherung und
keine exakte, ggf. konkave Bereichsgrenze. Für Spielerpositionen ist das meist ausreichend,
für sehr genaue Grenzen braucht es die Originalgeometrie.

## Lizenz und Herkunft

- `mwridgway/CS2Callouts` hat **keine LICENSE-Datei**; die Nutzung des Codes und der
  extrahierten Daten ist rechtlich nicht geklärt.
- Die extrahierten Geometrien sind von **Valve-Spieldaten** abgeleitet.
- Bis zur Klärung werden **keine** extrahierten Daten und keine generierten
  `generated/*Areas.ts` ins Repository übernommen.
- Dust2 und Inferno behalten deshalb `areas: []`. Mirage bindet die lokal
  generierten Areale ein; die generierte Datei bleibt über `.gitignore`
  ausgeschlossen.
- In-Game-Callouts sind nicht identisch mit allen Community-Callouts. Zonen wie „Ninja“
  oder „Under Balcony“ werden später manuell ergänzt.

## CLI

```bash
# Eigener Rohexport
npm run convert:callouts -- --input ./out/de_mirage.json --map de_mirage

# CS2Callouts-Export (polygon_2d)
npm run convert:callouts -- \
  --input ./out/de_mirage_callouts.json \
  --map de_mirage \
  --from-cs2callouts

# Optional: explizite Ausgabedatei und Radar-Koordinaten
npm run convert:callouts -- --input ./out.json --map de_dust2 --space radar --out ./areas.ts
```

Ohne `--out` schreibt das Skript nach `src/features/editor/maps/generated/<map>Areas.ts`.
Die Datei wird nur lokal erzeugt und darf ohne Freigabe nicht versioniert werden.
