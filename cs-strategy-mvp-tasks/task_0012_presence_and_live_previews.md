# Task 0012 – Teilnehmer-Präsenz und Live-Vorschauen

## Ziel
Sichtbar machen, wer im Raum ist, und ausgewählte flüchtige Interaktionen live anzeigen.

## Anforderungen
- Aktuell verbundene Teilnehmer anzeigen und Status per Socket/Heartbeat aktualisieren.
- Temporäre Drag- und optional Laufweg-Zeichenvorschauen übertragen.
- Vorschauen enthalten Teilnehmer- und Objektbezug, werden aber nicht persistiert.
- Vorschauen bei Abschluss, Abbruch, Disconnect oder Timeout entfernen.
- Vorschau-Events rate-limiten und Payloads begrenzen.

## Akzeptanzkriterien
- [ ] Teilnehmer sehen, wer verbunden ist.
- [ ] Andere sehen Drag-Vorschau, ohne bestätigten Zustand zu verändern.
- [ ] Nach Abschluss wird bestätigte Änderung übernommen und Vorschau entfernt.
- [ ] Verwaiste Vorschauen verschwinden; Reload stellt keine Vorschau wieder her.
- [ ] Präsenz, Bereinigung und Limits sind getestet.
