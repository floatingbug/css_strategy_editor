# Player-Position

## Position ermitteln

1. MapContainer: Der erste Klick auf die Karte platziert den Spieler über den PlayerContainer.
2. PlayerContainer: Registriert die Drag-Events und leitet Pixi-Punkte an den PlayerController weiter.
3. PlayerController: Rechnet Pixi-Koordinaten in normalisierte Koordinaten um und ruft die Use Cases auf.
4. UpdatePlayerPositionUseCase: Prüft die Silhouette und verschiebt den Spieler.
5. FindCalloutUseCase: Ermittelt den exakten oder nächstgelegenen Callout.
6. MapAreaService: Prüft die Position anhand der Polygone.
7. PlayerController: Rechnet die neue Position zurück in einen Pixi-Point; der PlayerContainer setzt seine Position.

```
frontend/src/features/editor/
│
├── editor/
│   ├── Editor.ts
│   └── pixi/
│       ├── MapViewport.ts
│       └── containers/
│           ├── MapContainer.ts
│           └── PlayerContainer.ts
│                 │
│                 │ Drag-Event + Pixi-Koordinaten
│                 ▼
├── interface-adapters/
│   └── controllers/
│       └── PlayerController.ts
│                 │
│                 │ Pixi → normalisiert, orchestriert die Use Cases
│                 ▼
├── application/
│   └── useCases/
│       ├── UpdatePlayerPositionUseCase.ts
│       └── FindCalloutUseCase.ts
│                 │
│                 ▼
└── domain/
    └── services/
        └── MapAreaService.ts
```

## Player darstellen

1. UpdatePlayerPositionUseCase liefert den verschobenen Player zurück.
2. FindCalloutUseCase liefert `{ area, matchType }` an den PlayerController.
3. PlayerController gibt die neue Position als Pixi-Point an den PlayerContainer zurück.
4. PlayerContainer setzt seine Position und bleibt sichtbar.
5. PlayerController meldet den Callout an `onCalloutChange`; der Editor-Store hält den Zustand und die Vue-Komponente zeigt den Namen an.
