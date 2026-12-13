# Strategy-Datenmodell: Player States, Equipment, Utilities und Actions

## Ziel

Die Strategy soll nicht nur Spielerpositionen pro Step speichern,
sondern den vollständigen spielrelevanten Zustand jedes Spielers
abbilden. Zustandsänderungen zwischen Steps müssen korrekt übernommen
werden.

Beispiele:

-   Ein Spieler wirft in einem Step eine Smoke. Im nächsten Step besitzt
    er eine Smoke weniger.
-   Ein Spieler verliert 40 HP. Im nächsten Step werden seine
    reduzierten HP angezeigt.
-   Ein Spieler verliert Armor.
-   Ein Spieler verschießt Munition oder lädt nach.
-   Ein Spieler wechselt seine aktive Waffe oder kauft Ausrüstung.

Das Datenmodell soll außerdem menschliche Spieler und Bots möglichst
einheitlich behandeln.

## 1. Grundentscheidungen

### 1.1 Identität und Zustand trennen

Die Identität eines Spielers gehört in `team.players` beziehungsweise
`bots`. Veränderliche Spielwerte gehören nicht dauerhaft in das
Player-Objekt, sondern in den jeweiligen Step.

-   `Player`: Identität wie ID, Name und Farbe.
-   `PlayerState`: Zustand zu einem bestimmten Step, z. B. HP, Armor,
    Geld, Waffen und Utilities.
-   `Step`: Map-Zustand, Spielerpositionen, Combatant-States und
    Aktionen.
-   `PlayerAction`: beschreibt eine Aktion, die während eines Steps
    ausgeführt wird.
-   `PlacedUtility`: beschreibt eine geworfene Granate auf der Map.

### 1.2 Snapshot pro Step

Jeder Step speichert einen vollständigen `PlayerState`-Snapshot für
jeden Combatant. Dadurch kann ein Step direkt geöffnet werden, ohne alle
vorherigen Steps berechnen zu müssen.

Die `actions` eines Steps beschreiben die Aktionen, die **während dieses
Steps** ausgeführt werden. Diese Aktionen verändern den Zustand für den
**darauffolgenden Step**.

Beispiel:

1.  Step 1 enthält den Ausgangszustand mit 100 HP, 100 Armor und einer
    Smoke.
2.  In `step-1.actions` wird `throw_utility(smoke)` gespeichert.
3.  Step 2 enthält den daraus resultierenden Zustand: keine Smoke mehr.
4.  Werden in Step 1 zusätzlich 40 HP Schaden verursacht, enthält Step 2
    entsprechend 60 HP.

Damit ist die zeitliche Semantik eindeutig: `playerStates` ist der
Zustand zu Beginn des Steps; `actions` sind die während des Steps
ausgeführten Änderungen, die in den nächsten Step übernommen werden.

### 1.3 Aktionen und Snapshots haben unterschiedliche Aufgaben

-   Snapshots sind die maßgebliche Datenquelle für die Anzeige eines
    Steps.
-   Actions dokumentieren, was zwischen zwei Steps passiert ist, und
    dienen dazu, den Folgezustand zu berechnen.
-   Der Folgezustand wird beim Erstellen oder Aktualisieren eines
    nachfolgenden Steps aus dem vorherigen Snapshot und dessen Actions
    berechnet.
-   Ein Step darf nicht beim bloßen Anzeigen erneut verändert werden.

## 2. Vorgeschlagene Strategy-Struktur

Die bestehende Grundstruktur soll möglichst erhalten bleiben:

``` ts
interface Strategy {
  _id: string;
  name: string;
  mapId: string;

  team: Team;
  bots: Bot[];

  steps: Step[];

  createdAt: Date;
  updatedAt: Date;
  version: number;
  ownerId: string;
}
```

Spieleridentitäten bleiben im Team:

