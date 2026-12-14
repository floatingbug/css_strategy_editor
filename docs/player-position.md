# Player-Position

## Editor-Kontext

Der Editor wird mit einer Strategie geöffnet:

```text
/editor?strategyId=<id>
```

Der „Öffnen“-Button der Strategie-Liste übergibt die `strategyId`. Der
`StrategyController` lädt den API-DTO, der Mapper `toStrategyData` wandelt ihn
in `StrategyData` um, und der `CreateStrategyEntityUseCase` erzeugt daraus das
Domain-Entity `domain/entities/strategy/Strategy`. Beim Laden werden daraus die
`mapId` der Strategie und der erste Schritt nach `order` verwendet. Für alle
Spieler aus `strategy.team.players` werden lokale Player erzeugt; vorhandene
Positionen aus `step.playerPositions` werden direkt übernommen. Der Kartenname
der geladenen Map wird oberhalb der Karte angezeigt.

Hat die Strategie noch keinen Schritt oder Spieler, wird die Karte trotzdem
geladen, aber ohne Echtzeit-Kontext. Eine unbekannte `mapId` führt zu einer
Fehlermeldung. Ohne Strategie-ID startet der Editor als lokale Mirage-Demo ohne
Echtzeit-Anbindung.

## Startposition und Spawn

Beim Anlegen einer Strategie legt das Backend den ersten Schritt `Setup`
(`order: 0`) an. Er enthält für alle Team-Spieler einen Eintrag mit
`position: null`. Eine gespeicherte `null`-Position bedeutet „noch nicht
platziert“.

Beim Öffnen im Editor ordnet der `PlacePlayersAtSpawnUseCase` allen Spielern
ohne Position die Spawn-Punkte der Karte aus der Map-Definition zu. Die Auswahl
richtet sich nach `team.side` (`T` oder `CT`). Bereits gesetzte Positionen
bleiben unverändert. Reichen die Spawn-Punkte nicht für alle Spieler, werden
sie der Reihe nach wiederverwendet.

Derselbe Spawn-Fallback greift bei jedem angezeigten Schritt, also auch nach
einem Step-Wechsel oder einem Realtime-Reload
(`PlayersContainer.applyStep(step, spawnPoints)`). Die zuletzt bekannte
Spawn-Zuordnung ist die Reihenfolge der Team-Spieler; gespeicherte Positionen
haben immer Vorrang.

Die `null`-Position bleibt in der Datenbank bestehen, bis der Spieler im Editor
verschoben und die neue Position bestätigt wurde. Die Spawn-Position ist damit
eine Anzeige- und Startposition im Frontend, keine persistierte Koordinate.

Für Bots gilt derselbe Anzeige-Fallback mit den Spawn-Punkten der **Gegenseite**
(`BotsContainer.applyStep(step, botSpawnPoints)`): unplatzierte Bots erscheinen
dort, werden aber erst beim Ziehen persistiert.

## Regeln für die Übertragung von Spielerbewegungen

- Während des Ziehens Positionsänderungen in begrenzter Frequenz übertragen
  (ca. 25 Mal pro Sekunde, Mindestabstand 40 ms).
- Zwischenstände werden nur an die anderen Clients im Strategie-Room gesendet
  und nicht in MongoDB gespeichert.
- Nach dem Loslassen die endgültige Position verbindlich speichern und an alle
  Clients im Room bestätigen.
- Die Änderungen erst nach erfolgreicher Verarbeitung durch den Server als
  bestätigt betrachten. Der lokale Client darf den Marker während des Ziehens
  optimistisch darstellen, übernimmt den fachlichen Zustand aber aus der
  Server-Nachricht.
- Positionen werden auf dem Client auf `0..1` begrenzt; die verbindliche
  Prüfung bleibt beim Server.

## Socket-Events

| Richtung | Event | Bedeutung |
|---|---|---|
| Client → Server | `strategy:join` | Strategie-Room betreten, Zugriff wird geprüft |
| Client → Server | `strategy:leave` | Strategie-Room verlassen |
| Client → Server | `player:move` | Vorläufige Position, keine Persistenz |
| Client → Server | `player:move:end` | Finale Position, wird persistiert |
| Client → Server | `player:callout-request` | Callout für die Startposition per Ack |
| Server → Room | `player:position-updated` | Position mit `callout`, `calloutMatchType` und `confirmed: true/false` |
| Server → Sender | `player:move:rejected` | Ablehnung inkl. aktueller Serverposition |

## Client-Ablauf

1. `PlayerContainer` erkennt die Mausbewegung.
2. `PlayerController` normalisiert und begrenzt die Position.
3. `MovePlayerUseCase` sendet gedrosselt über den `StrategyRealtimePort`.
4. `SocketStrategyRealtimeAdapter` überträgt die Nachricht per Socket.IO.
5. Empfangene `player:position-updated`-Nachrichten laufen über den Port
   zurück zum `PlayerController`.
6. `ApplyPlayerPositionUpdateUseCase` aktualisiert den lokalen Spieler.
7. `PlayerContainer` setzt die PixiJS-Position.

Der `PlayerController` kennt weder Socket.IO noch den Server. Die technische
Kommunikation liegt vollständig im Adapter. Das Frontend berechnet keine
Callouts und enthält keine Kartenbereichsgeometrie; es zeigt nur die vom Server
gelieferten Werte an.

Nach dem Laden fragt der Editor für jeden Team-Spieler mit Startposition den
Callout per `player:callout-request` ab. Die Anfragen werden gepuffert, bis der
Strategie-Room betreten wurde. Die Anzeige führt die Callouts pro Spieler.

## Server-Ablauf

1. Der Socket-Handler prüft Authentifizierung und Room-Mitgliedschaft.
2. `player:move` validiert die Position, berechnet den Callout und broadcastet
   beides an die anderen Clients im Room.
3. `player:move:end` ruft den serverseitigen Service `commitPlayerPosition`
   auf, der die Position in `Step.playerPositions` schreibt und die Strategie
   persistiert.
4. Danach wird die bestätigte Position inklusive Callout an alle Clients im
   Room gesendet.
5. `player:callout-request` berechnet den Callout für die Startposition und
   antwortet per Ack, ohne zu persistieren oder zu broadcasten.
6. Bei ungültigen Nachrichten oder Versionskonflikten erhält der Sender
   `player:move:rejected` mit der aktuellen verbindlichen Position.

## Callout

Der Callout wird vollständig im Backend aus der normalisierten Position und der
Karten-Geometrie berechnet:

- exakter Polygontreffer → `calloutMatchType: 'exact'`
- innerhalb der Kartensilhouette, aber in keinem Callout → nächstgelegener
  Callout mit `calloutMatchType: 'nearest'`
- außerhalb der Silhouette oder unbekannte Map → `callout: null`

Der Callout wird nicht in der Strategie gespeichert. Das Frontend zeigt für
jeden Spieler `callout` und `calloutMatchType` an; die Locale-Texte
unterscheiden „Callout“ und „Nächster Callout“.
