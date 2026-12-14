## 1. Ziel

Die Benutzer sollen innerhalb einer CS2-Strategy schnell und intuitiv zwischen den einzelnen Steps wechseln können.

Die Step-Navigation ist ein zentraler Bestandteil des Editors. Sie soll:

- alle vorhandenen Steps einer Strategy sichtbar machen,
- den aktuell ausgewählten Step eindeutig hervorheben,
- den direkten Wechsel zu jedem Step ermöglichen,
- eine Navigation zum vorherigen und nächsten Step anbieten,
- das Erstellen, Umbenennen, Duplizieren und Löschen von Steps unterstützen,
- später eine Sortierung per Drag & Drop ermöglichen,
- bei Realtime-Collaboration für jeden Benutzer eine unabhängige Step-Auswahl erlauben.

Die Map bleibt der zentrale Arbeitsbereich. Die Navigation soll deshalb vorzugsweise horizontal oberhalb der Map angeordnet werden.

## 2. UX-Entscheidung

### 2.1 Primäre Navigation: horizontale Step-Timeline

Es soll kein klassisches Dropdown als primäre Navigation verwendet werden.

Stattdessen wird eine horizontale Liste bzw. Timeline mit einer Karte oder Schaltfläche pro Step umgesetzt.

Jeder Step-Eintrag zeigt mindestens:

- die Position bzw. laufende Nummer des Steps,
- den Namen des Steps,
- eine visuelle Kennzeichnung des aktiven Steps.

Optional können später zusätzliche Informationen wie eine kurze Beschreibung oder ein Status angezeigt werden.

Beispiel:

```text
Strategy Steps

[01 Setup]  [02 Execute]  [03 Plant]  [04 Post-Plant]       [+ Add Step]

[Previous]                                      2 / 4       [Next]
```

Der aktive Step muss deutlich hervorgehoben sein. Inaktive Steps sollen weiterhin gut lesbar und anklickbar bleiben.

### 2.2 Previous-/Next-Navigation

Unterhalb oder neben der Timeline werden zwei Navigationsaktionen angeboten:

- `Previous`: wählt den vorherigen Step aus.
- `Next`: wählt den nächsten Step aus.

Verhalten:

- Beim ersten Step ist `Previous` deaktiviert.
- Beim letzten Step ist `Next` deaktiviert.
- Die Anzeige der aktuellen Position, z. B. `2 / 4`, wird aus der aktuellen Step-Reihenfolge abgeleitet.
- Previous/Next ändern ausschließlich die lokale Auswahl des Benutzers und nicht die Strategy-Daten.

### 2.3 Step-Aktionen über Kontextmenü

Jeder Step-Eintrag soll ein Kontextmenü (z. B. `...`) erhalten.

Mindestens folgende Aktionen sind vorzusehen:

- Umbenennen
- Duplizieren
- Löschen

Die Sortierung per Drag & Drop ist als spätere Erweiterung vorgesehen. Sie muss nicht zwingend Teil der ersten Implementierung sein.

Das Kontextmenü darf die Step-Auswahl nicht unbeabsichtigt ändern. Falls ein Step durch eine Aktion gelöscht wird, muss anschließend eine gültige Auswahl gesetzt werden.

### 2.4 Add Step

Ein gut sichtbarer `Add Step`-Button wird am Ende der horizontalen Step-Liste angeboten.

Beim Erstellen eines Steps gelten die vorhandenen fachlichen Regeln für Step-Erstellung und PlayerState-Snapshots:

1. Der neue Step wird an der letzten Position angelegt, sofern keine andere Einfügeposition unterstützt wird.
2. Der neue Step erhält eine eindeutige, stabile ID.
3. Der neue Step erhält einen initialen Namen, z. B. `New Step`, oder einen entsprechend den bestehenden Projektkonventionen erzeugten Namen.
4. Der neue Step erhält die korrekte `order`.
5. Spieler- und Bot-Positionen werden gemäß dem bestehenden Step-Erstellungsverhalten initialisiert oder vom Vorgänger übernommen.
6. PlayerStates und BotStates werden gemäß der bestehenden Strategy-State-Spezifikation aus dem vorherigen Step und dessen Actions berechnet.
7. Utilities und Actions werden gemäß ihrer jeweiligen Semantik initialisiert. Neue Actions beginnen leer.
8. Nach erfolgreicher Erstellung wird der neue Step automatisch ausgewählt.

