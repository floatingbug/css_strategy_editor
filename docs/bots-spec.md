# Feature Specification: Bots im CS2 Strategy Editor

**Status:** In Umsetzung (Backend)  
**Feature:** Bot-System  
**Ziel:** Integration taktischer Bots als eigenständige Einheiten innerhalb einer Strategie.

> **Hinweis:** Dieses Dokument wurde mit dem tatsächlichen Datenmodell abgeglichen.
> Den aktuellen Umsetzungsstand und die dabei getroffenen Entscheidungen beschreibt §13.
> Nicht mehr gültige Annahmen (z. B. „kein Positionseintrag für unplatzierte Bots")
> wurden korrigiert.

---

## 1. Zielsetzung

Bots sollen als taktische Einheiten auf der CS2-Map platziert, verschoben und über mehrere Strategy-Steps hinweg verwaltet werden können.

Sie dienen als Platzhalter für gegnerische Spieler oder andere taktische Einheiten.

Bots sollen sich hinsichtlich ihrer Positionierung ähnlich wie normale Spieler verhalten, bleiben aber eigenständige Domain-Entitäten.

### Grundprinzipien

- Bots sind unabhängig von normalen Spielern.
- Bots besitzen keine Benutzerzuordnung.
- Bot-Definitionen gehören zur Strategy.
- Bot-Positionen gehören zum jeweiligen Step.
- Bots können über mehrere Steps hinweg unterschiedliche Positionen haben.
- Bots werden über PixiJS dargestellt und bearbeitet.
- Bot-Änderungen werden über Socket.IO synchronisiert.

## 2. Funktionale Anforderungen

### 2.1 Bot-Verwaltung

Ein Benutzer kann:

- Einen neuen Bot erstellen.
- Einen Bot umbenennen.
- Einen Bot löschen.
- Einen Bot auf der Map platzieren.
- Einen platzierten Bot verschieben.
- Einen Bot innerhalb eines Steps positionieren.
- Zwischen Steps wechseln und die jeweiligen Bot-Positionen sehen.

### 2.2 Bot-Erstellung

Beim Erstellen eines Bots werden folgende Eigenschaften vergeben:

| Eigenschaft | Typ | Beschreibung |
|---|---|---|
| id | string | Eindeutige Bot-ID |
| name | string | Anzeigename |

Die ID muss innerhalb einer Strategy eindeutig sein.

### 2.3 Bot-Positionierung

Bots besitzen keine globale Position.

Ihre Position wird ausschließlich innerhalb eines Steps gespeichert.

Beim Erstellen eines Bots wird für jeden bestehenden Step ein Positionseintrag angelegt.
Solange der Bot nicht platziert wurde, ist `position` in diesem Eintrag `null`
(gleiche Semantik wie bei `playerPositions`).

Ein Bot kann in mehreren Steps gleichzeitig unplatziert sein.

### 2.4 Bot-Verschiebung

Bots können per Drag & Drop auf der Map verschoben werden.

Dabei gelten dieselben Koordinatenregeln wie bei normalen Spielern:

- X und Y sind normalisierte Koordinaten.
- Werte liegen zwischen 0 und 1.
- Die Position ist unabhängig von der Pixi-Auflösung.
- Die Callout-Erkennung kann für Bots wiederverwendet werden.

### 2.5 Bot-Löschung

Beim Löschen eines Bots müssen sämtliche zugehörigen Positionseinträge **und**
Zustände (`botStates`) aus allen Steps entfernt werden.

Ein gelöschter Bot darf in keinem Step mehr referenziert werden.

## 3. Domain-Modell

Das folgende Modell beschreibt die tatsächlich umgesetzte Struktur. Bots besitzen
zusätzlich zu Positionen einen Zustand pro Step, weil sie dieselben veränderlichen
Werte wie Spieler verwenden (`docs/strategy-player-state.md`).

### Bot

```typescript
interface Bot {
  id: string;
  name: string;
}
```

### BotPosition

```typescript
interface BotPosition {
  botId: string;
  position: Position | null; // null = in diesem Step noch nicht platziert
}
```

### BotState

```typescript
interface BotState {
  botId: string;
  health: number;
  armor: number;
  money: number;
  helmet: boolean;
  defuseKit: boolean;
  weapons: WeaponInventory[];
  utilities: UtilityInventory[];
  activeWeaponId: string | null;
}
```

### Step

```typescript
interface Step {
  id: string;
  name: string;
  order: number;
  playerPositions: PlayerPosition[];
  botPositions: BotPosition[];
  playerStates: PlayerState[];
  botStates: BotState[];
  utilities: Utility[];
  actions: PlayerAction[];
}
```

### Strategy

```typescript
interface Strategy {
  id: string;
  name: string;
  mapId: string;
  team: Team;
  bots: Bot[];
  steps: Step[];
  version: number;
}
```

### Invarianten

- Jede Bot-ID ist innerhalb einer Strategy eindeutig.
- Jede BotPosition referenziert einen existierenden Bot.
- Ein Bot besitzt pro Step höchstens eine Position und genau einen Zustand.
- Bot-Positionen sind entweder `null` oder gültige normalisierte Koordinaten.
- Ein Bot darf auch in mehreren Steps unplatziert sein.
- Bots haben keine Actions; ihr Zustand wird beim Anlegen erzeugt und danach
  nicht durch Actions verändert.

## 4. Frontend-Architektur

Die Integration erfolgt innerhalb der bestehenden Editor-Feature-Struktur. Die
tatsächlichen Ordnernamen weichen von früheren Entwürfen ab: Das Frontend besitzt
keine `presentation/`-Schicht, Use Cases liegen flach in `application/useCases/`
und Pixi-Container in `canvas/pixi/containers/`.

```text
frontend/src/features/editor/
├── application/
│   ├── models/
│   │   ├── CreateBotMessage.ts
│   │   ├── RenameBotMessage.ts
│   │   ├── MoveBotMessage.ts
│   │   └── BotPositionUpdatedMessage.ts
│   ├── ports/
│   │   └── StrategyRealtimePort.ts
│   └── useCases/
│       ├── CreateBotUseCase.ts
│       ├── RenameBotUseCase.ts
│       ├── DeleteBotUseCase.ts
│       ├── MoveBotUseCase.ts
│       └── ApplyBotPositionUpdateUseCase.ts
│
├── domain/
│   ├── entities/strategy/
│   │   ├── Bot.ts
│   │   ├── BotState.ts
│   │   ├── Step.ts
│   │   └── Strategy.ts
│   └── valueObjects/
│       ├── BotPosition.ts
│       └── Position.ts
│
├── interface-adapters/
│   ├── controllers/
│   │   └── BotController.ts
│   ├── gateways/
│   │   └── StrategyApiGateway.ts
│   └── mappers/
│       └── toStrategyData.ts
│
├── canvas/
│   ├── Editor.ts
│   └── pixi/containers/
│       ├── BotContainer.ts
│       ├── BotsContainer.ts
│       └── MapContainer.ts
│
├── store/
│   └── editorStore.ts
│
└── ui/
    ├── components/
    └── views/
```

### 4.1 Domain Layer

Enthält die Bot-Entität, den Bot-Zustand und die fachlichen Regeln für
Bot-Positionen. Keine Abhängigkeiten zu PixiJS, Vue oder Socket.IO. Dateien in
PascalCase, wie in der übrigen Editor-Domain.

### 4.2 Application Layer

Enthält die Use Cases der Bot-Verwaltung: `CreateBotUseCase`,
`RenameBotUseCase`, `DeleteBotUseCase`, `MoveBotUseCase` und
`ApplyBotPositionUpdateUseCase`. Sie arbeiten ausschließlich über Ports und
kapseln fachliche Abläufe inklusive Throttling (analog `MovePlayerUseCase`).

### 4.3 Interface Adapters

Der `BotController` vermittelt zwischen PixiJS-Interaktionen und den Application
Use Cases. HTTP-Aufrufe laufen über `StrategyApiGateway` (importiert die
API-Funktionen aus `features/strategies/api/`), Realtime über
`SocketStrategyRealtimeAdapter`.

### 4.4 Presentation Layer

`BotContainer` repräsentiert einen einzelnen Bot auf der Map, `BotsContainer`
verwaltet alle Bots des aktuellen Steps. Beide liegen in
`canvas/pixi/containers/`. `BotContainer` unterstützt:

- Rendering
- Auswahl
- Drag & Drop
- Positionsaktualisierung
- Anzeigen des Bot-Namens

## 5. PixiJS-Interaktionen

Ein Bot wird als eigener Marker auf der Map dargestellt.

### Verhalten

1. Benutzer wählt einen Bot aus.
2. Bot wird auf der Map angezeigt.
3. Benutzer zieht den Bot an eine neue Position.
4. PixiJS ermittelt die neue Position.
5. Die Position wird in normalisierte Koordinaten umgerechnet.
6. BotController übergibt die neue Position an MoveBotUseCase.
7. Die Änderung wird gespeichert und synchronisiert.

Die PixiJS-Komponenten dürfen keine Domain- oder Application-Logik enthalten.

## 6. Realtime / Socket.IO

Bot-Änderungen werden über Socket.IO synchronisiert.

### Events

Bot-Verwaltung (Erstellen, Umbenennen, Löschen) läuft über die HTTP-API. Der
Server verteilt danach – wie bei Schritt- und Strategie-Änderungen – das
generische Event `strategy:updated`; die Clients laden den aktuellen Stand über
die HTTP-API nach. Ein eigener Socket-Schreibpfad für CRUD existiert bewusst
nicht, damit es nur eine Quelle für Versionen und Fehlerbehandlung gibt.

Granular übertragen wird nur die Bewegung, weil sie während des Draggings
hochfrequent ist:

| Event | Richtung | Beschreibung |
|---|---|---|
| bot:move | Client → Server | Positionsvorschau während des Draggings |
| bot:move:end | Client → Server | Finale Position beim Loslassen |
| bot:position-updated | Server → Clients | Bestätigte Position inklusive Callout |
| bot:move:rejected | Server → Clients | Position abgelehnt, inklusive Korrekturposition |

Damit folgt das Namensschema dem bestehenden Spieler-Muster
(`player:move`, `player:move:end`, `player:position-updated`,
`player:move:rejected`) statt eines eigenen `bot:created`-Schemas.

### Positionsübertragung

Während des Drag-Vorgangs werden Positionsänderungen gedrosselt übertragen.

- Zielwert: 20–30 Updates pro Sekunde.
- Beim Loslassen wird die finale Position übertragen.
- Der Server validiert alle eingehenden Positionen.
- Der Server speichert die Änderung in MongoDB.
- Anschließend wird die Änderung an alle verbundenen Clients übertragen.

Der Server ist die maßgebliche Instanz für den persistenten Zustand.

## 7. Backend

Das bestehende Backend-Konzept bleibt erhalten.

```text
backend/src/features/strategy/
├── controller/
├── services/
└── models/
```

Die Bot-Verwaltung wird in den bestehenden Strategy-Service integriert.

### Backend-Verantwortlichkeiten

- Bots erstellen.
- Bots umbenennen.
- Bots löschen.
- Bot-Positionen aktualisieren.
- Referenzen zwischen Bots und Steps validieren.
- Realtime-Events verteilen.

Bot-Änderungen müssen atomar mit den zugehörigen Step-Änderungen verarbeitet werden.

## 8. Persistierung

Bots werden innerhalb des Strategy-Dokuments gespeichert.

Beispiel:

```json
{
  "bots": [
    {
      "id": "bot-001",
      "name": "Enemy 1"
    },
    {
      "id": "bot-002",
      "name": "Enemy 2"
    }
  ],
  "steps": [
    {
      "id": "step-001",
      "playerPositions": [],
      "botPositions": [
        {
          "botId": "bot-001",
          "position": {
            "x": 0.45,
            "y": 0.32
          }
        }
      ]
    },
    {
      "id": "step-002",
      "playerPositions": [],
      "botPositions": [
        {
          "botId": "bot-001",
          "position": {
            "x": 0.62,
            "y": 0.51
          }
        },
        {
          "botId": "bot-002",
          "position": {
            "x": 0.25,
            "y": 0.70
          }
        }
      ]
    }
  ]
}
```

Zusätzlich enthält jeder Step `botStates` (ein Zustand pro Bot), `playerStates`,
`utilities` und `actions`. Sie sind im Beispiel weggelassen, weil sie für die
Positionsspeicherung irrelevant sind.

## 9. Validierung und Fehlerbehandlung

Folgende Fälle müssen behandelt werden:

- Bot existiert nicht.
- Bot wurde bereits gelöscht.
- Bot-ID ist doppelt vorhanden.
- Position liegt außerhalb des gültigen Koordinatenbereichs.
- Bot-Position referenziert einen ungültigen Step.
- Bot-Position referenziert einen nicht existierenden Bot.
- Zwei Clients bearbeiten gleichzeitig denselben Bot.

Bei konkurrierenden Änderungen muss die serverseitige Strategie-Version zur Konflikterkennung verwendet werden.

### Zuordnung im Backend

| Fall | Verhalten |
|---|---|
| Strategie unbekannt oder kein Zugriff | `404 Strategy not found` |
| Bot unbekannt (Umbenennen, Löschen, Position) | `404 Bot not found` / `404 Bot position not found` |
| Bot-ID doppelt in der Strategie | `400` beim Anlegen/Aktualisieren der Strategie |
| Bot-Name leer | `400` |
| Position außerhalb 0–1 oder nicht finit | `400` |
| Step unbekannt | `404 Step not found` |
| Versionskonflikt | `409 Strategy version conflict` |

Positionen aus dem Drag & Drop laufen über Socket.IO. Dort gewinnt der Server:
ungültige Positionen werden verworfen und dem Client per `bot:move:rejected`
zurückgemeldet; die Version wird serverseitig fortgeschrieben.

## 10. Akzeptanzkriterien

Status: `[x]` = umgesetzt und getestet, `[ ]` = offen.

### Bot-Verwaltung

- [x] Benutzer kann einen Bot erstellen. *(API-Ebene)*
- [x] Benutzer kann einen Bot umbenennen. *(API-Ebene)*
- [x] Benutzer kann einen Bot löschen. *(API-Ebene)*
- [x] Bot wird auf der Map dargestellt.
- [x] Benutzer kann Bots im Editor anlegen, umbenennen und löschen.
- [x] Beim Anlegen einer Strategie entsteht automatisch ein Bot pro Spieler.

### Positionierung

- [x] Bot kann per Drag & Drop verschoben werden.
- [x] Position wird normalisiert gespeichert. *(API-Ebene)*
- [x] Jeder Step kann eine eigene Bot-Position besitzen.
- [x] Beim Step-Wechsel werden die richtigen Bot-Positionen angezeigt.
- [x] Nicht positionierte Bots werden korrekt behandelt (`position: null`).
- [x] Unplatzierte Bots lassen sich per Klick auf die Karte platzieren.
- [x] Unplatzierte Bots werden auf den Spawn-Punkten der Gegenseite angezeigt,
  ohne persistiert zu werden.

### Persistierung

- [x] Bot-Definitionen werden in MongoDB gespeichert.
- [x] Bot-Positionen werden im jeweiligen Step gespeichert.
- [x] Beim Löschen eines Bots werden alle Positionseinträge entfernt.
- [x] Beim Löschen eines Bots werden alle Zustände entfernt.
- [x] Nach einem Neuladen werden Bots korrekt wiederhergestellt.

### Realtime

- [x] Bot-Erstellung wird synchronisiert. *(`strategy:updated`)*
- [x] Bot-Umbenennung wird synchronisiert. *(`strategy:updated`)*
- [x] Bot-Löschung wird synchronisiert. *(`strategy:updated`)*
- [x] Bot-Verschiebung wird live synchronisiert.
- [x] Mehrere Clients sehen denselben Zustand beim Ziehen.

### Architektur

- [x] Domain und Application sind unabhängig von PixiJS.
- [x] PixiJS enthält keine fachliche Logik.
- [x] BotController vermittelt zwischen PixiJS und Use Cases.
- [x] Bot-Realtime-Kommunikation ist vom Domain-Modell getrennt.

## 11. Nicht Bestandteil des MVP

Folgende Funktionen werden zunächst nicht implementiert:

- KI-gesteuerte Bots.
- Automatische Bot-Bewegungen.
- Unterschiedliche Bot-Klassen oder Fähigkeiten.
- Waffen- und Ausrüstungsverwaltung für Bots: `botStates` existieren im
  Datenmodell und werden beim Anlegen erzeugt, können aber nicht über Actions
  verändert werden.
- Animationen.
- Automatische taktische Empfehlungen.
- 3D-Positionierung oder Höheninformationen.

---

## 12. Implementierungsreihenfolge

1. ~~Domain-Modell für Bot, BotPosition und BotState~~ *(umgesetzt)*
2. ~~Step-Datenmodell um `botPositions` und `botStates` erweitern~~ *(umgesetzt)*
3. ~~Positionseintrag pro Bot und Step inklusive `null`-Semantik~~ *(umgesetzt)*
4. ~~Backend: Bot anlegen, umbenennen, löschen; Validierung und Tests~~ *(umgesetzt)*
5. Frontend: API-Funktionen, Gateway und Use Cases für Bot-CRUD
6. Frontend: `BotContainer`, `BotsContainer`, Einbindung in `MapContainer`/`Editor`
7. Frontend: `BotController` inklusive Drag & Drop
8. Realtime: `bot:move`, `bot:move:end`, `bot:position-updated`, `bot:move:rejected`
   inklusive Callout-Erkennung
9. Persistierung und mehrere Clients testen

## 13. Umsetzungsstand

### Bereits vorhanden

- Bot-Entität (`bots[]`) im Strategie-Dokument, `botPositions[]` und `botStates[]` pro Step.
- API: `POST /strategies/{strategyId}/bots`, `PATCH`/`DELETE /strategies/{strategyId}/bots/{botId}`,
  `PATCH /strategies/{strategyId}/steps/{stepId}/bots/{botId}`.
- Positionsvalidierung, Versionskonflikte, Zugriffsschutz, `strategy:updated` bei Bot-CRUD.
- Backend-Tests für Bot-Lebenszyklus, Positionssemantik und Zustandspflege.
- Bot-Marker (`BotsContainer`/`BotContainer`) in PixiJS inklusive Drag & Drop und
  Spawn-Anzeige auf der Gegenseite für unplatzierte Bots.
- Live-Synchronisation der Bot-Bewegung über Socket.IO (`bot:move`, `bot:move:end`,
  `bot:position-updated`, `bot:move:rejected`) inklusive Callout-Erkennung.
- Bot-Verwaltung im Properties-Panel: anlegen, umbenennen, löschen.
- Automatische Start-Bots: Beim Anlegen einer Strategie erzeugt der Server einen Bot
  pro Team-Spieler (`Bot 1…N`), inklusive Positionseinträgen und Zuständen.
- Frontend-Tests für Controller, Marker, Container, Use Cases und StrategyController.

### Offen

- Bot-Actions und Ausrüstungsverwaltung (bewusst nicht im MVP).

### Bewusste Entscheidungen

- Unplatzierte Bots haben einen Positionseintrag mit `position: null` – gleiche
  Semantik wie bei Spielern. Der Server ergänzt fehlende Einträge bei Schreibzugriffen.
- Bot-CRUD läuft über HTTP plus `strategy:updated`; nur die Bewegung nutzt
  granulare Socket-Events.
- Bot-Name ist nicht eindeutig, nur die Bot-ID.
- Bot-Zustände werden beim Anlegen mit den Startwerten erzeugt und nicht durch
  Actions verändert.
