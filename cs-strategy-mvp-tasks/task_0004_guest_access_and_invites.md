# Task 0004 – Gastzugang und Einladungslinks

## Ziel
Teilnehmern ermöglichen, ohne Registrierung einem Strategieraum beizutreten.

## Anforderungen
- Beim Erstellen eines Raums einen sicheren Einladungslink erzeugen.
- Gastbeitritt über den Link und eine serverseitig prüfbare Session/Mitgliedschaft ermöglichen.
- Zufällige starke Tokens verwenden und dauerhaft gespeicherte Tokens hashen.
- Mitgliedschaft für HTTP- und Socket-Zugriffe serverseitig prüfen.
- Raum erstellen, beitreten und verlassen sowie Einladungen widerrufen/erneuern unterstützen.

## Akzeptanzkriterien
- [ ] Nutzer kann Raum erstellen und Einladungslink kopieren; ein anderer kann als Gast beitreten.
- [ ] Nicht autorisierte Nutzer können Raumzustand weder lesen noch verändern.
- [ ] Ungültige oder widerrufene Einladung wird abgelehnt.
- [ ] Tokens erscheinen nicht in Logs; gültige und ungültige Beitrittsversuche sind getestet.
