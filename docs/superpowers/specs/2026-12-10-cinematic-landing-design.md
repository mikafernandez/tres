# TRES – Cinematic Landing Page (Design)

Stand: 10.12.2026. Mika hat die Richtung vorgegeben und die Detailentscheidungen an Claude übergeben („mach wie du denkst“). Was als **Claude-Entscheidung** markiert ist, kann Mika jederzeit kippen.

## Absicht

TRES soll nicht mehr wie ein Datenblatt zur Patentanmeldung wirken, sondern wie ein junges Startup mit einem Produkt, das man sofort haben will. Die Seite ist der erste Eindruck für drei Gruppen:

- **Kunden:** Sie sollen nach zwei Bildschirmen „will ich“ denken und sich auf die Liste setzen.
- **Partner** (Spirituosenhersteller, Abfüller, Bars, Festivals): Sie sollen verstehen, dass TRES in bestehende Abfülllinien und Kartons passt.
- **Investoren:** Sie sollen ein schützbares, durchdachtes Produkt sehen.

Den Ton gab Mika vor: **ausgewogen**. Er soll weder Luxus-Mezcal noch Ballermann sein. Die Geschichte erzählen drei Situationen, in denen TRES glänzt: unterwegs mit Freunden (spontan im Späti oder Supermarkt, nichts dabei, aber Bock auf Tequila), an der Bar im Club (es muss schnell gehen) und auf dem Festival. Das soll **filmartig** wirken, mit Bildern, durch die man hindurchscrollt. Im Mittelpunkt steht ein **echtes 3D-Modell** der Flasche (WebGL). Mit viel Animation und Wow-Effekt, aber gut benutzbar.

## Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
1. Einen Wow-Moment im ersten Viewport erzeugen: eine glaubwürdige Glasflasche mit Tequila in Echtzeit-3D, die man drehen kann.
2. Eine Story erzählen, die man in 60 Sekunden durchscrollt: Situation → Lösung → so funktioniert's → Sorten → Business → Liste.
3. Zwei Abschlüsse anbieten: „Auf die Liste“ (Kunden) und „Mit uns reden“ (Partner/Investoren).
4. Die Technik bleibt kompakt erhalten (Aufbau, Daten, Patent), aber als Beleg und nicht als Hauptinhalt.

**Nicht-Ziele**
- Shop/Checkout, CMS, Mehrsprachigkeit
- Echte Videoproduktion. **Update:** Mika hat kurze KI-Clips freigegeben (Runway Gen-4 Turbo aus den Standbildern, 5 s, stumm, je 757 Credits). Sie laufen als Loop-Hintergrund der Film-Szenen, das Standbild bleibt Poster und Fallback.
- Anschluss der Warteliste an einen echten Dienst. Die Route bleibt wie sie ist, der Hinweis im README bleibt stehen.
- Altersabfrage als blockierendes Modal (siehe offene Punkte)

**Anti-Ziele** (die Seite ist gescheitert, wenn …)
- … sie wie eine generische KI-Landingpage aussieht (lila Verläufe, Glas-Karten, Icon-Karten-Raster, Eyebrow-Kicker über jeder Headline, Fade-up auf jedem Absatz).
- … sie auf einem Mittelklasse-Handy ruckelt oder der Hero erst nach Sekunden erscheint.
- … Inhalte ohne JavaScript oder mit `prefers-reduced-motion` unsichtbar bleiben.
- … das 3D-Modell billig aussieht (Plastikglas, kein Licht, falsche Proportionen).

## Rahmenbedingungen

- Stack bleibt: Next.js 16.3 (App Router, Turbopack), React 19.2, Tailwind v4, GSAP 3.15 + ScrollTrigger, Lenis. **Neu:** `three` 0.187, `@react-three/fiber` 9.8, `@react-three/drei` 10.7. R3F 9 verlangt React < 19.4, das passt.
- `AGENTS.md`: Next 16 hat Breaking Changes, deshalb vor dem Code die Doku in `node_modules/next/dist/docs/` lesen.
- Deployment: Vercel baut bei jedem Push auf `main` automatisch Production. **Deshalb wird nicht gepusht**, bis Mika es freigibt.
- Alle Maße stammen aus der Patentanmeldung (`src/lib/bottle.ts`, `MM`): Ø 30 mm, Behälter 55 mm, Verschluss 16,5 mm (gesamt 71,5 mm), Bodeneinzug 15,5 mm tief, lichte Weite 23 mm, 7° Wandneigung, Füllhöhe 40 mm.
- Bilder entstehen mit dem Skill `gemini-image` (Google-Login, keine Kosten pro Bild). Video über ElevenLabs würde Credits kosten und wird ohne Mikas Zustimmung nicht gemacht.