Die bestehende Logik zur Berechnung von Zuständen zwischen Steps soll wiederverwendet werden. Die UI darf diese fachliche Logik nicht selbst implementieren.

## 3. Position im Editor-Layout

Die Step-Navigation soll oberhalb der CS2-Map platziert werden.

Empfohlene Reihenfolge im Editor:

1. Strategy-Kopfbereich (Name, Map, Team oder vorhandene Toolbar)
2. Horizontale Step-Navigation
3. Map-Arbeitsbereich
4. Weitere vorhandene Panels bzw. Eigenschaften entsprechend dem bestehenden Layout

Die Map soll weiterhin der größte und zentrale Bereich des Editors bleiben.

### Responsive Verhalten

- Auf breiten Bildschirmen sollen mehrere Steps gleichzeitig sichtbar sein.
- Bei vielen Steps soll die horizontale Liste scrollbar werden, statt die einzelnen Steps unlesbar zu verkleinern.
- Auf schmalen Bildschirmen soll horizontales Scrollen möglich sein.
- Der aktuell ausgewählte Step soll nach Auswahl automatisch in den sichtbaren Bereich gescrollt werden.
- Die Previous-/Next-Aktionen sollen auch bei einer scrollbar dargestellten Liste verfügbar bleiben.

Es soll kein zweites, unabhängiges Dropdown als Desktop-Navigation eingeführt werden.

## 4. Datenmodell und Zuständigkeiten

Die Navigation verwendet die bereits vorhandenen Strategy- und Step-Daten.

Voraussichtlich relevante Modelle:

```ts
interface Strategy {
  _id: string;
  name: string;
  mapId: string;
  steps: Step[];
  // Weitere bereits vorhandene Felder bleiben bestehen.
}

interface Step {
  id: string;
  name: string;
  order: number;

  // Bestehende Step-Daten:
  playerPositions: PlayerPosition[];
  botPositions: BotPosition[];
  playerStates: PlayerState[];
  botStates: BotState[];
  utilities: PlacedUtility[];
  actions: PlayerAction[];
}
```

Die konkreten Typen und Felder müssen anhand des bestehenden Repositorys geprüft werden. Keine bereits vorhandenen Felder ohne Not umbenennen oder entfernen.

### 4.1 Ausgewählten Step nicht in der Strategy speichern

Die aktuell ausgewählte Step-ID ist benutzerspezifischer Editor-Zustand und gehört nicht in das persistierte Strategy-Dokument.

Vorgeschlagener lokaler Zustand:

```ts
interface EditorState {
  selectedStepId: string | null;
}
```

Begründung:

- Zwei Benutzer können gleichzeitig dieselbe Strategy bearbeiten und unterschiedliche Steps betrachten.
- Die Auswahl eines Benutzers darf die Auswahl anderer Benutzer nicht verändern.
- Ein Step-Wechsel ist keine fachliche Änderung an der Strategy.
- Die Step-Auswahl soll keine Strategy-Version erhöhen und keine unnötigen Realtime-Events auslösen.

Die ausgewählte Step-ID kann im Frontend-State bzw. im bestehenden Editor-State gehalten werden. Sie soll nicht über Socket.IO an andere Teilnehmer synchronisiert werden.

### 4.2 Abgeleitete Werte

Folgende Werte sollen aus `steps` und `selectedStepId` abgeleitet werden und nicht redundant gespeichert werden:

- aktuell ausgewählter Step,
- Index des ausgewählten Steps,
- aktuelle Position, z. B. `2 / 4`,
- ob Previous verfügbar ist,
- ob Next verfügbar ist.

Die Navigation soll bevorzugt mit stabilen Step-IDs arbeiten. Array-Indizes dürfen nicht als dauerhafte Identität eines Steps verwendet werden.

## 5. Verhalten beim Step-Wechsel

Beim Klick auf einen Step:

