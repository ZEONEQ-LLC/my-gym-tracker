# Landingpage

Die Landingpage zeigt das Produkt, statt davon zu reden. Man kann am Pin ziehen, bevor man ein Konto hat.

## Aufbau

| Abschnitt | Grund | Aufgabe |
| --- | --- | --- |
| `LandingNav` | Schwarz | Der Querträger: Name, Anmelden, Konto erstellen |
| `HeroStage` | Aqua | Die vergessenen Einstellungen als Schlagzeile, daneben der Stapel |
| `LiftScroll` | Schwarz | Die App: öffnen, eintragen, sichern |
| `SetupLab` | Nebel | Gerät ausprobieren: Schiene ziehen, Sitz bewegt sich |
| `LoadTimeline` | Aqua | Vier Trainings, vier Zahlen |
| `PaperOrigin` | Schwarz | Woher die App kommt: ein Trainingsblatt aus Papier |
| `HomescreenDrop` | Nebel | So kommt die App aufs Handy |
| `SignUpQuestions` | Schwarz | Preis? Ohne Geräte? Anfang? Daten? |
| `CtaStage` | Aqua | Ein Satz, ein Knopf |

Wer die Seite öffnet, muss im Hero erfahren: Das ist eine App, es geht um ein Gerät, sie ist kostenlos, und so fängt man an.

Orange sind nur der Pin und die Knöpfe. So findet das Auge die Stelle zum Anpacken sofort.

Text steht links, die Figur rechts. Auf dem Handy kommt erst der Text, dann die Figur. Kein Abschnitt ist zentriert.

## Effekte

Jeder Effekt kommt vom Gerät und hat einen Auslöser.

| Effekt | Auslöser | Was er sagt |
| --- | --- | --- |
| Pin und Stapel | ziehen, tippen, Tasten | So stellst du Gewicht ein |
| Schrift unter Last | Wert ändert sich | Das Gewicht verändert sich |
| Magnesia-Staub | Stapel setzt ab | Der Satz ist fertig |
| Der Zug | scrollen | Die Platten heben sich mit jedem Schritt |
| Gerät verstellen | Schiene ziehen | Sitz und Lehne gehen mit |
| Papier wird App | Blatt sichtbar | Einstellungen oben, Trainings darunter |
| Landung | Abschnitt sichtbar, Wechsel des Handys | Die App ist da |
| Neigung | Mauszeiger | Der Stapel hat Tiefe |

Keine weiteren Effekte dazu. Keine Verläufe, kein Glas, kein Laufband, kein Einblenden jedes Abschnitts, keine schwebenden Formen. Wenn ein neuer Effekt kommt, geht ein anderer.

## Technik

- Bewegt werden nur `transform`, `opacity` und die Schriftachsen. Kein Effekt ändert das Layout beim Scrollen.
- Scroll-Effekte lesen die Position einmal pro Bild und schreiben direkt ins Element, ohne React-Render.
- Der Staub zeichnet nur, solange sich etwas bewegt.
- Keine Bibliothek für Animationen. Alles steht in `components/gt/landing.tsx` und `lib.ts`.
- Der erste Bildschirm braucht keine Bilder: nur Schrift und Flächen. Beide Schriften zusammen sind 92 KB.

## Breiten

| | Handy ab 320px | Tablet ab 720px | Desktop ab 1080px |
| --- | --- | --- | --- |
| Schlagzeile Hero | 58 bis 108px, fliessend | 66 bis 104px | bis 128px |
| Platten im Hero | 36px | 46px | 50px |
| `SetupLab` | Text, Figur, Schienen | Figur und Schienen nebeneinander | gleich, mehr Luft |
| `LiftScroll` | Text über dem Telefon, Telefon so hoch wie der Platz | Text links, Telefon rechts | dazu Zahlen im Stapel |
| `LandingNav` | erst «Anmelden», dann «Konto erstellen» | beide | beide |
| `LoadTimeline` | Zahlen untereinander | nebeneinander | nebeneinander |
