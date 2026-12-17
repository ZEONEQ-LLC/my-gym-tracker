# Komponenten

Quelle: `components/gt/`. Typen: `index.d.ts`. Beispiele für ganze Screens: `components/gt/screens.tsx`.

## Bedienen

### Button

Taste, die beim Drücken nachgibt. Eine Farbe, kein Schatten, keine Kante.

**Liefern:** den Text als Verb («Sichern», «Training eintragen»), `onClick` oder `href`. Mit `href` ist es ein Link, in Next.js über den `LinkContext`.

- `primary` gibt es einmal pro Screen, als Hauptaktion in `ActionBar` oder `Sheet`.
- `danger` ist voll in `ink`, mit Icon oder klarem Verb. Nur mit Rückfrage in einem `Sheet`, nie neben `primary`.
- `busy` sperrt die Taste, solange gespeichert wird. Der Text wechselt dann von «Sichern» zu «Sichert».
- `disabled` nur, wenn klar ist, was fehlt, zum Beispiel bei 0 Wiederholungen.

### IconButton

Runde Taste nur mit Icon, 48px gross. `label` ist Pflicht und wird vorgelesen.

- `fill` in Kopfzeilen, `quiet` in Zeilen, `accent` nur, wenn der Screen sonst keine Hauptaktion hat.

### TextField

Eingabefeld mit sichtbarer Beschriftung, Hinweis und Fehler.

**Liefern:** `label`, dazu die üblichen Input-Attribute. `error` ersetzt den Hinweis, sagt, wie es richtig geht, und setzt einen Rand in `accent`: Hier musst du ran.

- Für E-Mail und Passwort `type` und `autoComplete` setzen, damit Passkeys und Passwort-Manager greifen.
- Die Schrift im Feld ist 17px. Kleiner als 16px zoomt iOS beim Antippen hinein.
- Der Platzhalter ist ein Beispiel, nie die Beschriftung.

### Stepper

Ganze Zahlen mit Minus und Plus, für Zielvorgaben wie «3 Sätze, 10 Wdh». Halten zählt schneller.

**Liefern:** `label`, `value`, `onChange`, sinnvolle Grenzen.

- Nicht für das Gewicht in einer Satz-Zeile. Dort tippt man die Zahl oder nimmt `PinStack`.

### SegmentedControl

Umschalter zwischen zwei oder drei Ansichten derselben Übung, zum Beispiel Varianten.

**Liefern:** `options`, `value`, `onChange` und ein `label` für Screenreader.

- Höchstens drei Einträge mit kurzen Namen. Ab vier `ChoiceChips`.
- Der Wechsel lädt die Werte der Variante, Datum und Notiz bleiben stehen.

### ChoiceChips

Auswahl aus wenigen Wörtern. Das Loch links zeigt, ob der Pin steckt.

Für die Kategorie beim Anlegen einer Übung. Die Wörter sind die Kategorien des Nutzers, eine neue kommt über ein `TextField` dazu.

## Gerät und Gewicht

### SettingRail

Eine Einstellung am Gerät als Lochschiene: tippen, ziehen oder Pfeiltasten.

**Liefern:** `name` wie am Gerät angeschrieben, `positions` in der Reihenfolge am Gerät, `value`, `onChange`.

- Zahlen, Buchstaben und kurze Wörter («eng», «mittel», «breit»), drei bis zehn Stufen.
- Für freie Werte wie «5 – an Brust» ein `TextField`.
- Gespeichert wird der Text der Stufe, passend zu `settings: Record<string, string>`.
- Mit `onEdit` steht ein Stift neben dem Namen: umbenennen oder entfernen in einem `Sheet`.

### SettingsPlate

Einstellungen zum Ablesen am Gerät, gross genug für Armlänge. Steht im Detail einer Übung zuoberst, in `ScreenTop` ohne eigene Fläche und mit 44px grossen Werten.

**Liefern:** `settings` in der Reihenfolge, in der man am Gerät einstellt. Ohne Einträge zeigt die Komponente, wie man welche anlegt (`onEdit`).

- Reine Anzeige. Ändern läuft über `SettingRail`.
- Leere Werte erscheinen als Strich, sie werden nicht versteckt.

### PinStack