1. Die ausgewählte Step-ID wird lokal aktualisiert.
2. Der Editor lädt bzw. rendert die Daten des ausgewählten Steps.
3. Die Map zeigt die Positionen dieses Steps.
4. Die Spieleranzeige verwendet die `playerStates` dieses Steps.
5. Die Map zeigt die für diesen Step relevanten platzierten Utilities.
6. Die aktive Step-Schaltfläche wird visuell hervorgehoben.
7. Die Auswahl wird nicht als Strategy-Änderung gespeichert.
8. Es wird kein Realtime-Event an andere Benutzer gesendet.

Die Darstellung muss konsistent aus dem ausgewählten Step abgeleitet werden. Es darf nicht passieren, dass z. B. die Positionen aus Step 2, aber die PlayerStates aus Step 3 angezeigt werden.

### 5.1 Ungültige oder nicht mehr vorhandene Step-ID

Es kann vorkommen, dass der ausgewählte Step durch einen anderen Benutzer gelöscht oder durch eine externe Aktualisierung entfernt wurde.

In diesem Fall:

1. Prüfen, ob `selectedStepId` noch in der aktuellen Strategy vorhanden ist.
2. Falls nicht, eine gültige Auswahl bestimmen.
3. Bevorzugt den Step mit dem nächstgelegenen gültigen Index auswählen.
4. Falls keine Steps vorhanden sind, `selectedStepId` auf `null` setzen und den dafür vorgesehenen Empty State anzeigen.

Es darf kein Zugriff auf einen nicht mehr vorhandenen Step erfolgen.

## 6. Step umbenennen

Beim Umbenennen wird der Name des Steps bearbeitet.

Anforderungen:

- Die Aktion ist über das Kontextmenü erreichbar.
- Der Benutzer kann den Namen inline oder in einem kleinen Dialog bearbeiten.
- Leere Namen werden verhindert oder durch eine definierte Validierung behandelt.
- Nach Bestätigung wird der Step-Name gespeichert.
- Die ausgewählte Step-ID bleibt unverändert.
- Ein Umbenennen verändert nicht die Reihenfolge oder die Zustände des Steps.
- Die Änderung wird gemäß der bestehenden Persistenz- und Realtime-Architektur synchronisiert.

Die konkrete UI-Variante (Inline-Editing oder Dialog) soll sich an den vorhandenen UI-Komponenten und Projektkonventionen orientieren.

## 7. Step duplizieren

Beim Duplizieren wird ein neuer Step anhand eines bestehenden Steps erstellt.

Anforderungen:

- Der duplizierte Step erhält eine neue, eindeutige Step-ID.
- Der Name wird sinnvoll angepasst, z. B. `Execute Copy`.
- Der neue Step erhält eine eindeutige `order` und wird direkt hinter dem ursprünglichen Step eingefügt, sofern dies mit der bestehenden Step-Verwaltung vereinbar ist.
- Die fachlichen Step-Daten werden gemäß der Duplizierungssemantik kopiert.
- Verschachtelte Arrays und Objekte dürfen nicht unbeabsichtigt per Referenz geteilt werden.
- Der duplizierte Step darf keine Identitäten oder IDs von Map-Utilities übernehmen, wenn diese IDs innerhalb der Strategy eindeutig sein müssen.
- Die Auswahl wechselt nach erfolgreicher Duplizierung auf den neuen Step.

Wichtig: Die Duplizierung eines Steps und das Erstellen eines neuen Folgeschritts sind unterschiedliche Vorgänge.

- `Add Step` erzeugt einen neuen Folgeschritt auf Basis des vorherigen Zustands und der Actions.
- `Duplicate Step` kopiert den ausgewählten Step als eigenständigen Step.

Der Agent muss diese Semantik im Code klar trennen.

## 8. Step löschen

Beim Löschen eines Steps:

- Eine Bestätigung ist vorzusehen, wenn das Löschen nicht ohne Weiteres rückgängig gemacht werden kann.
- Der Step wird aus der Strategy entfernt.
- Die `order`-Werte der verbleibenden Steps werden konsistent neu gesetzt.
- Die nachfolgenden PlayerStates und BotStates müssen gemäß der Strategy-State-Spezifikation neu berechnet werden, wenn sie von dem gelöschten Step abhängen.
- Die Step-Auswahl muss anschließend auf einen gültigen Step zeigen.

