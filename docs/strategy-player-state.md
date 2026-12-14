# Strategy-Player-States: Umsetzungsentscheidungen

Diese Datei dokumentiert die Annahmen und Grenzen der ersten Umsetzung des
Datenmodells aus `strategy-data-model-agent-spec.md`.

## Modell

- `team.players` enthält nur noch Identität (`id`, `name`, `color`).
- Jeder Step besitzt:
  - `playerStates`: genau ein Eintrag pro menschlichem Spieler
  - `botStates`: genau ein Eintrag pro Bot
  - `utilities`: platzierte Utilities auf der Map
  - `actions`: Aktionen während des Steps
- `playerStates` und `botStates` sind abgeleitete Snapshots. Sie werden nicht
  manuell gepflegt, sondern aus dem vorherigen Step und dessen Actions
  berechnet.
- `bots` enthält beim Anlegen automatisch einen Start-Bot pro Team-Spieler
  (`Bot 1…N`). Deren `botPositions`/`botStates` entstehen für jeden Step mit.
- Actions verändern den Zustand des **nächsten** Steps.

## Startzustand

Der erste Step wird beim Anlegen der Strategie mit folgenden Werten erzeugt
(zentral in `backend/src/utils/equipmentRules.ts`):

- 100 HP, 0 Armor, 800 $
- kein Helm, kein Defuse-Kit
- keine Waffen, keine Utilities
- `activeWeaponId: null`

Das Startgeld ist im Editor im ersten Step editierbar
(`PATCH /strategies/{id}/steps/{stepId}` mit `startingMoney`, 0–16000). Es gilt
für alle Team-Spieler und wird in jeden Folgeschritt propagiert. In späteren
Steps wird das Feld abgelehnt, weil deren Zustände aus den Actions der
vorherigen Steps berechnet werden. Bots bleiben beim Standardwert.

## Utility-Typen

Gültig sind `smoke`, `flashbang`, `he`, `molotov`, `incendiary`, `decoy`.
Der alte Wert `flash` wird beim Lesen und in der Migration auf `flashbang`
abgebildet.

## Actions

Umgesetzt sind:

- `throw_utility`
- `fire_weapon`
- `take_damage`
- `reload`
- `buy_weapon`
- `buy_utility`
- `buy_armor`
- `buy_helmet`
- `buy_defuse_kit`

Preise, Magazingrößen und Startmunition stehen in
`backend/src/utils/equipmentRules.ts`. Die Kauf-Actions ergänzen die
Spec-Liste, weil das Kaufmenü sie benötigt.

Die Katalogdaten für das Kaufmenü liefert `GET /equipment/catalog`. Der
Endpoint leitet Preise und Kauf-Actions aus denselben Spielregeln ab, damit
das Frontend keine eigenen Preise pflegen muss. Die Kategorien folgen dem
CS2-Buy-Menü: `utilities`, `pistols`, `smgs`, `rifles`, `heavy`, `armor`,
`equipment`. Jedes Item trägt ein `side`-Feld (`T`, `CT`, `both`); der Editor
filtert den Katalog auf die Seite der Strategie. Käufe werden über
`POST /strategies/{id}/steps/{stepId}/players/{playerId}/purchases` als
Kauf-Actions am Schritt gespeichert; das Geld wird im Folgeschritt
abgezogen. Fehlt der Folgeschritt, legt der Endpoint ihn an (siehe unten).
Ein zweiter Kauf derselben Utility wird abgelehnt.

Der Katalog enthält alle kaufbaren CS2-Waffen: 10 Pistolen, 7 SMGs, 11
Gewehre und 6 schwere Waffen. Preise, Magazingrößen und Reservemunition stehen
in `equipmentRules.ts`.

Die CS2-Armor-Schadensformel wird nicht simuliert. `take_damage` zieht die
angegebenen Werte deterministisch ab und begrenzt sie auf 0.

## Migration

`backend/scripts/migrateStrategyStates.ts` (npm-Script
`migrate:strategy-states`) ist idempotent und:

- initialisiert fehlende `playerStates`, `botStates` und `actions`
- übernimmt `team.players[].utilities` in den ersten Step als Inventar
  (`amount: 1`)
- normalisiert `flash` zu `flashbang`
- lässt bestehende `steps[].utilities` als platzierte Utilities unverändert

## Bewusste Grenzen

- `playerStates`, `botStates` und `actions` sind im API-Vertrag optional, damit
  ältere Clients weiterhin Steps ohne Zustände senden können. Der Server füllt
  fehlende Zustände beim Anlegen und Aktualisieren automatisch.
- Step anlegen, duplizieren und löschen sind über
  `POST /strategies/{id}/steps`,
  `POST /strategies/{id}/steps/{stepId}/duplicate` und
  `DELETE /strategies/{id}/steps/{stepId}` verfügbar. Der letzte verbleibende
  Schritt kann nicht gelöscht werden.
- Die Realtime-Synchronisation überträgt Spieler- und Bot-Positionen. Zusätzlich
  meldet `strategy:updated` gemeinsame Step-Änderungen; die Clients laden den
  aktuellen Stand anschließend über die HTTP-API. Die lokale Step-Auswahl wird
  nicht synchronisiert.
- Das Kaufmenü im Editor rechnet mit dem Spielerzustand des Folgeschritts
  (Ergebnis der Actions des aktuellen Schritts), lädt Kategorien, Items und
  Preise aus dem Backend (`GET /equipment/catalog`) und sendet die Auswahl beim
  Bestätigen an
  `POST /strategies/{id}/steps/{stepId}/players/{playerId}/purchases`. Der
  Endpoint übersetzt Item-IDs in Kauf-Actions, prüft Geld und Besitz und
  berechnet die Folgezustände neu. Hat der Schritt noch keinen Folgeschritt,
  legt der Endpoint ihn an (Positionen vom Vorgänger übernommen, Zustände aus
  dessen Actions abgeleitet) – sonst hätte der Kauf keinen sichtbaren Zustand.
  Der Editor bietet das Kaufmenü im ersten Schritt daher immer an.
- Das Spieler-Panel zeigt die Käufe des aktuellen Schritts als eigene Liste mit
  dem ausgegebenen Betrag. Der angezeigte Spielerzustand bleibt der
  Ausgangszustand des Schritts; das Ergebnis des Kaufs steht im Folgeschritt.
  Der Betrag wird aus der Differenz der beiden Zustände abgeleitet und entfällt,
  wenn kein Folgeschritt existiert.