Gewicht am Gerät wählen wie in echt: Pin ziehen oder Platte antippen. Alles über dem Pin hebt sich und wird Aqua.

**Liefern:** `weights` mit den Platten des Geräts (`stackOf(5, 95, 5)`), `value`, `onChange`.

- In der App im `Sheet`, mit 18px hohen Platten. Auf der Landingpage 36 bis 50px, mit `rods`.
- Bedienbar mit Pfeiltasten, Bild auf und ab, Home und End. Screenreader hören «65 kg».
- Nur für Geräte mit Steckgewicht. Für Langhantel und Kurzhanteln genügen das Feld und die Schnellwerte in `SetRow`.
- Nur der Pin hält das Scrollen auf, nicht der ganze Stapel.

### LoadNumber

kg-Zahl, deren Schriftstärke und Breite dem Gewicht folgen. Das Merkmal dieses Systems.

**Liefern:** `kg` und `max`. `max` ist immer die eigene Bestleistung in dieser Übung. Zeigt eine Ansicht mehrere Trainings derselben Übung, ist `min` das leichteste gezeigte minus eine Platte.

- Nie mit dem Höchstgewicht einer Liste oder mit anderen Leuten vergleichen. 15 kg Bestleistung stehen so fett da wie 150.
- Nur für kg. Wiederholungen, Datum und Einstellungen haben eine feste Stärke.
- In kleinen Grössen ist die dünnste Stufe angehoben, damit sie lesbar bleibt. Die Zahl steht immer da, die Stärke ist eine Zugabe.

### PhotoSlot

Foto des Geräts oder ein gestrichelter Platz dafür. Mit `onPick` wird der Platz zur Taste und öffnet Kamera oder Mediathek.

In der Liste 56px breit und randlos am Plattenende, im Detail 64px. In der Liste nur, wenn es ein Foto gibt.

- Fotos erscheinen schwarz-weiss und kontrastreich. Das erledigt das Stylesheet, gespeichert bleibt das Original in Farbe. So passen Bilder aus jedem Gym zu den fünf Farben, und Rauschen oder Kunstlicht fallen weniger auf.
- Klein bleiben: Bis 64px genügt auch ein schwaches Bild. Grösser nur mit mindestens 1200px an der langen Seite.
- Keine Stockbilder als Füller.

### MachineFigure

Schemazeichnung eines Geräts, die sich mit den Einstellungen bewegt. Für die Landingpage und leere Zustände.

**Liefern:** `seat`, `back` und `load` (0 bis 1).

- Alles Verstellbare ist `accent`, gehobene Platten sind `stage`, Polster `ink`, der Rahmen `line`. Diese Zuordnung gilt auch für weitere Geräte-Zeichnungen.
- Kein Ersatz für das Foto des echten Geräts in der App.

## Training

### ExerciseCard

Übung als Platte im Stapel. Links öffnet sie das Gerät, rechts geht es direkt zum Eintragen.

**Liefern:** `name`, `when`, `state`, dazu `kg` und `max` (Bestleistung in dieser Übung), `settings`, dazu `href` und `logHref` oder `onOpen` und `onLog`.

- Platten liegen mit 3px Fuge aufeinander (`gt-list`), nie als einzelne Karten mit Abstand.
- Offen ist ein leeres Loch mit Plus, teilweise ein halber Ring mit «1/2». Erledigt steckt der Pin, und die ganze Platte ist Aqua: gehoben.
- Die ersten drei Einstellungen stehen auf der Platte. Oft muss man das Gerät gar nicht öffnen.
- Ein Foto erscheint nur, wenn es eines gibt, randlos am linken Ende der Platte. Einen Platzhalter gibt es in der Liste nicht.
- «Erledigt» gilt für heute und wird aus dem Verlauf berechnet, nie gespeichert. Die Platte bleibt antippbar, für einen weiteren Satz.

### SetRow

Ein Satz beim Eintragen: Wiederholungen mal Gewicht. Die aktive Zeile zeigt Schnellwerte.

**Liefern:** `index`, `reps` und `weight` als Text, `max` (Bestleistung), `onChange`. `onRemove` weglassen, wenn nur ein Satz da ist. Der Papierkorb erscheint nur im aktiven Satz, damit ihn niemand aus Versehen trifft.