Auswahlverhalten:

- Wird ein nicht ausgewählter Step gelöscht, bleibt die aktuelle Auswahl bestehen.
- Wird der ausgewählte Step gelöscht, wird bevorzugt der Step ausgewählt, der nach dem Löschen an derselben Position steht.
- Existiert dort kein Step mehr, wird der vorherige letzte Step ausgewählt.
- Wird der letzte vorhandene Step gelöscht, muss das Verhalten mit den bestehenden fachlichen Regeln abgestimmt werden. Wenn Strategies mindestens einen Step benötigen, muss das Löschen des letzten Steps verhindert werden. Andernfalls muss ein Empty State mit Möglichkeit zum Erstellen eines neuen Steps angezeigt werden.

## 9. Sortierung per Drag & Drop

Drag & Drop ist als Erweiterung vorgesehen und kann nach der ersten funktionsfähigen Navigation umgesetzt werden.

Anforderungen für die spätere Implementierung:

- Steps können horizontal an eine andere Position verschoben werden.
- Die Step-ID bleibt unverändert.
- Nur `order` bzw. die Reihenfolge in `steps` ändert sich.
- Nach der Änderung werden die `order`-Werte konsistent aktualisiert.
- Abhängige PlayerStates und BotStates werden ab der frühesten betroffenen Position neu berechnet.
- Die ausgewählte Step-ID bleibt erhalten, auch wenn sich ihr Index ändert.
- Die neue Reihenfolge wird persistiert und an andere Clients synchronisiert.
- Während eines Drag-Vorgangs darf nicht versehentlich ein Step ausgewählt oder ein Kontextmenü geöffnet werden.

Die Implementierung soll eine bereits im Projekt verwendete Drag-and-Drop-Lösung bevorzugen. Keine zusätzliche Bibliothek nur für diesen optionalen Schritt einführen, ohne den Bedarf zu prüfen.

## 10. Realtime-Collaboration

Die Step-Navigation muss mit der bestehenden Realtime-Collaboration funktionieren.

### 10.1 Lokale Step-Auswahl

Die Step-Auswahl ist ausschließlich lokal:

- Benutzer A kann Step 1 ausgewählt haben.
- Benutzer B kann gleichzeitig Step 3 ausgewählt haben.
- Beide Benutzer sehen weiterhin Änderungen an der gemeinsamen Strategy.
- Die Auswahl von Benutzer A darf die Auswahl von Benutzer B nicht überschreiben.

### 10.2 Gemeinsame Strategy-Änderungen

Folgende Aktionen verändern die gemeinsame Strategy und müssen über die bestehende Realtime-Architektur synchronisiert werden:

- Step hinzufügen
- Step umbenennen
- Step duplizieren
- Step löschen
- Step-Reihenfolge ändern

Ein reiner Step-Wechsel verändert die gemeinsame Strategy nicht und darf deshalb keine Strategy-Persistenz oder Strategy-Versionierung auslösen.

### 10.3 Gleichzeitige Änderungen

Der Agent muss die vorhandene Versionierungs- und Konfliktbehandlung berücksichtigen.

Beispiele:

- Ein Benutzer löscht einen Step, während ein anderer Benutzer diesen Step geöffnet hat.
- Ein Benutzer benennt einen Step um, während ein anderer Benutzer die Strategy betrachtet.
- Zwei Benutzer erstellen gleichzeitig einen Step.
- Ein Benutzer sortiert Steps um, während ein anderer Benutzer einen Step dupliziert.

Es darf nicht zu stillen Datenverlusten oder ungültigen `selectedStepId`-Referenzen kommen.

## 11. Komponenten- und Verantwortlichkeitsvorschlag

Die konkrete Aufteilung soll an die bestehende Vue-/Editor-Architektur angepasst werden. Mögliche Verantwortlichkeiten:

### StepNavigation

UI-Komponente für:

- Anzeige aller Steps,
- aktive Auswahl,
- Previous-/Next-Steuerung,
- Add-Step-Aktion,
- Kontextmenü-Trigger,
- horizontales Scrollen.

