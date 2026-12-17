Gym Tracker merkt sich, was man im Gym vergisst: auf welcher Stufe der Sitz war, welcher Hebel, wie viele Kilo. Das System nimmt seine Form vom Gewichtsstapel. Platten, Löcher und ein Pin, der zeigt, wo man gerade ist.

Drei Regeln tragen alles:

1. **Der Pin ist orange.** An echten Geräten ist alles Verstellbare in einer Signalfarbe. Hier ist `accent` die Stelle, die man anpackt oder die gesetzt ist. Sonst nichts.
2. **Gewicht hat Gewicht.** Eine kg-Zahl wird fetter und breiter, je näher sie an der eigenen Bestleistung in dieser Übung liegt. Nie im Vergleich mit anderen Übungen oder Leuten.
3. **Griffiges ist rund, Getragenes ist eckig.** Knöpfe, Pins und Tabs haben `radius-grip`, alles andere `radius-plate`.

## Stimme

Kurz, direkt, per Du. Wie eine Person, die neben dir trainiert und nicht stört. Schweizer Rechtschreibung mit «ss» und « », das Kilo mit Dezimalpunkt: 42.5 kg. Übliche englische Wörter bleiben englisch (Homescreen, Login, Passkey).

- Knöpfe sind Verben und behalten ihr Wort: «Sichern» wird zu «Training gesichert».
- Echte Werte statt Versprechen: «Sitz 3. Lehne 4. 45 kg.», nicht «Erreiche deine Ziele».
- Keine Werbeformeln: kein «Nie mehr …», kein «Je … desto …», keine Paare aus zwei Kurzsätzen («Einmal einstellen. Dann nur noch …»), keine Verneinung mit Auflösung («Kein Store. Sondern …»).
- Beispielgewichte sind alltäglich, 15 bis 45 kg, und bleiben auch einmal gleich.
- Beispielnamen passen zu allen: Kim.
- Kein Antreiben und kein Vorwurf. «Wochen in Serie» steht klein im Verlauf, nie gross im Kopf. Eine Woche ohne Training bleibt leer, ohne Kommentar.
- Ein Fehler sagt, was passiert ist und was mit den Eingaben ist: «Keine Verbindung. Deine Eingaben bleiben stehen.»
- Keine Emojis, keine Ausrufezeichen, keine Wörter in Grossbuchstaben.

## Farbe

Fünf Farben, dazu Schwarz und Weiss. Es gibt keine Zwischentöne, keine Tönungen und keine Verläufe.

| Farbe | Wert | Aufgabe |
| --- | --- | --- |
| **Orange** | `#f55300` | Der Pin: anpacken oder gesetzt (`accent`) |
| **Aqua** | `#85ced1` | Gehoben und geschafft: Kopffläche, erledigte Übung, Platten über dem Pin, Erfolg, Landingpage, App-Icon (`stage`) |
| **Nebel** | `#f0f2f2` | Grund am Tag, Zweittext in der Nacht |
| **Grau** | `#676d6d` | Zweittext am Tag, Ränder, frühere Werte (`line`) |
| **Kohle** | `#1e2121` | Karten in der Nacht |

Zwei Themes: **Tag** ist Nebel mit weissen Karten, **Nacht** ist Schwarz mit Karten in Kohle. Orange, Aqua und Grau bleiben gleich. Setz `data-theme="light"` oder `data-theme="dark"` auf `html`. Das Attribut gilt auch für einen einzelnen Abschnitt.

- Grund ist `app`, Karten und Felder sind `surface`, Text ist `ink`, Zweittext `ink-2`. In der Nacht trennen Grösse und Stärke den Zweittext, nicht die Farbe.
- Keine blassen Tönungen. Was man antippt oder ausfüllt, hat auf `surface` einen Rand in `line` (Zahlenfelder, Schnellwerte, Plus und Minus) und auf `app` die Fläche `surface`. `app` auf `surface` ist nur Vertiefung: die Schiene, der Umschalter, das Loch.
- Auf Aqua sind Ränder `ink`, weil Grau dort keine 3:1 hält.
- Auf `accent` und `stage` steht immer `on-accent`, also Schwarz. Orange und Aqua sind Flächen, nie Textfarben.
- Jeder Screen beginnt mit einer Kopffläche in Aqua, in Tag und Nacht gleich. So hängt die Nacht nicht an Schwarz und Orange allein, und die Statusleiste geht nahtlos in die App über.
- Pro Screen gibt es einen orangen Knopf. Daneben sind nur gesetzte Positionen orange: der Pin auf der Schiene, das Häkchen, der aktive Tab, der neueste Balken.
- Auswahl und Löschen sind invertiert: `ink` als Fläche, `app` als Text.
- Rot und Grün gibt es nicht. Erfolg und Steigerung sind Aqua, Fehler und Rückgang Schwarz, beide immer mit Icon und Wort. Ein Feld mit Fehler hat einen orangen Rand, weil man dort etwas tun muss.
- Nichts ist nach Geschlecht eingefärbt: kein Rosa-Blau-Schema, keine getrennten Farbwelten. Auch neue Zeichnungen und Bilder halten sich an die fünf Farben.

