# TRES — Produktseite

Einseitige Produktseite für die Verpackungseinheit aus der Patentanmeldung
*„Verpackungseinheit mit Vorratskammer im Schraubverschluss und
Bodenkammer"* (Int. Cl. B65D 51/28): ein 20-ml-Tequila-Shot, der Salz im
Schraubdeckel und Limettensaft im Flaschenboden mitführt.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # Produktionsbuild
npm run renders  # zeigt, welche Bilder liegen und welche fehlen
```

## Was die Seite zeigt

| Abschnitt | Inhalt |
|---|---|
| Hero | Echtzeit-3D-Flasche (WebGL), die das Wort TRES dahinter bricht. Ziehen oder Pfeiltasten drehen sie. |
| Film | Gepinnte Sequenz aus drei Situationen (Späti, Club, Festival) mit KI-Clips, Wischblenden und Timecodes; Finale „Drei Dinge. Eine Flasche.“ |
| Aufbau | Explosionsansicht beim Scrollen: Klappe, Salzkammer, Trennwand, Tequila, Limettenkammer, Folie. |
| Ritual | Salzen, Trinken, Limette: Die 3D-Flasche spielt jeden Schritt vor (Salz rieselt, Deckel ab, Folie ab). |
| Sorten | Umschalter mit eigener Farbwelt pro Sorte. |
| Business | Heller Block für Partner und Investoren, aufklappbar alle Daten und das Schutzrecht. |
| Rückfragen, Liste | FAQ, Warteliste und Kontakt für Partner. |

## Aufbau des Projekts

```
src/
  app/                      Layout, Seite, Tokens (globals.css), /api/waitlist
  content/product.ts        ALLE Texte und Zahlen an einer Stelle
  components/
    sections/               ein Bauteil je Abschnitt
    three/                  3D: Geometrie aus den Patentmaßen, Flasche, Licht,
                            gemeinsamer Canvas (runtime, Canvas3D, Stage3D)
    BottleStage.tsx         2D-Flasche als Platzhalter und Fallback ohne WebGL
public/scenes/              Szenenbilder (WebP) und Clips (MP4)
docs/superpowers/           Design und Umsetzungsplan
```

**Texte ändern:** nur `src/content/product.ts`.

**Tests:** `npm test` prüft Füllstand-Mathematik und Kammervolumen (Limette ≈ 5 ml, Innenraum ≈ 26 ml).

## Bilder und Clips

Die Szenenbilder sind mit Seedream 5 Pro erzeugt, die Clips mit Runway Gen-4 Turbo aus diesen Bildern (ElevenLabs-Flow „TRES – Szenenbilder“). Neue Clips: gleiche Dateinamen in `public/scenes/` ablegen (MP4, H.264, stumm).

## Vor dem Livegang

1. **Warteliste anschließen.** `src/app/api/waitlist/route.ts` schreibt die
   Adressen in eine lokale Datei. Auf Vercel und ähnlichen Plattformen ist
   das Dateisystem flüchtig — die Einträge wären nach dem nächsten Deploy
   weg. Einen echten Empfänger einsetzen (Datenbank, Resend, Brevo,
   Mailchimp) und die Einwilligung nach DSGVO ergänzen, üblicherweise als
   Double-Opt-in.
2. **Rechtliches.** Impressum, Datenschutz und Kontakt in
   `content/product.ts` unter `footer.links` zeigen auf `#`. Für eine
   Alkoholseite kommt in Deutschland in der Regel eine Altersabfrage hinzu.
3. **Domain eintragen.** `metadataBase` in `src/app/layout.tsx` steht auf
   `https://tres.example`.
4. **Hinweis prüfen.** Der Fußtext nennt die Seite ein Produktkonzept zur
   Patentanmeldung und stellt klar, dass die Verpackungseinheit noch nicht
   im Handel ist. Solange das stimmt, sollte er stehen bleiben.

## Technik

Next.js 16 (App Router, Turbopack) · React 19 · Tailwind CSS v4 · GSAP 3.15 mit ScrollTrigger und SplitText · Lenis · three.js 0.187 · React Three Fiber 9 · drei 10.

Ein einziger, transparenter WebGL-Canvas liegt über der Seite und zeichnet über je eine `View` die Flasche in Hero, Aufbau, Ritual und Sorten. Er läuft im selben `gsap.ticker` wie Lenis, damit Scroll-Position und 3D-Ausschnitt nie auseinanderlaufen. Eine Flasche wird nur gemountet, wenn ihre Sektion in der Nähe des Bildschirms ist. Auf Touch-Geräten und bei schwacher GPU schaltet die Seite auf ein günstigeres Glas-Material.

`prefers-reduced-motion`: kein Lenis, keine gepinnten Sequenzen, der Film zeigt drei Standbilder untereinander, die Explosionsansicht steht im Endzustand.