``` ts
interface Team {
  id: string;
  side: 'T' | 'CT';
  players: Player[];
}

interface Player {
  id: string;
  name: string;
  color: string;
}
```

Veränderliche Werte wie `health`, `armor`, `weapons` und `utilities`
sollen aus `Player` entfernt werden, sofern sie dort bisher gespeichert
werden. Sie gehören in `Step.playerStates`.

Bots behalten ebenfalls eine stabile Identität:

``` ts
interface Bot {
  id: string;
  name: string;
  // Weitere unveränderliche Bot-Metadaten bei Bedarf.
}
```

## 3. Step-Modell

``` ts
interface Step {
  id: string;
  name: string;
  order: number;

  playerPositions: PlayerPosition[];
  botPositions: BotPosition[];

  playerStates: PlayerState[];
  botStates: BotState[];

  utilities: PlacedUtility[];

  actions: PlayerAction[];
}
```

Bestehende Positionsmodelle sollen nach Möglichkeit beibehalten werden:

``` ts
interface PlayerPosition {
  playerId: string;
  position: Position | null;
}

interface BotPosition {
  botId: string;
  position: Position | null;
}
```

`Position` verwendet weiterhin normalisierte Map-Koordinaten
entsprechend dem bestehenden Editor-Modell.

`playerStates` enthält genau einen Zustand pro menschlichem Spieler, der
zur Strategy gehört. `botStates` enthält entsprechend einen Zustand pro
Bot. Beim Erstellen eines Steps müssen die Einträge vollständig
initialisiert werden.

## 4. PlayerState

``` ts
interface PlayerState {
  playerId: string;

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

Bedeutung:

-   `health`: aktuelle Lebenspunkte.
-   `armor`: aktuelle Armor-Punkte.
-   `money`: aktuelles Geld.
-   `helmet`: ob der Spieler einen Helm besitzt.
-   `defuseKit`: ob der Spieler ein Defuse Kit besitzt.
-   `weapons`: Waffenbesitz inklusive Munition.
-   `utilities`: noch verfügbare Granaten im Inventar.
-   `activeWeaponId`: ID der aktuell ausgewählten Waffe.

Empfohlene Validierung:

-   `health` darf nicht kleiner als 0 sein und den festgelegten
    Maximalwert nicht überschreiten.
-   `armor` darf nicht kleiner als 0 sein und den festgelegten
    Maximalwert nicht überschreiten.
-   Munitionswerte und Utility-Anzahlen dürfen nicht negativ sein.
-   `activeWeaponId` muss auf eine Waffe im Inventar verweisen oder
    `null` sein.
-   `helmet` und `defuseKit` sind boolesche Werte.
-   Maximalwerte und Sonderregeln sollen zentral definiert werden und
    nicht an mehreren Stellen im Code dupliziert sein.

Die tatsächlichen Spielregeln (z. B. HP-/Armor-Maximum) sollen zentral
konfiguriert werden, damit sie bei Bedarf angepasst werden können.

## 5. Waffeninventar und Munition

``` ts
interface WeaponInventory {
  weaponId: string;
  ammoInMagazine: number;
  ammoInReserve: number;
}
```

Beispiel:

``` ts
weapons: [
  {
    weaponId: 'ak47',
    ammoInMagazine: 20,
    ammoInReserve: 90
  }
]
```

Die `weaponId` soll auf eine zentrale Waffen-Definition verweisen.
Waffen-Namen, Kategorien, Magazingrößen und sonstige Stammdaten sollen
nicht in jedem Snapshot dupliziert werden.

Für spätere Erweiterungen können Waffenwechsel, Nachladen und Schüsse
als Actions modelliert werden.

## 6. Utilities

### 6.1 Verfügbare Utilities im Inventar

`UtilityInventory` beschreibt die Granaten, die ein Spieler aktuell noch
besitzt:

``` ts
type UtilityType =
  | 'smoke'
  | 'flashbang'
  | 'he'
  | 'molotov'
  | 'incendiary'
  | 'decoy';