Die Komponente soll keine MongoDB- oder Socket.IO-Logik enthalten.

### StepItem

UI-Komponente für einen einzelnen Step:

- Nummer,
- Name,
- aktiver/inaktiver Zustand,
- Auswahlaktion,
- Kontextmenü.

### StepNavigationController oder passende Application-Use-Cases

Die bestehenden Anwendungsfälle sollen verwendet bzw. erweitert werden für:

- Step erstellen,
- Step umbenennen,
- Step duplizieren,
- Step löschen,
- Step-Reihenfolge ändern.

Ein reiner lokaler Step-Wechsel benötigt keinen serverseitigen Use Case, sofern die bestehende Architektur dafür keinen zentralen Editor-Controller vorsieht.

### Editor-State

Verantwortlich für:

- `selectedStepId`,
- Ermittlung des ausgewählten Steps,
- Previous-/Next-Logik,
- Wiederherstellung einer gültigen Auswahl nach Strategy-Änderungen.

Die UI soll nicht selbst Zustandsübergänge zwischen PlayerStates berechnen.

## 12. Fehler- und Ladezustände

Die Navigation soll folgende Zustände berücksichtigen:

- Strategy wird geladen.
- Strategy enthält noch keine Steps.
- Step wird erstellt.
- Step wird gespeichert.
- Step konnte nicht gespeichert werden.
- Step wurde zwischenzeitlich von einem anderen Benutzer gelöscht.
- Realtime-Update hat die Step-Reihenfolge verändert.

Bei einem fehlgeschlagenen Speichervorgang muss die UI einen konsistenten Zustand behalten oder die Änderung kontrolliert zurücksetzen. Der Agent soll sich an der bestehenden Fehlerbehandlung orientieren.

## 13. Barrierefreiheit und Bedienbarkeit

- Step-Einträge müssen per Tastatur erreichbar sein.
- Der aktive Step muss nicht nur durch Farbe, sondern auch durch ein weiteres Merkmal erkennbar sein.
- Buttons benötigen verständliche Labels bzw. Tooltips.
- Kontextmenüs müssen per Tastatur bedienbar sein.
- Horizontales Scrollen darf die Bedienbarkeit der Navigation nicht verhindern.
- Die Step-Nummerierung muss aus der aktuellen Reihenfolge abgeleitet werden.

## 14. Akzeptanzkriterien

### Navigation

- [x] Alle Steps werden in der richtigen Reihenfolge angezeigt.
- [x] Jeder Step kann direkt ausgewählt werden.
- [x] Der aktive Step ist eindeutig hervorgehoben.
- [x] Previous wechselt zum vorherigen Step.
- [x] Next wechselt zum nächsten Step.
- [x] Previous ist beim ersten Step deaktiviert.
- [x] Next ist beim letzten Step deaktiviert.
- [x] Die Anzeige `n / total` ist korrekt.
- [x] Ein ausgewählter Step wird bei Bedarf in den sichtbaren horizontalen Bereich gescrollt.
- [x] Die Map und alle Step-abhängigen Daten zeigen denselben ausgewählten Step.

### Step-Verwaltung

- [x] Ein Step kann hinzugefügt werden.
- [x] Nach erfolgreichem Hinzufügen wird der neue Step ausgewählt.
- [x] Ein Step kann umbenannt werden.
- [x] Ein Step kann dupliziert werden und erhält eine neue ID.
- [x] Ein Step kann gelöscht werden.
- [x] Nach dem Löschen bleibt die Auswahl gültig.
- [x] `order` bleibt nach Hinzufügen, Duplizieren und Löschen konsistent.
- [x] Die fachliche Zustandsberechnung zwischen Steps wird korrekt verwendet.

### Lokaler Zustand

- [x] `selectedStepId` wird nicht im Strategy-Dokument gespeichert.
- [x] Ein Step-Wechsel löst keine Strategy-Persistenz aus.
- [x] Ein Step-Wechsel erhöht nicht die Strategy-Version.
- [x] Ein Step-Wechsel sendet kein Realtime-Event an andere Benutzer.
- [x] Eine ungültige oder gelöschte Step-ID wird sicher behandelt.

### Realtime