- Immer vorausgefüllt mit dem letzten Training, sonst mit der Zielvorgabe.
- `step` ist der kleinste Sprung am Gerät, Standard 2.5 kg.
- `onPickWeight` öffnet `PinStack` im `Sheet`. Bei freien Gewichten weglassen.

### LastSession

Das letzte Training auf einen Blick: links die Sätze, rechts das höchste Gewicht in 64px.

Steht im Detail einer Übung direkt unter `SettingsPlate`, in `ScreenTop`. Damit sind Einstellungen und Gewicht ohne Scrollen abzulesen.

**Liefern:** `when` als Abstand («vor 5 Tagen»), `sets`, `max`. Gibt es noch kein Training, fehlt die Zeile.

### SessionEntry

Ein vergangenes Training mit Datum, Sätzen und Notiz. Antippen öffnet das Training.

**Liefern:** `day`, `month`, `title`, `sets`, `max`, dazu `href` oder `onOpen`. Im Verlauf einer Übung ist `title` der Abstand («vor 1 Woche»), unter «Alle Trainings» der Name der Übung.

## Verlauf

### StatRow

Kennzahl als Platte: links die Worte, rechts die Zahl, dahinter wahlweise ein `DeltaChip`.

Untereinander mit 3px Fuge, nie als Kacheln nebeneinander. Die wichtigste Zahl eines Screens steht nicht hier, sondern gross in `ScreenTop`.

### DeltaChip

Veränderung seit dem ersten Training. Pfeil und Wort tragen die Aussage, die Farbe steckt nur im runden Icon: mehr ist Aqua, weniger Schwarz.

Weniger Gewicht ist kein Fehler: `down` ist ein Pfeil nach unten, kein Warnzeichen, und der Text bleibt sachlich.

### ProgressBars

Höchstes Gewicht der letzten sechs Trainings. Jeder Balken ist ein Plattenstapel, eine Platte sind 5 kg.

**Liefern:** `bars` von alt nach neu, `plate` für Geräte mit anderen Stufen.

- Die Nulllinie liegt unten. Kleine Unterschiede zeigt die Schrift der Zahl darüber, nicht ein abgeschnittener Balken.
- Nur das neueste Training ist `accent`, die früheren sind `line`.

### WeekRhythm

Trainingstage der letzten acht Wochen. Jeder Tag ist ein Pin in einem Loch, die gestrichelte Linie ist das Wochenziel.

**Liefern:** `weeks` mit Kalenderwoche und Anzahl Tagen, `goal` aus dem Profil.

- Ein Tag ohne Training ist ein leeres Loch. Eine Woche ohne Training bleibt einfach leer. Kein Rot, kein Vorwurf.

## Rahmen

### AppShell

Rahmen der App: eine Spalte auf dem Handy, Seitenleiste ab 720px, Liste und Detail nebeneinander ab 1080px.

**Liefern:** `tab`, `onTab`, die Liste als Inhalt und `detail` für die rechte Spalte.

- Auf dem Handy öffnet ein Tipp auf die Karte den Detail-Screen als eigene Route, ab 1080px füllt er die rechte Spalte.

### TabBar

Hauptnavigation mit drei Zielen. Schwebt auf dem Handy über der Safe Area, ab 720px steht sie als Leiste links.

**Liefern:** `value` und `tabs`. Hat ein Tab ein `href`, ist er ein Link, sonst meldet `onChange` die Wahl. In `AppShell` entscheidet die Breite, `rail` erzwingt die Leiste.

- Drei bis vier Ziele, immer mit Wort.
- Auf geöffneten Screens (Detail, Eintragen) ist sie weg, dort steht `ActionBar`.

### ScreenTop

Kopffläche in Aqua über die ganze Breite, bis unter die Statusleiste. Trägt den Titel und das, was man zuerst liest.

**Liefern:** `title`, wahlweise `eyebrow` (Anrede oder Kategorie), eine `action` und Inhalt. `joined`, wenn ein `ScreenHeader` darüber steht.

- Übungen: Anrede und Suche. Gerät: Name und `SettingsPlate`. Verlauf: die grösste Steigerung. Hat nichts zugenommen, steht dort die Anzahl Trainings.
- In Tag und Nacht gleich. Darauf steht nur Schwarz, Felder sind weiss.
- Kein Orange auf dieser Fläche. Der Griff liegt unten.

