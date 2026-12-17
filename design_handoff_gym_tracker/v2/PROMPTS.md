# Prompts für Claude Code

Im Projektordner starten, Hauptsitzung wie in `CLAUDE.md` mit Opus. Zwischen den Blöcken `/clear`, damit jeder Block frisch beginnt.

## Block A: Start, Gerät, Eintragen

```
Im Projektordner liegt gym-tracker-uebergabe.zip, falls noch nicht entpackt: dort entpacken und die ZIP danach löschen, nicht einchecken.

Lies design_handoff_gym_tracker/v2/00-MASTER.md ganz, dann design/README.md und design/Umsetzung.md. Das ist das neue Design für die App und ersetzt den alten Prototyp.

Arbeite Block A ab, also die Pakete 1, 2 und 3 aus design_handoff_gym_tracker/v2/pakete/. Halte dich an den Ablauf im MASTER: alles auf den Branch design-v2, ein PR pro Paket mit Ziel design-v2, nichts auf main.

Vergleiche jeden Screen mit dem passenden Bild in bilder/, in Tag und Nacht. Stell keine Zwischenfragen zu Dingen, die im MASTER entschieden sind. Andere Fragen sammelst du.

Am Ende: kurzer Bericht, die Adresse der Preview von design-v2 und die offenen Fragen.
```

## Block B: Einstellen, Verlauf, Profil

```
Weiter mit dem neuen Design. Lies design_handoff_gym_tracker/v2/00-MASTER.md und design/README.md, schau dir auf design-v2 app/(shell)/page.tsx und die Screens aus Block A als Muster an.

Arbeite Block B ab: Pakete 4, 5 und 6. Gleicher Ablauf, gleiche Regeln. Am Ende Bericht, Preview und offene Fragen.
```

## Block C: Konto, WebApp, Abnahme

```
Letzter Block des neuen Designs. Lies design_handoff_gym_tracker/v2/00-MASTER.md, design/README.md und design/WebApp.md.

Arbeite Block C ab: Pakete 7, 8 und 9. Bei Paket 7 und 8 zusätzlich reviewer-sicherheit. Geh in Paket 9 die ganze Abnahmeliste durch und notiere zu jedem Punkt das Ergebnis.

Öffne zum Schluss den PR von design-v2 nach main als Draft. Merge ihn nicht. Schick mir die Preview, die ausgefüllte Liste und was ich vor dem Livegang noch tun muss.
```

## Rückmeldung nach dem Anschauen

```
Rückmeldung zur Preview von design-v2:
1. [Screen, Gerät, was stört]
2. …

Prüfe jeden Punkt zuerst gegen design_handoff_gym_tracker/v2/. Weicht die App vom Design ab, korrigiere die App. Verlange ich etwas anderes als im Design steht, setz es um und sag mir, welche Regel sich damit ändert, damit ich das Design-System nachführe.
```

## Livegang

```
Ich habe die Preview von design-v2 geprüft und bin einverstanden. Merge den PR nach main nach den Regeln in CLAUDE.md, warte auf Production und prüfe: / abgemeldet zeigt die Landingpage, /registrieren, /login, /impressum und /datenschutz laden, /?app führt zum Login, /manifest.webmanifest kommt mit 200. Danach die Punkte «nach dem Livegang» aus Paket 9, soweit du sie prüfen kannst.
```
