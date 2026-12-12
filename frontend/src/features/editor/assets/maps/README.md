# Karten-Assets

Diese Minimaps stammen von **setpos.gg** und stehen unter **CC BY 4.0**.

- Quelle: https://github.com/setposgg/cs2-minimaps
- Lizenz: https://creativecommons.org/licenses/by/4.0/ (siehe `LICENSE-CC-BY-4.0.txt`)
- Credit (Pflicht): **Minimaps by [setpos.gg](https://setpos.gg)**
- Änderungen: Dateien wurden umbenannt und lokal abgelegt; die Grafik selbst wurde nicht verändert.

Counter-Strike 2 ist eine Marke der Valve Corporation. Dieses Projekt steht in keiner
Verbindung zu Valve und wird von Valve nicht unterstützt.

## Enthaltene Karten

- `de_mirage/`
- `de_dust2/`
- `de_inferno/`

Pro Karte liegen diese Varianten vor:

- `<map-id>-2048.png` – dunkle Variante, 2048 px
- `<map-id>-light-2048.png` – helle Variante, 2048 px
- `<map-id>.svg` – dunkle Vektorvariante, `viewBox="0 0 1024 1024"`
- `<map-id>-light.svg` – helle Vektorvariante

Der Client lädt ausschließlich `<map-id>-2048.png` über die Definitionen in
`src/features/editor/maps/definitions/`. Die übrigen Varianten bleiben als Quell-Assets
erhalten.

Weitere Karten und die Kalibrierungsdatei `manifest.json` wurden aus dem Client entfernt
und liegen unter `backup/client-removed/`.