## Ansätze

| | Ansatz | Trade-off |
|---|---|---|
| A | **Ein fixer WebGL-Canvas über der Seite (transparent, ohne Pointer-Events), eine `View` pro 3D-Sektion** (Muster aus dem Fizzi-Kurs von Prismic: `View.Port` und GSAP tweent Refs) | Ein einziger WebGL-Kontext und flüssige Übergänge, das 3D-Modell bleibt ein React-Bauteil. Die Szenen müssen sich ein Render-Budget teilen. |
| B | Vorgerenderte Bildsequenz (Blender → 120 WebP-Frames auf Canvas, wie bei MORE Nutrition) | Sehr flüssig und günstig auf Mobilgeräten, aber ohne Blender-Rendering nicht machbar, und Drehen per Maus geht nur in festen Schritten. |
| C | Ein Canvas pro Sektion | Einfach, aber mehrere WebGL-Kontexte. Auf iOS ist die Zahl begrenzt, und es kostet viel Speicher. |

**Gewählt: A** (Mika wollte „echtes WebGL-Modell“). B fällt mangels Renderings weg, C wegen der Kontext-Grenzen. Fallback ohne WebGL ist die vorhandene Canvas-2D-Zeichnung aus `lib/bottle.ts`, die damit eine neue Aufgabe bekommt, statt gelöscht zu werden.

## Gestaltung

### Richtung (Claude-Entscheidung, gestützt auf ui-ux-pro-max und impeccable)

**„Nachtfilm“.** Die Grundstimmung ist dunkel (die Situationen spielen abends oder nachts), und jedes Kapitel bekommt eine eigene Farbstimmung wie in einem Film. Farbstrategie „Committed“: dunkle Basis, wenige starke Akzente, und ein heller Kontrastblock für den Business-Teil, damit Partner und Investoren einen spürbaren Tonwechsel erleben.

### Farben (OKLCH-nah, als Tokens in `globals.css`)

| Token | Wert | Rolle |
|---|---|---|
| `night` | `#0c110e` | Grundfläche, Agaven-Schwarz |
| `night-2` | `#151d18` | Flächen, Formularfelder |
| `salt` | `#f3f0e7` | Text auf dunkel |
| `salt-2` | `#b9bdb3` | Sekundärtext (Kontrast ≥ 4,5:1 auf `night`) |
| `tequila` | `#e0a43c` | Hauptakzent, CTA |
| `lime` | `#c8dd4c` | Zweitakzent, Fokus, Auswahl |
| `limestone` | `#e8e4d8` | heller Business-Block |
| `ink` | `#141a16` | Text auf hell |
| Szenen-Grades | Späti `#59e0c0` (Neon/Kühlschranklicht), Club `#ff3b6b`, Festival `#ff9a3c` | nur als Licht, Tönung und Caption-Farbe pro Kapitel |

### Schrift

**Archivo variabel** (bereits im Projekt geladen, mit Breitenachse) trägt alles:
- Display: `wdth 125`, `wght 850`, Tracking −0,03 em, maximal `clamp(3rem, 9vw, 7.5rem)`; Statement-Zeilen in Versalien
- Text: `wdth 100`, `wght 400`, 17–19 px, 65–70 Zeichen
- Captions/Timecodes: `wdth 70`, `wght 600`, Versalien, Tabellenziffern (statt Mono-„Tech-Kostüm“)

Newsreader fliegt raus (steht auf impeccables Liste der Standard-Schriften).

## Seitenaufbau

