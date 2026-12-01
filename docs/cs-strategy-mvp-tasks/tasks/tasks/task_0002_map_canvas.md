# Task 0002 – Kartenfläche und Map-Rendering

## Ziel

Eine Map aus der Vogelperspektive innerhalb des Editors anzeigen. Die Karte bildet die Grundlage für alle späteren taktischen Elemente.

## Anforderungen

1. Erstelle eine PixiJS-Kartenfläche innerhalb der Editor-Ansicht.
2. Lade die Map-Grafik über eine konfigurierbare Asset-Quelle und nicht über einen fest im Renderer verteilten Dateipfad.
3. Falls noch keine freigegebene Map-Grafik vorhanden ist, verwende ein klar als Platzhalter gekennzeichnetes Testbild.
4. Stelle sicher, dass das Seitenverhältnis der Map erhalten bleibt.
5. Die Karte muss innerhalb des verfügbaren Editor-Bereichs sichtbar sein, ohne unbeabsichtigt abgeschnitten zu werden.
6. Behandle Ladefehler der Map-Grafik verständlich und zeige einen Fehlerzustand in der Oberfläche.
7. Räume PixiJS-Ressourcen beim Entfernen bzw. Unmounten der Vue-Komponente korrekt auf.

## Akzeptanzkriterien

- [ ] Beim Öffnen des Editors wird eine Map-Grafik angezeigt.
- [ ] Die Grafik wird über eine konfigurierbare Asset-Quelle geladen.
- [ ] Das Seitenverhältnis der Karte bleibt erhalten.
- [ ] Die Kartenfläche passt sich an Größenänderungen des verfügbaren Bereichs an.
- [ ] Bei fehlender oder fehlerhafter Grafik erscheint eine verständliche Fehlermeldung oder ein definierter Fallback.
- [ ] Beim Verlassen der Ansicht bleiben keine unnötigen PixiJS-Instanzen oder Event-Listener zurück.
- [ ] Die Anwendung bleibt bei einem fehlenden Map-Asset bedienbar.

## Nicht Bestandteil

- Keine Spieler oder Laufwege.
- Kein Zoom oder Pan.
- Keine Schrittverwaltung.