interface UtilityInventory {
  type: UtilityType;
  amount: number;
}
```

Beispiel:

``` ts
utilities: [
  { type: 'smoke', amount: 1 },
  { type: 'flashbang', amount: 2 },
  { type: 'he', amount: 1 }
]
```

Die sechs Utility-Typen sind:

  ID             Ingame-Bezeichnung
  -------------- ------------------------
  `smoke`        Smoke Grenade
  `flashbang`    Flashbang
  `he`           High Explosive Grenade
  `molotov`      Molotov
  `incendiary`   Incendiary Grenade
  `decoy`        Decoy Grenade

Molotov und Incendiary sind unterschiedliche Items und sollen getrennte
IDs behalten.

### 6.2 Equipment-Kategorien

Für die fachliche Gruppierung empfiehlt sich:

-   `weapons`: Waffen und Munition.
-   `utilities`: Granaten.
-   `armor` / `helmet`: Schutz-Ausrüstung.
-   `defuseKit`: CT-spezifisches Equipment.
-   `money`: verfügbares Geld.

`Equipment` kann als übergeordneter UI-Begriff verwendet werden.
`Utilities` soll ausschließlich Granaten bezeichnen und nicht Armor,
Helm oder Defuse Kit umfassen.

### 6.3 Geworfene Utilities auf der Map

Die im Inventar vorhandenen Granaten sind nicht dasselbe wie Granaten,
die bereits geworfen wurden.

`Step.utilities` enthält die auf der Map dargestellten Granaten:

``` ts
interface PlacedUtility {
  id: string;
  playerId: string;
  type: UtilityType;

  position: Position;
  landingPosition?: Position;
}
```

Das Modell kann bei Bedarf erweitert werden, z. B. um Wurfrichtung,
Flugbahn, Detonationspunkt oder Dauer. Solche Felder sollen erst ergänzt
werden, wenn die Editor-Funktion sie tatsächlich benötigt.

Beim Werfen einer Granate müssen zwei Dinge passieren:

1.  Die Granate wird aus `PlayerState.utilities` entfernt bzw. ihre
    Anzahl wird reduziert.
2.  Eine entsprechende `PlacedUtility` wird im Map-Zustand des Steps
    angelegt.

Die Inventargranate und das Map-Objekt dürfen nicht miteinander
verwechselt werden.

## 7. Actions zwischen Steps

Actions dokumentieren die während eines Steps ausgeführten Vorgänge. Sie
werden auf den Snapshot des aktuellen Steps angewendet, um den Snapshot
des nächsten Steps zu erzeugen.

Ein erster sinnvoller Typumfang:

``` ts
type PlayerAction =
  | {
      type: 'throw_utility';
      playerId: string;
      utilityType: UtilityType;
      placedUtilityId?: string;
    }
  | {
      type: 'fire_weapon';
      playerId: string;
      weaponId: string;
      shots: number;
    }
  | {
      type: 'take_damage';
      playerId: string;
      healthDamage: number;
      armorDamage: number;
    }
  | {
      type: 'reload';
      playerId: string;
      weaponId: string;
    }
  | {
      type: 'buy_weapon';
      playerId: string;
      weaponId: string;
    };
