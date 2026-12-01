# Task 0011 – Aktuellen Schritt als PNG exportieren

## Ziel

Der Benutzer kann die aktuelle Kartenansicht mit den taktischen Elementen als PNG-Bild exportieren.

## Anforderungen

1. Ergänze eine sichtbare Export-Aktion.
2. Exportiert werden die Map und die taktischen Elemente des aktuell ausgewählten Schritts.
3. UI-Elemente wie Seitenleiste, Werkzeugleiste und Schrittleiste dürfen nicht Teil des exportierten Bildes sein.
4. Das exportierte Bild soll eine sinnvolle Auflösung und das Seitenverhältnis der Map beibehalten.
5. Der Export muss den tatsächlichen Zustand des ausgewählten Schritts verwenden, nicht einen möglicherweise gerade animierten Zwischenzustand.
6. Verwende einen verständlichen Dateinamen, der Strategie und Schritt berücksichtigt.
7. Zeige bei einem fehlgeschlagenen Export eine verständliche Rückmeldung.

## Akzeptanzkriterien

- [ ] Der aktuelle Schritt kann über eine sichtbare Aktion als PNG exportiert werden.
- [ ] Das PNG enthält die Map, Spieler und Laufwege des ausgewählten Schritts.
- [ ] Editor-Bedienelemente sind nicht im PNG enthalten.
- [ ] Das Bild besitzt ein sinnvolles Seitenverhältnis und eine brauchbare Auflösung.
- [ ] Der Export verwendet den gespeicherten Zustand des aktiven Schritts.
- [ ] Der Dateiname ist verständlich und enthält Strategie- und Schrittbezug.
- [ ] Fehler beim Export werden verständlich angezeigt.
