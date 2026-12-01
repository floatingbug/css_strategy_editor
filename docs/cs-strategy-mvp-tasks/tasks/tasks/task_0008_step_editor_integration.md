# Task 0008 – Schrittverwaltung in den Karten-Editor integrieren

## Ziel

Die Schrittverwaltung mit dem Karten-Editor verbinden. Beim Wechsel des Schritts wird der vollständige Karten-Zustand des gewählten Schritts angezeigt und bearbeitet.

## Anforderungen

1. Zeige die Schritte einer Strategie in einer gut erreichbaren Schrittleiste oder Timeline an.
2. Ermögliche das Anlegen, Umbenennen, Duplizieren und Löschen von Schritten über die Oberfläche.
3. Ermögliche das Wechseln zwischen den Schritten.
4. Beim Wechsel muss die Karte die Spielerpositionen, Blickrichtungen und Laufwege des gewählten Schritts anzeigen.
5. Bearbeitungen auf der Karte müssen ausschließlich den aktuell ausgewählten Schritt verändern.
6. Beim Wechsel zu einem anderen Schritt müssen dessen Daten vollständig geladen bzw. dargestellt werden.
7. Zeige den aktiven Schritt eindeutig an.
8. Verhindere das Löschen des letzten verbleibenden Schritts.
9. Ermögliche eine Änderung der Schritt-Reihenfolge über eine verständliche Interaktion.
10. Synchronisiere Seitenleiste, Kartenfläche und Schrittleiste mit demselben Anwendungszustand.

## Akzeptanzkriterien

- [ ] Die vorhandenen Schritte werden in der Oberfläche angezeigt.
- [ ] Der Benutzer kann zwischen Schritten wechseln.
- [ ] Beim Wechsel werden die jeweils gespeicherten Spielerpositionen, Blickrichtungen und Laufwege dargestellt.
- [ ] Änderungen in einem Schritt bleiben nach dem Wechsel erhalten.
- [ ] Änderungen in einem Schritt verändern keine anderen Schritte.
- [ ] Neue Schritte können erstellt und bestehende Schritte dupliziert werden.
- [ ] Schritte können umbenannt, gelöscht und neu sortiert werden.
- [ ] Der letzte Schritt kann nicht gelöscht werden.
- [ ] Der aktive Schritt ist visuell eindeutig erkennbar.
- [ ] Die wichtigsten Wechsel- und Isolationsfälle sind durch Integrationstests abgedeckt.