### ScreenHeader

Kopfzeile eines geöffneten Screens in Aqua, klebt oben. Zurück links, Titel in der Mitte, höchstens eine Aktion rechts.

**Liefern:** `onBack`. Geht beim Zurückgehen etwas verloren, heisst `backLabel` «Abbrechen». Reserviert die Safe Area oben selbst.

- `reveal`: Der Titel erscheint erst, wenn der grosse Titel darunter weggescrollt ist. So weiss man im Detail immer, an welchem Gerät man steht.
- Beim Eintragen steht das Datum in der Unterzeile («Beinpresse, heute») und hinter dem Kalender rechts. Es ist fast immer heute und braucht kein eigenes Feld.

### ActionBar

Hält die Hauptaktion am unteren Rand, in Reichweite des Daumens und über der Safe Area.

**Liefern:** genau einen `Button` mit `block` und `size="lg"`. Nie zusammen mit `TabBar`.

### Sheet

Sheet von unten für eine kurze Entscheidung oder eine Auswahl. Ab 720px steht es als Dialog in der Mitte.

**Liefern:** `open`, `title`, `onClose`, Inhalt und `actions`. `aside` zeigt neben dem Titel den gewählten Wert, zum Beispiel das Gewicht am Stapel. Escape, das Kreuz und der abgedunkelte Grund schliessen. Der Fokus bleibt im Sheet und geht danach zurück.

- Der Titel ist die Frage, die Knöpfe sind die Antworten («Behalten», «Löschen»), nicht «Ja» und «Nein».
- Nie zwei Sheets übereinander.
- Es liegt direkt am `body`, damit es auf jedem iPhone am Bildschirmrand sitzt. Nur im Telefonrahmen der Landingpage bleibt es an Ort.

### Notice

Meldung im Fluss des Screens: Hinweis, Erfolg oder Fehler, immer mit Icon und Titel. Alle stehen auf `surface`, die Farbe steckt nur im runden Icon; ein Fehler hat zusätzlich einen Rand in `ink`.

**Liefern:** `kind`, `title`, dazu den Text und bei Fehlern eine `action`, die weiterhilft.

- Ein Fehler sagt, was passiert ist und ob etwas verloren ging. Er entschuldigt sich nicht.
- «Sichern» wird zu «Training gesichert». Gleiche Wörter von Anfang bis Ende.

### EmptyState

Leerer Screen mit einem nächsten Schritt.

**Liefern:** `title`, einen Satz und meist eine `action`. Bei einer Suche ohne Treffer keine `action`, sondern der gesuchte Text im Satz.

## WebApp und Marke

### InstallPrompt

Zeigt nach der ersten Anmeldung, wie die App auf den Homescreen kommt.

**Liefern:** `platform`, `onClose`, auf Android `onInstall` mit dem gemerkten `beforeinstallprompt`.

- Erst zeigen, wenn die erste Übung angelegt ist. Vorher gibt es nichts, was man behalten möchte.
- Nie zeigen, wenn die App schon im Vollbild läuft (`display-mode: standalone`).
- Nach «Später» 14 Tage Ruhe.
- iOS kennt keinen Installations-Knopf. Darum stehen dort die zwei Handgriffe.

### AppIcon

Das Hantel-Zeichen der bestehenden App in den Farben des Systems: Aqua, Schwarz, Orange.

In Tag und Nacht gleich. Dateien für Manifest und iOS liegen unter Assets, Gruppe «App-Icon».

### Wordmark

Der Name in Anybody, mit oder ohne App-Icon. Es gibt kein gezeichnetes Logo.

Immer «Gym Tracker», zwei Wörter, nie in Grossbuchstaben.

### Icon

Volles Icon in der Farbe des Textes daneben. 24px Raster, kantige Enden, gebaut aus Platten, Löchern und Pins.

**Liefern:** `name`, dazu `title`, wenn das Icon allein eine Bedeutung trägt.

- Neben Text 20px, allein in einer Taste 22 bis 24px, in einem Chip 16px.
- 23 Icons sind für dieses System gezeichnet. Nur `passkey`, `teilen`, `homescreen`, `installieren` und `menue` sind Striche aus Lucide, weil iOS und Android sie selbst so zeigen und man sie dort wiederfinden muss.
- Neue Icons: volle Flächen, Stege mindestens 3 Einheiten breit, Aussparungen statt Linien.