| # | Sektion | Inhalt | Bewegung |
|---|---|---|---|
| 0 | **Navigation** | Wortmarke links, rechts „Für Partner“ (Text-Link) und „Auf die Liste“ (Button). Darüber ein dünner Fortschrittsbalken in `tequila`. | Bleibt stehen, beim Runterscrollen leicht abgedunkelt; keine Hover-Gimmicks. |
| 1 | **Hero** | Vollbild. Im 3D-Raum hinter der Flasche steht riesig das Wort TRES, die Flasche bricht es sichtbar. Headline „Salz. Tequila. Limette.“ / „Alles in einer Flasche.“, ein Satz darunter, zwei CTAs. Hinweis „Ziehen zum Drehen“. | **Der eine inszenierte Moment:** Beim Laden steigt die Flasche auf, Licht streicht über das Glas, die Headline baut sich zeilenweise auf (900 ms, einmalig). Danach dreht sie sich langsam im Leerlauf; ziehen dreht sie mit Trägheit (Spring), Pfeiltasten in 15°-Schritten. |
| 2 | **Film: Drei Situationen** | Gepinnt, ca. 400 vh. Drei Vollbild-Szenen mit Letterbox-Balken, Timecode-Caption und je einer Zeile Story:<br>• **FR 23:47 · Späti** – „Bock auf Tequila. Kein Salz, keine Limette, kein Glas. Brauchst du auch nicht.“<br>• **SA 01:32 · Club** – „Zwölf Leute an der Bar, ein Barkeeper. Drei Sekunden pro Shot.“<br>• **SA 18:10 · Festival** – „Kein Tisch. Kein Messer. Keine Zitrone im Rucksack.“<br>Schlussbild: Salzstreuer, Glas und Limette (Linien-Icons) fallen zu einer Flasche zusammen: „Drei Dinge. Eine Flasche.“ | Scroll-Scrub: langsamer Ken-Burns-Zoom pro Bild, Szenenwechsel als Clip-Path-Wischblende in der Szenenfarbe, Captions tippen sich ein (Timecode zählt mit), Filmkorn-Overlay (CSS, statisch und günstig). Letterbox-Balken fahren beim Eintritt ins Kapitel herein. |
| 3 | **Aufbau (Explosionsansicht)** | Gepinnt, ca. 300 vh. Die 3D-Flasche zerlegt sich entlang der Achse: Klappe, Deckel mit Salzkörnern, Trennwand, Behälter mit Tequila, Bodenkammer mit Limettensaft, Siegelfolie. Zu jedem Teil eine Beschriftung mit Linie und eine Kurzerklärung an der Seite (5 Stationen aus `sequence.stops`, gekürzt). | Scrub, die Kamera kreist dabei etwa 40°. Beschriftungen blenden je Station ein und aus. |
| 4 | **Ritual** | Gepinnt/sticky, ca. 250 vh. Drei Schritte, „Salzen. Trinken. Limette.“; die 3D-Flasche spielt jeden Schritt vor (Klappe auf + Salz rieselt / Deckel ab / Folie ab, Flasche gekippt). | Scrub zwischen drei Posen; Salz als Partikel. |
| 5 | **Sorten** | Blanco, Chili, Sangrita, Cristal. Ein Umschalter (Tabs); die 3D-Flasche wechselt Flüssigkeits- und Bodenfarbe, der Hintergrund bekommt eine eigene Farbwelt, dazu Name, Füllung oben/unten und eine Zeile. | Tab-Indikator per Clip-Path (Emil-Technik), Farbübergang 450 ms, Flasche dreht sich beim Wechsel einmal halb. Tastatur: Pfeiltasten, ohne Verzögerung. |
| 6 | **Business („Gebaut für die Linie“)** | Heller `limestone`-Block. Vier große typografische Aussagen statt Kennzahl-Karten: „+1,3 g Polypropylen. Das ist der ganze Aufpreis.“ · „Die Abfülllinie füllt weiter nur Tequila.“ · „Gleiche Kontur, gleicher Karton.“ · „Zum Patent angemeldet. B65D 51/28.“ Darunter aufklappbar „Alle Daten“ (Datenblatt + Patentangaben + Anspruch). CTA „Mit uns reden“. | Schlicht: der Farbwechsel dunkel→hell beim Hineinscrollen ist die Bewegung. |
| 7 | **Rückfragen** | 5 FAQ als `<details>`, gekürzt. | Höhe per `interpolate-size`, 250 ms. |
| 8 | **Abschluss** | Zweigeteilt: links „Erste Charge“ mit Formular (bestehende `/api/waitlist`), rechts „Partner & Investoren“ mit Mail-Link (Adresse in `product.ts`, vorerst Platzhalter). | Formular: Button drückt sich (scale .97), Erfolgsmeldung blendet mit Blur über. |
| 9 | **Footer** | Konzept-Hinweis, „Alkohol erst ab 18“, Impressum, Datenschutz, Kontakt. | – |

Die alte Maßlinie (`Spine`), die Schnittzeichnungen von Deckel und Boden, `Reduction` und die generischen `Reveal`-Fades entfallen. Ihre Inhalte gehen gekürzt in Explosionsansicht, Business und FAQ ein.

## 3D-Modell