- [x] Gemeinsame Step-Änderungen werden an andere Clients übertragen.
- [x] Unterschiedliche Benutzer können unterschiedliche Steps ausgewählt haben.
- [x] Realtime-Updates überschreiben nicht die lokale Auswahl, sofern der ausgewählte Step noch existiert.
- [x] Wird der ausgewählte Step gelöscht, wird lokal eine gültige Auswahl gesetzt.
- [x] Gleichzeitige Änderungen werden mit der bestehenden Versionierungslogik behandelt.

### Responsive UI und Bedienbarkeit

- [x] Die Navigation funktioniert bei vielen Steps.
- [x] Horizontales Scrollen ist möglich.
- [x] Die Navigation bleibt auf schmalen Bildschirmen bedienbar.
- [x] Die Navigation ist per Tastatur bedienbar.
- [x] Kontextmenü-Aktionen sind zugänglich.

### Tests

- [x] Unit-Tests für Previous-/Next-Auswahl.
- [x] Tests für Auswahl anhand einer Step-ID.
- [x] Tests für das Hinzufügen und Duplizieren von Steps.
- [x] Tests für das Löschen des ausgewählten und eines nicht ausgewählten Steps.
- [x] Tests für die Behandlung einer ungültigen `selectedStepId`.
- [x] Tests für Step-Umbenennung und Reihenfolge.
- [ ] Tests, dass Step-Auswahl keine Persistenz und kein Realtime-Event auslöst.
  *Der Persistenz-Teil ist abgedeckt (beim Step-Wechsel wird kein `updateStep` aufgerufen); der Realtime-Teil ist nicht explizit getestet.*
- [ ] Realtime-Integrationstest mit mindestens zwei Clients und unterschiedlichen lokalen Step-Auswahlen.
  *Zwei-Client-Tests existieren für Positionen und gemeinsame Step-Änderungen, aber nicht für unterschiedliche lokale Auswahlen.*
- [x] UI-Tests für horizontales Scrollen und Previous-/Next-Verhalten.

## 15. Umsetzungshinweise für den Agenten

1. Zuerst das bestehende Repository untersuchen: Editor-Layout, Step-Modell, Step-Use-Cases, State-Management, Persistenz und Realtime-Synchronisierung.
2. Vorhandene Step-Verwaltung und UI-Komponenten wiederverwenden, statt parallele Implementierungen einzuführen.
3. Die lokale Auswahl über eine stabile `selectedStepId` verwalten.
4. Sicherstellen, dass Map, PlayerStates, BotStates und Map-Utilities immer aus demselben ausgewählten Step gerendert werden.
5. Die horizontale Step-Timeline und Previous-/Next-Navigation implementieren.
6. Add Step sowie Kontextmenü-Aktionen gemäß den bestehenden fachlichen Use-Cases anbinden.
7. Step-Erstellung, Duplizierung und Löschung mit der Zustandsberechnung aus der Strategy-State-Spezifikation integrieren.
8. Realtime-Updates für gemeinsame Strategy-Änderungen integrieren, aber lokale Step-Auswahl nicht synchronisieren.
9. Responsive Verhalten und Tastaturbedienung berücksichtigen.
10. Tests ausführen und Änderungen dokumentieren.

Keine unnötige neue Architektur-Schicht oder zusätzliche UI-Bibliothek einführen. Bestehende Projektkonventionen haben Vorrang.

## 16. Abgrenzung des ersten Umsetzungsumfangs

Für die erste Version erforderlich:

- Horizontale Step-Timeline
- Direkte Step-Auswahl
- Previous-/Next-Navigation
- Anzeige `n / total`
- Add Step
- Step umbenennen
- Step duplizieren
- Step löschen
- Lokale, benutzerspezifische Step-Auswahl
- Realtime-Synchronisierung gemeinsamer Step-Änderungen
- Responsive horizontale Darstellung

Als spätere Erweiterung:

- Drag & Drop zum Sortieren
- Automatische Step-Wiedergabe / Play-Funktion
- Fortschritts- oder Statusindikatoren pro Step
- Zusätzliche Step-Beschreibungen oder Thumbnails
- Kompakte alternative Navigation für sehr kleine Displays