## Schrift

**Anybody** für Titel und Zahlen, **Hanken Grotesk** für alles, was man liest. Beide sind variabel und liegen unter `fonts/`.

- Ein Screen hat einen `screen-title`. Karten und Sheets haben `title`, Knöpfe und Felder `label`, Fliesstext `text`, Metadaten `caption`. Nichts ist kleiner als `micro` (14px).
- Plakatgrössen (`display-md` bis `display-2xl`) gibt es nur auf der Landingpage, mit Breite 108 und Stärke 800.
- kg-Werte laufen immer über `LoadNumber`. `max` ist die eigene Bestleistung in dieser Übung, überall gleich gerechnet: Liste, Balken und Landingpage.
- Wiederholungen, Einstellungen und Kennzahlen haben eine feste Stärke (`num-md`, `num-lg`).
- Anybody sitzt 0.06em über der Zeilenmitte. In Platten und neben Icons gleicht das Stylesheet das aus.

## Form

- Drei Radien: `radius-grip` für alles zum Anpacken, `radius-plate` für Zeilen, Karten, Felder und Fotos, `radius-sheet` für Sheets.
- Listen sind **Stapel**: Platten mit 3px Fuge, die Zahl rechts, das Loch am Rand. Keine einzelnen Karten mit Abstand, keine Kacheln nebeneinander.
- Das Grundmotiv ist **Loch und Pin**: Ein Ring in `line` ist offen, eine orange Scheibe ist gesetzt. Der Pin zum Ziehen hat einen schwarzen Ring von 3px und ein schwarzes Loch, ohne Zähne. Es zeigt erledigte Übungen, Positionen, Trainingstage und Auswahl.
- Schatten heisst «schwebt»: `shadow-float` für Tab-Leiste und Sheet. Karten haben keinen Schatten, nur eine andere Fläche.
- Knöpfe sind flach und geben beim Drücken nach. Keine Kanten, keine Verläufe.

## Bewegung

Drei Bewegungen, so wie am Gerät:

- **Einrasten** mit `dur-snap` und `ease-snap`: Pin, Umschalter, Tab. Schiesst kurz über das Ziel. Auf Android klickt es dazu in der Hand.
- **Heben** mit `dur-lift` und `ease-lift`: Platten und alles, was hereinkommt.
- **Absetzen** mit `ease-drop`: Platten fallen schneller, als sie steigen.

Bewegung antwortet auf eine Handlung: ziehen, tippen, scrollen. Von allein bewegt sich nur der Auftritt des Heros, einmal. Bei reduzierter Bewegung steht alles sofort am Ziel, und jede Funktion bleibt bedienbar.

## Fläche und Breite

- Seitenrand in der App ist `space-5`, Platten haben 3px Fuge, Abschnitte `space-6`.
- Trefferflächen sind mindestens `touch-min` (48px), Felder und Hauptknopf `control-h` (56px).
- Komponenten reagieren auf ihren Container, nicht auf das Fenster. Unter `bp-tablet` eine Spalte, ab `bp-tablet` Seitenleiste und zwei Spalten, ab `bp-desktop` Liste und Detail nebeneinander.
- Die Hauptaktion liegt unten, in Reichweite des Daumens. Oben steht nur, was man selten braucht.

## Icons und Bilder

- 23 eigene Icons: volle Flächen, kantige Enden, gebaut aus Platten, Löchern und Pins. Fünf Symbole von iOS und Android bleiben in der bekannten Strichform, damit man sie im System wiederfindet.
- Ein gezeichnetes Logo gibt es nicht. Der Name steht in Anybody, daneben das App-Icon.
- Fotos machen die Leute selbst: ihr Gerät, in ihrem Gym. Ohne Foto steht im Detail `PhotoSlot` mit gestricheltem Rand, in der Liste nichts. Keine Stockbilder mit Personen.
- Gerätefotos erscheinen **schwarz-weiss**, gespeichert bleibt die Farbe. So bleibt es bei fünf Farben, und auch schwache Bilder sehen gewollt aus.
- Zeichnungen von Geräten folgen `MachineFigure`: Rahmen `line`, Polster `ink`, gehobene Platten `stage`, Verstellbares `accent`.

## Zugänglichkeit

- Text hält 4.5:1 auf allen genannten Gründen, in beiden Themes. Ränder von Bedienelementen und Icons halten 3:1.
- Der Fokusring ist 3px in `ink` mit 2px Abstand.
- Stapel und Schienen sind Slider mit Pfeiltasten. Screenreader hören den Wert mit Einheit: «65 kg».
- Zoomen bleibt erlaubt.