- **Geometrie, prozedural aus `MM`:** Behälter als `LatheGeometry` mit Außen- und Innenkontur (0,4 mm Wand, für die Lesbarkeit optisch auf ca. 0,8 mm angehoben) und eingezogenem Kegelstumpf-Boden. Tequila als inneres Lathe-Volumen bis zur Füllhöhe. Limettensaft als Kegelstumpf im Bodeneinzug. Siegelfolie als Scheibe mit Lasche. Deckel als Zylinder mit Riffelung (Normal-Map oder verschobene Vertices), Stirnwand mit 4 Öffnungen, Klappe am Scharnier (Rotationsgruppe). Salz als `InstancedMesh` (~250 Körner) in der Kammer. Etikettband als offener Zylinder mit CanvasTexture „TRES“.
- **Material:** Glas mit `MeshTransmissionMaterial` (Desktop: `samples 6`, `resolution 1024`, `thickness`, `chromaticAberration 0.04`, `backside`). Flüssigkeiten mit `MeshPhysicalMaterial` (`transmission ~0.6`, Farbe, `attenuationColor`). Licht: `<Environment>` nur mit `<Lightformer>`-Streifen (keine HDR-Datei aus dem Netz), dazu Kontaktschatten.
- **Ein Bauteil `Bottle`** mit Props: `explode`, `lidOpen`, `capOff`, `foilPeel`, `tilt`, `edition`. Alle Sektionen nutzen dasselbe Bauteil.
- **Leistung:** `dpr [1, 1.75]`, `PerformanceMonitor` senkt die Auflösung bei Last. Auf Touch-Geräten bzw. schwachen GPUs nimmt das Glas `MeshPhysicalMaterial` mit `transmission` statt MTM. Views außerhalb des Bildschirms rendern nicht. Der Canvas wird per `next/dynamic` (`ssr: false`) nachgeladen, damit der Hero-Text sofort steht.
- **Fallback:** Ohne WebGL zeigt der Hero die vorhandene Canvas-2D-Flasche (`useSpinCanvas`). Explosions- und Ritualsektion zeigen dann statische Texte.

## Bilder

Generiert mit `gemini-image`, gespeichert als WebP in `public/scenes/`:
1. `spaeti.webp` – Nacht, Kiosk-Kühlschranklicht, Freunde von hinten oder unscharf, Hände mit kleiner Flasche, Neon-Türkis
2. `club.webp` – Bar im Club, Gegenlicht, Magenta/Rot, Hände greifen über den Tresen, Bewegungsunschärfe
3. `festival.webp` – Goldene Stunde, Menge, Staub im Gegenlicht, Bühne unscharf, Bernstein
4. optional `og.webp` für Social Sharing

Format 16:9 in hoher Auflösung, Breitbild-Komposition mit ruhiger Zone für die Caption. Keine Markenlogos, keine erkennbaren Gesichter im Vordergrund. Die Flasche ist nur angedeutet, denn eine generierte Flasche passt nie zum 3D-Modell. Als Mittler dient das Schlussbild des Films.

## Bewegungsregeln (aus emil-design-eng und impeccable)

- Ein inszenierter Moment (Hero-Auftritt), drei Scroll-Szenen mit Bedeutung (Film, Explosion, Ritual) und sonst Ruhe. Kein Fade-up auf jedem Absatz.
- Easing: `--ease-out: cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`; nie `ease-in`. UI-Übergänge ≤ 300 ms, Exit schneller als Entry.
- Scrub-Wert 0,8 bis 1,2 mit Lenis; `ScrollTrigger.refresh()` nach Laden von Fonts und Bildern.
- Buttons `:active` → `scale(.97)` in 160 ms; Hover nur hinter `@media (hover:hover) and (pointer:fine)`.
- Drag mit Pointer Capture, Trägheit und Spring-Ausschwingen; nur der erste Finger zählt.
- `prefers-reduced-motion`: kein Lenis, kein Scrub, kein Pin. Film-Szenen stehen untereinander als Standbilder, Explosion und Ritual als Endzustand, Farbwechsel bleiben.
- Alle Inhalte stehen im DOM in Lesereihenfolge und sind ohne JS sichtbar (Animationen setzen Anfangszustände erst per JS).

## Texte

Alle Texte bleiben zentral in `src/content/product.ts`, neu geschrieben: kürzer, mit mehr Haltung, „du“. Zahlen nur aus der Anmeldung. Zum Schluss ein Pass mit `humanizer-de`.

## Prüfung

