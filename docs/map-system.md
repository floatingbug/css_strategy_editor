# Speichern von Koordinaten

```ts
interface Position {
  x: number
  y: number
}
```


# Kartenmodell

```ts
interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
}
```

# Positionierung von Entities

- Jeder Spieler besitzt eine Position.
- Laufwege bestehen aus mehreren Positionen.
- Positionen beziehen sich immer auf die gesamte Karte.
- Spielerpositionen werden nicht in PixiJS-Pixeln gespeichert.
- Jeder Strategyschritt besitzt seinen eigenen Karten-Zustand.