### PhoneFrame

Telefonrahmen für Landingpage und Doku. Der Inhalt läuft in 390px Breite und wird als Ganzes skaliert.

**Liefern:** `width`, `height` (bei 390px Breite) und echte Komponenten als Inhalt, keine Screenshots. Als reine Abbildung mit `label`.

## Landingpage

### LandingPage

Die ganze Landingpage mit allen Effekten, zum Scrollen. Oben lässt sich zwischen Handy, Tablet und Desktop wechseln.

Reihenfolge: `LandingNav`, `HeroStage`, `LiftScroll`, `SetupLab`, `LoadTimeline`, `PaperOrigin`, `HomescreenDrop`, `SignUpQuestions`, `CtaStage`, `LandingFooter`. Die App ist damit gleich nach dem Hero zu sehen. Die Gründe wechseln bewusst: Aqua, Schwarz, Nebel, Aqua, Schwarz, Nebel, Schwarz, Aqua. Orange ist nur der Pin und der Knopf. Die Seite folgt deshalb nicht dem System-Theme.

**Liefern:** `signupHref` (eigene Seite `/registrieren`, siehe «Umsetzung»), `loginHref`, `owner` für die Fusszeile und `photos` mit Gerätefotos nach Übung (`{ beinpresse: '…' }`).

- Alle Knöpfe heissen «Konto erstellen», gleich wie der Knopf im Formular.
- Keine erfundenen Nutzerzahlen, Bewertungen oder Logos. Die Seite zeigt das Produkt.
- Wer Abschnitte weglässt, behält `HeroStage` und `SetupLab`: Dort steht, was die App von einer Notiz im Handy unterscheidet.

### LandingNav

Kopfzeile der Landingpage, klebt oben. Sie ist der Querträger des Geräts: schwarz, eckig, über die ganze Breite. Im Hero hängen die Stangen des Stapels daran.

Name links, «Anmelden» und «Konto erstellen» rechts. Auf dem Handy steht zuerst nur «Anmelden». «Konto erstellen» kommt, sobald der Knopf im Hero weggescrollt ist. So gibt es nie zwei gleiche Knöpfe im Bild.

### HeroStage

Erster Eindruck: die Einstellungen, die man sonst vergisst, als Schlagzeile. Daneben ein Gewichtsstapel zum Ziehen.

**Ablauf:** Der Pin läuft auf 45, der Stapel hebt, setzt mit Magnesia-Staub ab und hebt wieder. Danach ist Ruhe, bis jemand am Pin zieht. Die Zahl in der Schlagzeile folgt mit Wert und Schriftstärke.

- Auf dem Handy beginnt der Stapel bei 25 kg, damit der Pin im ersten Bild liegt.
- Eine Maus neigt den Stapel um höchstens 5 Grad, ein Finger nicht.
- Bei reduzierter Bewegung steht alles am Endzustand. Ziehen geht weiterhin.
- Die Schlagzeile bleibt bei drei kurzen Zeilen aus echten Werten. Der Name des Geräts steht klein darüber, sonst versteht niemand «Sitz 3».
- 45 kg ist bewusst ein alltägliches Gewicht. Wer zum ersten Mal trainiert, soll sich darin wiederfinden.
- Unter dem Knopf steht «Kostenlos.» und was es zum Anfangen braucht. Nie «für immer» oder «ohne Haken»: Zugesagt ist, was heute gilt.

### LiftScroll

Scrollen hebt den Stapel, Platte um Platte. Das Telefon wechselt dazu durch drei Screens: öffnen, eintragen, erledigt.

Der Abschnitt ist 3 Bildschirme hoch, auf dem Handy 2.6, der Inhalt klebt. Das Telefon passt seine Höhe an, damit der orange Knopf immer zu sehen ist. Die Reihenfolge ist echt, darum eine nummerierte Liste im Markup. Der Abschnitt ist das Ziel von «So funktionierts».

- Der Text steht frei auf Schwarz, die Platten gehören zum Telefon: ab 720px rechts, auf dem Handy darunter und ohne Zahlen.
- Bei reduzierter Bewegung steht der Stapel still, die Schritte wechseln weiter.

