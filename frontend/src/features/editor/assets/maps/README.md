# Karten-Assets

Diese Minimaps stammen von **setpos.gg** und stehen unter **CC BY 4.0**.

- Quelle: https://github.com/setposgg/cs2-minimaps
- Lizenz: https://creativecommons.org/licenses/by/4.0/ (siehe `LICENSE-CC-BY-4.0.txt`)
- Credit (Pflicht): **Minimaps by [setpos.gg](https://setpos.gg)**
- Änderungen: Dateien wurden umbenannt und lokal abgelegt; die Grafik selbst wurde nicht verändert.

Counter-Strike 2 ist eine Marke der Valve Corporation. Dieses Projekt steht in keiner
Verbindung zu Valve und wird von Valve nicht unterstützt.

## Enthaltene Karten

Die Dateien liegen pro Karte in einem Ordner `<map-id>/`:

- `<map-id>-2048.png` – dunkle Variante, 2048 px
- `<map-id>-light-2048.png` – helle Variante, 2048 px
- `<map-id>.svg` – dunkle Vektorvariante, `viewBox="0 0 1024 1024"`
- `<map-id>-light.svg` – helle Vektorvariante

| Rang | Karte              | ID               | Status              |
| ---- | ------------------ | ---------------- | ------------------- |
| 1    | Mirage             | `de_mirage`      | enthalten           |
| 2    | Dust II            | `de_dust2`       | enthalten           |
| 3    | Ancient            | `de_ancient`     | enthalten           |
| 4    | Anubis             | `de_anubis`      | enthalten           |
| 5    | Inferno            | `de_inferno`     | enthalten           |
| 6    | Nuke (obere Ebene) | `de_nuke`        | enthalten           |
| 7    | Cache              | `de_cache`       | enthalten           |
| 8    | Overpass           | `de_overpass`    | **nicht enthalten** |
| 9    | Vertigo            | `de_vertigo`     | **nicht enthalten** |
| 10   | Train              | `de_train`       | **nicht enthalten** |
| –    | Cobblestone        | `de_cobblestone` | enthalten (Bonus)   |

Rangfolge: MetaBot/FACEIT, Dezember 2026
(https://metabot.gg/en/cs2/maps/most-played).

Für Overpass, Vertigo und Train bietet setpos.gg keine frei lizenzierten Minimaps an. Die
Original-Radare aus dem Spiel sind Valve-Eigentum und werden laut Projektvorgabe nicht
weiterverteilt. Sie können später ergänzt werden, sobald freie Zeichnungen vorliegen oder
eigene erstellt wurden.

## Koordinaten

Die Kalibrierung in `manifest.json` stammt aus den CS2-Overview-Daten und bezieht sich auf
`radarSize = 1024`. Weltkoordinaten lassen sich so auf normalisierte Bildkoordinaten (0–1)
abbilden:

```text
u = (worldX - posX) / scale / radarSize
v = (posY - worldY) / scale / radarSize
```

Die Y-Achse zeigt im Bild nach unten. Für die 2048-px-Variante werden die Pixelwerte
entsprechend mit 2 multipliziert; die normalisierten Werte bleiben gleich.

Nuke enthält nur die obere Ebene; Positionen auf dem Untergeschoss können mit Positionen
der oberen Ebene überlappen.
