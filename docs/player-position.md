# Player-Position

## Position ermitteln

1. PixiMapController: Registriert PixiJS-Events und leitet die Bildschirmkoordinaten weiter.
2. MapController: Rechnet die Koordinaten um, aktualisiert den Spieler und ruft den Use Case auf.
3. FindPlayerMapAreaUseCase: Veranlasst die Erkennung des Callouts.
4. MapAreaService: Prüft die Position anhand der Polygone.

```
frontend/src/features/editor/
│
├── presentation/
│   └── pixi/
│       └── controllers/
│           └── PixiMapController.ts
│                 │
│                 │ Klickereignis + Bildschirmkoordinaten
│                 ▼
├── interface-adapter/
│   └── controllers/
│       └── MapController.ts
│                 │
│                 │ Normalisierte Spielerposition
│                 ▼
├── application/
│   └── use-cases/
│       └── FindPlayerMapAreaUseCase.ts
│                 │
│                 ▼
└── domain/
    └── services/
        └── MapAreaService.ts
```

## Player darstellen

1. MapAreaService liefert das Erkennungsergebnis an den Use Case zurück.
2. FindPlayerMapAreaUseCase gibt MapArea | null an den MapController zurück.
3. MapController aktualisiert den Präsentationszustand mit Spielerposition und erkanntem Callout.
4. PlayerMarkerRenderer erhält die Spielerposition und zeichnet den Spieler.
5. Die Vue-Komponente zeigt den erkannten Callout-Namen an.