### SetupLab

Das Gerät zum Ausprobieren: Wer an der Schiene zieht, bewegt Sitz und Lehne in der Zeichnung.

Brustpresse und Schulterpresse behalten eigene Werte. So sieht man die Varianten, statt davon zu lesen. Der Text sagt ausdrücklich, dass man ziehen kann.

### LoadTimeline

Vier Trainings als vier Zahlen, die beim Scrollen an Gewicht zulegen, Schwarz auf Aqua.

Die Werte sind das Beispiel Beinpresse: 35, 40, 40 und 45 kg. Einmal bleibt das Gewicht gleich, weil das dazugehört. Der Text erklärt den Verlauf, nicht die Schrift. Die Schriftstärke rechnet gleich wie in `ProgressBars`: Die Seite zeigt nichts, was die App nicht zeigt.

### PaperOrigin

Woher die App kommt: ein Trainingsblatt aus Papier. Sobald es im Bild ist, trennt es sich an der Perforation. Oben werden die Einstellungen Aqua, unten bekommen die kg-Zahlen ihr Gewicht, und es sieht aus wie die App.

- Spielt einmal. Bei reduzierter Bewegung steht sofort das Ergebnis.
- Gelocht wie ein echtes Blatt: Das Loch ist dasselbe Motiv wie an den Platten.
- Der Text sagt nur, was belegt ist. Er nennt kein Zentrum und deutet nicht an, dass jemand in Behandlung war oder Fachleute die App empfehlen.
- Die Werte sind Beispiele und stimmen mit `ScreenDetail` und `LoadTimeline` überein. Das steht auch darunter.

### HomescreenDrop

Das App-Icon fällt auf den Homescreen und federt ein. Daneben stehen die Handgriffe für iPhone und Android, mit den Namen aus dem jeweiligen Menü.

Spielt einmal, wenn der Abschnitt zur Hälfte sichtbar ist, und nochmals beim Wechsel des Geräts. Die übrigen Kacheln sind leer, keine Icons anderer Apps. Der Homescreen ist weiss, damit das Icon in Aqua auffällt.

### SignUpQuestions

Antworten für alle, die vor dem Konto noch zögern: zuerst der Preis, dann «passt das zu mir?», zuletzt die Daten. Platten auf Schwarz, alle Antworten offen.

**Liefern:** `items` mit `q` und `a`, höchstens fünf.

- Kein Aufklappen: Kurze Antworten liest man schneller, als man sie öffnet.
- Jede Antwort ist im Code oder in der Datenschutzerklärung belegt. Kommt ein Analyse-Tool dazu, muss die Antwort zu den Daten mit.
- Nichts versprechen, was die App nicht hat: kein Offline, kein Export, kein Serverstandort Schweiz.

### CtaStage

Schluss der Landingpage mit einer Schlagzeile, einem Satz und einem Knopf. Die Platten darunter tragen die Schlagzeile vom Anfang: Sitz 3, Lehne 4, 45 kg. Sobald der Abschnitt da ist, steckt der Pin und sie heben sich.

### LandingFooter

Fusszeile mit Anmelden, Datenschutz und Impressum. `owner` zeigt die Betreiberin, aus `legalOperator()` wie im Impressum. Mehr steht nicht darin, bis es mehr Seiten gibt.

### LandingScope

Hülle um alle Landingpage-Abschnitte. Sie liefert die Container-Breite für das Layout und `--screen` für klebende Abschnitte.

Jeder Abschnitt aus dieser Gruppe braucht sie genau einmal als Vorfahre. Überschriften darin tragen die Klasse `gt-h2`.

### ChalkDust

Magnesia-Staub auf einer Leinwand über dem Abschnitt. `burst(x, y, stärke)` stösst ihn aus.

**Liefern:** einen Elternteil mit `position: relative` und einen `ref`.

- Staub steht nur für «abgesetzt»: wenn der Stapel aufliegt. Nicht für Klicks, nicht als Dauerregen.
- Nur auf `stage` und Schwarz, auf Nebel und Weiss sieht man ihn nicht.
- Ohne Staub zeichnet die Leinwand nichts. Bei reduzierter Bewegung bleibt sie leer.
