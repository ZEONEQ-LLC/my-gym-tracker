# Paket 6: Profil

Kein eigenes Bild. Aufbau wie die anderen Tabs, Formulare wie in Bild 05.

- `ScreenTop title="Profil"`, darin `label` mit der E-Mail-Adresse.
- `TextField` «Name», «Ziel», «Aufwärmen» (mehrzeilig). Speichern beim Tippen bleibt. Der Platzhalter bei «Ziel» heisst «Mehr Kraft in den Beinen». Der heutige Text über den Rücken passt nicht zu allen.
- «Passkeys» als `gt-card`: Liste mit Name und Datum, «Entfernen» mit Rückfrage im `Sheet`, «Passkey hinzufügen» als `secondary icon="passkey"`. Fehler und Hinweise als `Notice`.
- «Konto»: «Abmelden» als `secondary`, «Konto löschen» als `ghost`. Das Löschen bleibt mit dem Wort zum Eintippen, neu im `Sheet`, Knopf `danger`.
- Unten Datenschutz und Impressum als Links in `caption`.

## «Entwicklung» ausblenden

«Alle Übungen löschen» löscht heute ohne Rückfrage alles, und jedes Konto sieht den Knopf, auch live. Sobald die Landingpage Leute einlädt, ist das gefährlich.

- Der ganze Abschnitt erscheint nur noch mit `process.env.NODE_ENV === "development"`.
- Auch dort fragt ein `Sheet` nach.

## Prüfen

- Im Produktions-Build fehlt «Entwicklung».
- Konto löschen mit falschem und richtigem Wort, aber nur mit einem eigens angelegten Testkonto.
- Lange E-Mail-Adresse bei 320px.
