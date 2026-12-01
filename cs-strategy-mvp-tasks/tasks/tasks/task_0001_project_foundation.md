# Task 0001 – Projektgrundlage und technische Struktur

## Ziel

Eine stabile technische Grundlage für den Counter-Strike Strategy Editor schaffen. Die bestehende Anwendung soll weiterhin startbar und testbar sein.

## Anforderungen

1. Untersuche zuerst das vorhandene Repository und dokumentiere kurz den bestehenden Stack, die Startbefehle und die Testbefehle.
2. Verwende Vue 3, TypeScript und Pinia, sofern diese Technologien nicht bereits durch eine bestehende Projektentscheidung ersetzt wurden.
3. Richte PixiJS als Rendering-Technologie für die spätere interaktive Kartenfläche ein.
4. Trenne Vue-Oberfläche und PixiJS-Rendering so, dass Vue die Bedienoberfläche verwaltet und PixiJS die interaktive Kartenfläche rendert.
5. Lege eine nachvollziehbare Struktur für Features, Domain-Modelle, Anwendungslogik und Infrastruktur an. Passe sie an vorhandene Repository-Konventionen an.
6. Richte TypeScript-Prüfung, Linting und Tests gemäß den vorhandenen Projektwerkzeugen ein. Führe keine unnötigen neuen Werkzeuge ein.
7. Erstelle eine einfache Editor-Ansicht mit einem klar erkennbaren Bereich für die spätere Kartenfläche.
8. Dokumentiere notwendige Entwicklungsbefehle, falls sie noch nicht dokumentiert sind.

## Akzeptanzkriterien

- [ ] Die Anwendung lässt sich mit den dokumentierten Befehlen starten.
- [ ] Die Anwendung lässt sich mit den vorhandenen bzw. eingerichteten Tests prüfen.
- [ ] TypeScript meldet keine neu eingeführten Fehler.
- [ ] PixiJS ist installiert und kann in einer Vue-Komponente initialisiert werden.
- [ ] Die Editor-Ansicht zeigt einen vorgesehenen Kartenbereich.
- [ ] Vue-Oberfläche und PixiJS-Rendering sind nicht unnötig miteinander vermischt.
- [ ] Die bestehende Projektstruktur wurde berücksichtigt und nicht ohne Grund ersetzt.
- [ ] Die README bzw. Projektdokumentation enthält die relevanten Start- und Prüfkommandos.

## Nicht Bestandteil

- Keine fertige Karte.
- Keine Spieler-Marker.
- Keine Schrittverwaltung.
- Keine Persistenz.