- `npm run build` und `npm run lint` ohne Fehler
- Playwright: Seite lädt, keine Konsolenfehler, Screenshots bei 1440, 768 und 375 px, Hero-Drag, Sorten-Tabs, Formular, Reduced-Motion-Durchlauf
- Opus-Review-Agent liest den Diff gegen dieses Dokument
- `unslop` im Polish-Modus zum Schluss

## Entscheidungen nach dem Builder-Check (Claude)

Ein Reviewer hat das Dokument gelesen, als müsste er es bauen. Seine Fragen und meine Antworten:

1. **Glas oder PET?** Der Behälter ist laut Anmeldung PET, nur Cristal ist aus Glas. Im Hero zeige ich Blanco als klares PET: `MeshTransmissionMaterial` mit IOR 1,57, dünner Wand und leichter Restunschärfe. Bei Cristal wird die Wand dicker, die Brechung stärker und die Dispersion etwas höher. Auf dem Bildschirm sehen beide nach Glas aus, das ist für eine Visualisierung vertretbar.
2. **Wie viele Views?** Vier eigene Instanzen: Hero, Aufbau, Ritual und Sorten. Keine Flasche wandert durch die Seite. Eine Instanz wird nur gemountet, solange ihre Sektion im oder nahe am Viewport ist (IntersectionObserver mit 50 % Vorlauf), weil MTM sonst in jedem Frame weiter in seinen Puffer rendert. Die in „Sorten“ gewählte Sorte wird nicht übernommen.
3. **Was ändert sich pro Sorte?** Tequila-Farbe, Farbe der Bodenkammer (Sangrita rot), Salzfarbe (Chili rötlich), Glas-Parameter (Cristal) sowie Hintergrund und Leuchtfarbe. Die 12° Wandneigung von Sangrita stelle ich geometrisch nicht dar, sie steht nur im Text.
4. **Zahlen im Text:** Szenen-Texte sind Erzählung, aber eine erfundene Zahl wie „drei Sekunden“ könnte als Produktversprechen gelesen werden. Deshalb ist sie gestrichen. Die Business-Aussagen folgen genau der Quelle („+1,3 g PP und eine Siegelfolie“).
5. **Mobilgeräte:** Auf Touch-Geräten oder bei `PerformanceMonitor`-Abfall läuft eine leichte Stufe: Glas als `MeshPhysicalMaterial` mit `transmission` und undurchsichtige (nicht-transmissive) Flüssigkeiten, damit three's Transmission-Pass sie sieht. Weniger Salzkörner, kein `backside`, DPR höchstens 1,5. Die Explosion bleibt in 3D, weil sie günstig ist.

Technische Korrekturen:
- **Takt:** R3F läuft mit `frameloop="never"` und wird aus `gsap.ticker` angetrieben, im selben Tick wie Lenis. So laufen DOM-Position und View-Scissor nicht auseinander.
- **Wortmarke im Hero:** Sie ist ein 3D-Objekt (Ebene mit CanvasTexture in der geladenen Archivo) innerhalb der Hero-View, damit das Glas sie bricht. Licht und Environment werden pro View aufgebaut.
- **Flüssigkeitsspiegel:** Die Flüssigkeit ist das volle Innenvolumen, geschnitten von einer horizontalen Welt-Ebene (`clippingPlanes`). Deren Höhe ergibt sich jeden Frame aus dem tiefsten Punkt des Innenraums plus einer von der Neigung abhängigen Füllhöhe. Das Material ist `DoubleSide`, damit die Schnittfläche gefüllt wirkt. Damit bleibt der Spiegel beim Kippen im Ritual waagerecht.
- **`ssr: false`** steht nur in einem Client-Wrapper (`Stage3D`). Bis WebGL bereit ist, zeigt der Hero die vorhandene Canvas-2D-Flasche als Platzhalter und blendet dann über.
- **`interpolate-size`** gilt nur als Verbesserung (Chromium). Safari und Firefox öffnen die FAQ ohne Animation.

## Offene Punkte für Mika

1. **Altersabfrage:** Für eine echte Alkoholseite in Deutschland üblich, hier bewusst weggelassen, weil es ein Konzept ist und ein Modal den ersten Eindruck bremst. Im Footer steht „ab 18“.
2. **Kontakt-Mail** für Partner und Investoren ist ein Platzhalter.
3. **Video** statt Standbildern ginge über ElevenLabs (kostet Credits), bei Wunsch nachrüstbar.
4. **Push/Deploy** erst nach Freigabe.