```

Die Actions sind ein erster MVP-Umfang. Das Modell soll erweiterbar
bleiben. Weitere mögliche Actions sind:

-   `buy_utility`
-   `buy_armor`
-   `buy_helmet`
-   `buy_defuse_kit`
-   `switch_weapon`
-   `drop_weapon`
-   `pick_up_weapon`
-   `heal` bzw. andere explizite Zustandsänderungen, falls fachlich
    benötigt.

Jede Action muss validiert werden. Beispiele:

-   `throw_utility`: Der Spieler muss die betreffende Utility besitzen.
-   `fire_weapon`: Der Spieler muss die Waffe besitzen und ausreichend
    Munition im Magazin haben.
-   `reload`: Die Waffe muss vorhanden sein; Reserve-Munition und
    Magazingröße müssen berücksichtigt werden.
-   `take_damage`: Schadenswerte dürfen nicht negativ sein.
-   `buy_weapon`: Geld und Kaufregeln müssen ausreichen bzw. erfüllt
    sein.

Die genaue CS2-Spielmechanik für Armor-Schadensberechnung, Waffenpreise,
Nachladen und Kaufregeln soll nicht an mehreren Stellen dupliziert
werden. Falls diese Regeln im MVP noch nicht vollständig simuliert
werden, sollen Actions die Werte explizit und deterministisch verändern,
ohne unvollständige Spielregeln vorzutäuschen.

## 8. Zustandsberechnung

Ein eigener Use Case soll die Actions eines Steps auf dessen
PlayerStates anwenden und daraus den Folgezustand erzeugen.

Vorgeschlagener Name:

`ApplyPlayerActionsUseCase`

Verantwortlichkeiten:

1.  Den Snapshot des aktuellen Steps entgegennehmen.
2.  Die Actions in definierter Reihenfolge verarbeiten.
3.  Jede Action validieren.
4.  Einen neuen Zustand erzeugen, ohne den Eingabe-Snapshot zu mutieren.
5.  Die resultierenden PlayerStates für den nächsten Step zurückgeben.
6.  Fehler verständlich melden, wenn eine Action ungültig ist.

Konzeptionelle Signatur:

``` ts
interface ApplyPlayerActionsInput {
  playerStates: PlayerState[];
  actions: PlayerAction[];
}

