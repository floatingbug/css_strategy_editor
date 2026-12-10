# Player-Position

## Position ermitteln

1. EditorStage: Registriert PixiJS-Events und leitet die Bildschirmkoordinaten weiter.
2. MapController: Rechnet die Koordinaten um, aktualisiert den Spieler und ruft den Use Case auf.
3. FindPlayerMapAreaUseCase: Veranlasst die Erkennung des Callouts.
4. MapAreaService: Prüft die Position anhand der Polygone.

```
frontend/src/features/editor/
│
├── game/
│   └── stages/
│       └── EditorStage.ts
│                 │
│                 │ Klickereignis + Bildschirmkoordinaten
│                 ▼
├── interface-adapters/
│   └── controllers/
│       └── MapController.ts
│                 │
│                 │ Normalisierte Spielerposition
│                 ▼
├── application/
│   └── useCases/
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
3. MapController meldet Spielerposition und erkannten Callout an den EditorStage.
4. PlayerContainer erhält die Spielerposition und zeichnet den Spieler.
5. Der Editor-Store hält den Callout-Zustand; die Vue-Komponente zeigt den Namen an.