interface ApplyPlayerActionsOutput {
  playerStates: PlayerState[];
}
```

Die Implementierung soll immutable arbeiten: Eingabeobjekte und Arrays
dürfen nicht direkt verändert werden. Stattdessen werden neue
Zustandsobjekte erzeugt.

Für Bots soll die Zustandsberechnung später dieselben Regeln verwenden
können. Langfristig kann deshalb ein gemeinsames Combatant-Modell
sinnvoll sein, das menschliche Spieler und Bots unterscheidet. Für die
erste Umsetzung können `PlayerState` und `BotState` getrennt bleiben,
solange keine unnötige Duplizierung entsteht.

## 9. Beispiel: Zustandsübergang

### Step 1 -- Setup

Ausgangszustand eines Spielers:

``` ts
{
  playerId: 'player-1',
  health: 100,
  armor: 100,
  money: 3200,
  helmet: true,
  defuseKit: false,
  activeWeaponId: 'ak47',
  weapons: [
    {
      weaponId: 'ak47',
      ammoInMagazine: 30,
      ammoInReserve: 90
    }
  ],
  utilities: [
    { type: 'smoke', amount: 1 },
    { type: 'flashbang', amount: 2 },
    { type: 'he', amount: 1 }
  ]
}
```

Actions in `step-1.actions`:

``` ts
[
  {
    type: 'throw_utility',
    playerId: 'player-1',
    utilityType: 'smoke'
  },
  {
    type: 'fire_weapon',
    playerId: 'player-1',
    weaponId: 'ak47',
    shots: 10
  },
  {
    type: 'take_damage',
    playerId: 'player-1',
    healthDamage: 40,
    armorDamage: 20
  }
]
```

### Step 2 -- Execute

Der berechnete Zustand in `step-2.playerStates`:

``` ts
{
  playerId: 'player-1',
  health: 60,
  armor: 80,
  money: 3200,
  helmet: true,
  defuseKit: false,
  activeWeaponId: 'ak47',
  weapons: [
    {
      weaponId: 'ak47',
      ammoInMagazine: 20,
      ammoInReserve: 90
    }
  ],
  utilities: [
    { type: 'flashbang', amount: 2 },
    { type: 'he', amount: 1 }
  ]
}
```

Zusätzlich enthält `step-1.utilities` die geworfene Smoke mit ihrer
Map-Position. Ob sie auch in Step 2 noch sichtbar ist, hängt von der
gewünschten zeitlichen Darstellung und der Lebensdauer der Granate ab.
Das soll über den Map-Zustand bzw. ein späteres Utility-Lifecycle-Modell
abgebildet werden, nicht über das Inventar.

## 10. Verhalten beim Erstellen und Bearbeiten von Steps

### Neuen Step erstellen

Beim Erstellen eines neuen Steps:

1.  Den vorherigen Step bestimmen.
2.  Dessen `playerStates` und `botStates` als Ausgangspunkt verwenden.
3.  Die Actions des vorherigen Steps anwenden.
4.  Den resultierenden Zustand als Snapshot des neuen Steps speichern.
5.  Spieler- und Bot-Positionen für den neuen Step gemäß bestehendem
    Verhalten initialisieren oder übernehmen.
6.  Die neuen Actions des Steps zunächst leer initialisieren.

Der erste Step besitzt einen initialen Zustand, der beim Erstellen der
Strategy aus den Startwerten bzw. der konfigurierten Startausrüstung
erzeugt wird.

### Vorherigen Step bearbeiten

Wenn Actions in einem früheren Step geändert werden:

1.  Den geänderten Step als Ausgangspunkt nehmen.
2.  Alle nachfolgenden Step-Snapshots in Reihenfolge neu berechnen.
3.  Bereits manuell gepflegte Daten nicht unabsichtlich überschreiben.
4.  Die Produktentscheidung treffen, welche Daten abgeleitet und welche
    manuell bearbeitet werden dürfen.

Für den MVP sollte klar definiert werden, dass `playerStates`
abgeleitete Snapshots sind, während Actions die Änderungen beschreiben.
Manuelle Korrekturen am Zustand sollten entweder als explizite Actions
modelliert oder als bewusst unterstützte Overrides umgesetzt werden.
Keine stillschweigende Mischung aus beidem.

### Step-Reihenfolge ändern oder Step löschen

Wenn ein Step verschoben oder gelöscht wird, müssen die nachfolgenden
Zustände anhand der neuen Reihenfolge erneut berechnet werden. `order`
ist maßgeblich für die chronologische Reihenfolge; die `id` bleibt
stabil.

### Ersten Step bearbeiten

Der erste Step besitzt keinen Vorgänger. Seine Startwerte werden aus der
Strategy-Konfiguration bzw. den initialen Loadouts erzeugt. Änderungen
an diesen Startwerten müssen ebenfalls die nachfolgenden Snapshots neu
berechnen.

## 11. MongoDB-Beispiel

Ein Step kann beispielsweise so gespeichert werden:

``` js
{
  id: 'step-2',
  name: 'Execute',
  order: 1,

  playerPositions: [
    {
      playerId: 'player-1',
      position: { x: 0.5, y: 0.4 }
    }
  ],

  playerStates: [
    {
      playerId: 'player-1',
      health: 60,
      armor: 80,
      money: 3200,
      helmet: true,
      defuseKit: false,
      activeWeaponId: 'ak47',
      weapons: [
        {
          weaponId: 'ak47',
          ammoInMagazine: 20,
          ammoInReserve: 90
        }
      ],
      utilities: [
        { type: 'flashbang', amount: 2 },
        { type: 'he', amount: 1 }
      ]
    }
  ],

  botPositions: [],
  botStates: [],

  utilities: [],

  actions: []
}
```

Die Strategy-Metadaten (`_id`, `name`, `mapId`, `team`, `bots`,
Zeitstempel, `version` und `ownerId`) bleiben auf Strategy-Ebene.

## 12. Architekturvorschlag

Die Zustandslogik soll unabhängig von MongoDB, Socket.IO, Vue und PixiJS
implementiert werden.

Mögliche fachliche Aufteilung:

-   Domain:
    -   `PlayerState`
    -   `WeaponInventory`
    -   `UtilityInventory`
    -   `PlayerAction`
    -   Validierungsregeln und Zustandsübergangsregeln
-   Application:
    -   `ApplyPlayerActionsUseCase`
    -   Use Cases zum Erstellen und Aktualisieren von Steps
    -   Ports für das Laden und Speichern von Strategies
-   Interface Adapters:
    -   Controller / Presenter
    -   Repository-Adapter
    -   Realtime-Gateway-Adapter
-   Frameworks & Drivers:
    -   MongoDB
    -   Socket.IO
    -   HTTP-Framework

Die genaue Ordnerstruktur soll sich an der bestehenden
Projektarchitektur orientieren. Keine unnötigen neuen
Architektur-Schichten einführen.

## 13. Migration bestehender Strategies

Bestehende Strategies enthalten möglicherweise:

-   `team.players[].utilities`
-   `steps[].utilities`
-   keine `playerStates`
-   keine `botStates`
-   keine `actions`

Die Migration muss rückwärtskompatibel geplant werden:

1.  Für jeden vorhandenen Step `playerStates` und `botStates`
    initialisieren.
2.  Für den ersten Step sinnvolle Standardwerte setzen.
3.  Vorhandene Player-Utilities nur dann übernehmen, wenn ihre Bedeutung
    eindeutig ist. Nicht ungeprüft annehmen, ob es sich um Inventar oder
    geworfene Map-Utilities handelt.
4.  Bestehende `steps[].utilities` erhalten und anhand des tatsächlichen
    bisherigen Schemas als Map-Utilities behandeln, sofern das bestätigt
    ist.
5.  `actions` mit einem leeren Array initialisieren.
6.  Veraltete Felder erst entfernen, wenn Daten migriert und alle
    Code-Verwendungen angepasst sind.
7.  Migration idempotent gestalten, damit sie gefahrlos erneut
    ausgeführt werden kann.

Vor einer Migration ist das tatsächliche bestehende Schema im Repository
und in den gespeicherten Daten zu prüfen. Keine Daten löschen oder
umdeuten, wenn die Semantik nicht eindeutig ist.

## 14. Akzeptanzkriterien

### Datenmodell

-   [ ] Player-Identitäten bleiben unabhängig von Step-Zuständen.
-   [ ] Jeder Step enthält einen vollständigen `playerStates`-Eintrag
    pro menschlichem Spieler.
-   [ ] Jeder Step enthält einen vollständigen `botStates`-Eintrag pro
    Bot.
-   [ ] HP, Armor, Geld, Helm, Defuse Kit, Waffen, Munition und
    Utilities werden gespeichert.
-   [ ] Utilities im Inventar sind von geworfenen Utilities auf der Map
    getrennt.
-   [ ] Actions sind typisiert und validiert.
-   [ ] Die bestehenden Positionsdaten funktionieren weiterhin.

### Zustandsübergänge

-   [ ] Eine geworfene Granate reduziert den entsprechenden
    Inventarbestand.
-   [ ] Ein Schuss reduziert die Munition im Magazin.
-   [ ] Nachladen verschiebt Munition aus dem Reservebestand ins
    Magazin.
-   [ ] Schaden reduziert die vorgesehenen HP-/Armor-Werte gemäß der
    implementierten Regel.
-   [ ] Der nächste Step erhält den korrekten resultierenden Snapshot.
-   [ ] Ungültige Actions erzeugen einen nachvollziehbaren Fehler.
-   [ ] Die Berechnung mutiert keine Eingabeobjekte.
-   [ ] Das Öffnen eines Steps verändert dessen Zustand nicht.

### Step-Verwaltung

-   [ ] Der erste Step wird mit initialen Zuständen erstellt.
-   [ ] Ein neuer Step übernimmt den berechneten Zustand des Vorgängers.
-   [ ] Änderungen an Actions eines früheren Steps aktualisieren
    nachfolgende Snapshots.
-   [ ] Step-Löschen und Step-Umordnen führen zu einer Neuberechnung der
    betroffenen Folgeschritte.
-   [ ] IDs bleiben bei Neuberechnungen stabil.

### Persistenz und Realtime

-   [ ] Strategy-Änderungen werden korrekt in MongoDB gespeichert.
-   [ ] Die bestehende Strategy-Versionierung (`version`) wird
    berücksichtigt.
-   [ ] Realtime-Updates übertragen konsistente Step-Zustände.
-   [ ] Gleichzeitige Änderungen führen nicht zu stillen
    Überschreibungen.
-   [ ] Mindestens zwei Clients können dieselbe Strategy bearbeiten und
    erhalten konsistente Zustände.

### Tests

-   [ ] Unit-Tests für jede unterstützte Action.
-   [ ] Unit-Tests für ungültige Actions und Grenzwerte.
-   [ ] Tests für das Erstellen eines neuen Steps.
-   [ ] Tests für die Neuberechnung nach Änderung eines früheren Steps.
-   [ ] Tests für Step-Löschen und Umordnen.
-   [ ] Migrationstests mit bestehenden Strategy-Dokumenten.
-   [ ] Realtime-Integrationstest mit mindestens zwei Clients.

## 15. Umsetzungshinweise für den Agenten

1.  Zuerst das bestehende Repository untersuchen: Strategy-Typen,
    MongoDB-Schema/Modelle, Step-Use-Cases, API-Endpunkte,
    Realtime-Synchronisierung und Frontend-Darstellung.
2.  Bestehende Konventionen und Architektur respektieren. Nicht ohne Not
    eine neue Architektur oder ein paralleles Datenmodell einführen.
3.  Vorhandene Felder und deren tatsächliche Semantik prüfen,
    insbesondere `player.utilities` und `step.utilities`.
4.  Das Datenmodell und die Zustandsübergangsregeln zuerst
    implementieren und mit Unit-Tests absichern.
5.  Danach Step-Erstellung, Neuberechnung, Persistenz und API/Realtime
    integrieren.
6.  Anschließend die Frontend-Darstellung auf `playerStates` umstellen.
7.  Bestehende Daten sicher migrieren.
8.  Alle relevanten Tests ausführen und Änderungen dokumentieren.
9.  Keine nicht implementierten CS2-Spielregeln vortäuschen. Wenn eine
    Regel noch nicht unterstützt wird, die Einschränkung explizit
    dokumentieren.
10. Vorhandene Features wie Positionen, Map-Utilities, Bots und
    Collaboration dürfen durch die Änderung nicht regressieren.

## 16. Bewusste MVP-Grenzen und offene Fachentscheidungen

Der Agent soll diese Punkte vor einer weitergehenden Implementierung im
vorhandenen Code prüfen und dokumentieren:

-   Welche exakten Startwerte und Kaufregeln gelten für den initialen
    PlayerState?
-   Soll Schaden im MVP als explizite HP-/Armor-Änderung gespeichert
    werden oder soll die CS2-Armor-Formel vollständig simuliert werden?
-   Werden Utility-Flugbahnen und Detonationszeiten bereits benötigt
    oder reicht zunächst eine platzierte Utility mit Position?
-   Werden Waffenpreise, Magazingrößen und Nachladeverhalten aus einer
    zentralen Stammdatenquelle bezogen?
-   Dürfen Benutzer PlayerStates manuell überschreiben oder sind sie
    ausschließlich aus Actions abgeleitet?
-   Wie werden Actions bei gleichzeitiger Bearbeitung durch mehrere
    Clients versioniert und konfliktfrei gespeichert?

Wenn eine Entscheidung für den MVP nicht erforderlich ist, soll der
Agent eine einfache, konsistente Lösung wählen und die Annahme
dokumentieren, statt den Umfang unnötig zu vergrößern.
