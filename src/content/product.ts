/* ============================================================
   Alle Texte und Zahlen der Seite an einer Stelle.
   Die Zahlen stammen aus der Patentanmeldung
   "Verpackungseinheit mit Vorratskammer im Schraubverschluss
   und Bodenkammer" (Int. Cl. B65D 51/28), Absatznummern in [ ].
   ============================================================ */

export const brand = {
  name: "TRES",
  wordmark: "TRES",
  claim: "Salz. Tequila. Limette. Eine Flasche.",
};

export const contact = {
  /* Platzhalter: vor dem Livegang echte Adresse eintragen */
  partnerMail: "partner@tres.example",
  partnerSubject: "TRES – Gespräch",
};

export const ageGate = {
  title: "Bist du mindestens 18 Jahre alt?",
  body: "TRES ist ein Tequila-Produkt. Die Seite ist für Erwachsene.",
  yes: "Ja, ich bin 18",
  no: "Nein",
  denied: "Dann sehen wir uns später. TRES gibt es erst ab 18.",
  fine: "Deine Antwort merken wir uns auf diesem Gerät. Bitte genieße verantwortungsvoll.",
};

export const nav = {
  partner: { label: "Für Partner", href: "#business" },
  cta: { label: "Auf die Liste", href: "#liste" },
};

export const hero = {
  lines: ["Salz. Tequila. Limette.", "Alles in einer Flasche."],
  lede: "Der erste Shot, der mitbringt, was er braucht. Salz im Deckel, Limette im Boden, 20 ml Tequila dazwischen.",
  cta: "Auf die Liste",
  ctaSecondary: "Für Partner & Investoren",
  dragHint: "Ziehen zum Drehen",
};

/* ---------- Film: drei Situationen ---------- */

export const film = {
  label: "Drei Situationen",
  scenes: [
    {
      id: "spaeti",
      time: "FR 23:47",
      place: "Späti, Ecke Weserstraße",
      line: "Bock auf Tequila. Kein Salz, keine Limette, kein Glas.",
      punch: "Brauchst du auch nicht.",
      grade: "#59e0c0",
      image: "/scenes/spaeti.webp",
      imageSm: "/scenes/spaeti-sm.webp",
      alt: "Drei Freunde nachts vor dem leuchtenden Getränkekühlschrank eines Kiosks, im Vordergrund eine Hand mit einer kleinen Shot-Flasche.",
    },
    {
      id: "club",
      time: "SA 01:32",
      place: "Bar, zweiter Floor",
      line: "Zwölf Leute am Tresen, ein Barkeeper.",
      punch: "Keine Zeit für Limettenscheiben.",
      grade: "#ff3b6b",
      image: "/scenes/club.webp",
      imageSm: "/scenes/club-sm.webp",
      alt: "Volle Clubbar in magentafarbenem Licht, viele Hände greifen über den Tresen, vorne steht eine Shot-Flasche.",
    },
    {
      id: "festival",
      time: "SA 18:10",
      place: "Festivalgelände, vor der Hauptbühne",
      line: "Weit und breit kein Tisch, und die Limette liegt zu Hause.",
      punch: "Anstoßen geht trotzdem.",
      grade: "#ff9a3c",
      image: "/scenes/festival.webp",
      imageSm: "/scenes/festival-sm.webp",
      alt: "Zwei Hände stoßen bei Sonnenuntergang auf einem Festival mit kleinen Tequila-Flaschen an, dahinter die Menge.",
    },
  ],
  finale: {
    items: ["Salzstreuer", "Shotglas", "Limette"],
    line: "Drei Dinge. Eine Flasche.",
  },
};

/* ---------- Aufbau: Explosionsansicht ---------- */

export const anatomy = {
  title: "Drei Kammern. Kein Kontakt.",
  intro: "Zwei Hohlräume, die jede Shot-Flasche schon hat und die bisher leer bleiben: der Raum unter dem Deckel und der eingezogene Boden.",
  parts: [
    {
      id: "topfoil",
      name: "Deckelfolie",
      body: "Alu-Verbund mit Lasche über den vier Salzlöchern. Sie zieht nach oben ab, nicht um die Schraubachse. Wer salzt, dreht den Deckel nicht auf.",
      fact: "0 Nm",
    },
    {
      id: "salt",
      name: "Salzkammer",
      body: "1,5 g Speisesalz in rund 1,9 ml. Vier Öffnungen mit 1,8 mm, das Vierfache des größten Korns. So verklemmt nichts.",
      fact: "0,5 g in 1 s",
    },
    {
      id: "divider",
      name: "Trennwand",
      body: "1,2 mm PP, verschweißt, darunter eine Dichtlippe. Zwei Barrieren zwischen Salz und Tequila, damit nichts verklumpt.",
      fact: "2 Barrieren",
    },
    {
      id: "tequila",
      name: "Tequila",
      body: "20 ml, 38 % vol, in einer klassischen 20-ml-Miniatur mit 27 mm Durchmesser, wie sie in jedem Kassenregal steht.",
      fact: "20 ml",
    },
    {
      id: "lime",
      name: "Limettenkammer",
      body: "Der eingezogene Flaschenboden fasst 5 ml Limettensaft. Die Wand ist um 7° geneigt, so läuft er restlos aus.",
      fact: "5 ml",
    },
    {
      id: "foil",
      name: "Bodenfolie",
      body: "Alu-Verbund mit Lasche, 1 mm hinter dem Standring. Hält im Flugzeug dicht und geht mit zwei Fingern ab.",
      fact: "8–14 N",
    },
  ],
};

/* ---------- Ritual ---------- */

export const ritual = {
  title: "Eine Hand. Drei Bewegungen.",
  steps: [
    {
      verb: "Salzen.",
      body: "Deckelfolie ab, Flasche über Kopf, kurz schütteln. Salz landet auf dem Handrücken, der Shot bleibt zu.",
    },
    {
      verb: "Trinken.",
      body: "Deckel ab, Salz vom Handrücken, dann der Shot. Die Salzlöcher zeigen nach oben, ins offene Glas rieselt nichts.",
    },
    {
      verb: "Limette.",
      body: "Der Boden zeigt jetzt sowieso nach oben. Lasche greifen, Folie ab, Boden an den Mund.",
    },
  ],
};

/* ---------- Sorten ---------- */

export const editions = {
  title: "Vier Sorten. Ein Bauteilsatz.",
  body: "Die Kammern geben nur die Mengen vor, nicht den Inhalt.",
  items: [
    {
      id: "blanco",
      name: "Blanco",
      title: "Mexican Original",
      top: "Speisesalz",
      bottom: "Limettensaft",
      note: "Das Original, mit Strohhut. Auf diese Sorte sind alle Zahlen gerechnet.",
      liquid: "#e3d6a4",
      lime: "#b9c95c",
      bg: "#1a2318",
      glow: "#c8dd4c",
    },
    {
      id: "chili",
      name: "Chili",
      top: "Salz mit 20 % Chili",
      bottom: "Limettensaft",
      note: "Für alle, denen Salz allein zu brav ist.",
      liquid: "#d1902a",
      lime: "#b9c95c",
      bg: "#2a130d",
      glow: "#ff5a2a",
    },
    {
      id: "sangrita",
      name: "Sangrita",
      top: "Speisesalz",
      bottom: "Gewürzte Tomate",
      note: "Der mexikanische Klassiker. Zähflüssiger, deshalb 12° statt 7° Wandneigung.",
      liquid: "#d9a548",
      lime: "#b8321f",
      bg: "#2b0f12",
      glow: "#ff3b4b",
    },
    {
      id: "cristal",
      name: "Cristal",
      top: "Speisesalz",
      bottom: "Limettensaft",
      note: "Die Glasflasche. Am Boden mit Siegellack statt Folie verschlossen.",
      liquid: "#f1ecd8",
      lime: "#b9d24a",
      bg: "#101a20",
      glow: "#9fd8ff",
    },
  ],
};

/* ---------- Business ---------- */

export const business = {
  title: "Gebaut für die Linie, die es schon gibt.",
  statements: [
    { big: "+1,3 g", rest: "Polypropylen und zwei Siegelfolien. Mehr Material kommt nicht dazu." },
    { big: "Gleiche Linie.", rest: "Die Abfülllinie füllt weiter nur Tequila und schraubt zu. Salz und Saft kommen schon befüllt an." },
    { big: "27 mm", rest: "Außendurchmesser einer klassischen 20-ml-Miniatur. Gleiche Kartonage, gleicher Regalplatz." },
    { big: "B65D 51/28", rest: "Zum Patent angemeldet am 30. September 2026." },
  ],
  how: "Salz und Saft kommen schon befüllt an: Der Verschlusshersteller füllt das Salz ein, verschweißt die Trennwand und siegelt die Deckelfolie, der Flaschenhersteller füllt den Saft ein und siegelt.",
  cta: "Mit uns reden",
  ctaSub: "Für Spirituosenmarken, Abfüller, Bars, Festivals und Investoren.",
  details: "Alle Daten und das Schutzrecht",
};

export const specs = [
  { k: "Spirituose", v: "20 ml", sub: "38 % vol, Innenraum 24,4 ml" },
  { k: "Speisesalz", v: "1,5 g", sub: "Korn 0,2 bis 0,4 mm" },
  { k: "Limettensaft", v: "5,0 ml", sub: "in 5,6 ml Bodenkammer" },
  { k: "Außendurchmesser", v: "27 mm", sub: "klassische 20-ml-Miniatur" },
  { k: "Höhe mit Verschluss", v: "96 mm", sub: "84 plus 12 mm, Hals 12 mm" },
  { k: "Behälter", v: "PET 0,4 mm", sub: "streckgeblasen, Boden 0,8 bis 1,2 mm" },
  { k: "Schraubverschluss", v: "PP, Ø 19 mm", sub: "Spritzguss, gerändelt, Stirnwand 1,0 mm" },
  { k: "Siegelfolien", v: "62 µm", sub: "Deckel und Boden, PET 12 / Alu 20 / Copolyester 30 µm" },
  { k: "Losbrechmoment Verschluss", v: "1,4 Nm", sub: "Die Deckelfolie zieht nach oben ab: 0 Nm um die Achse" },
  { k: "Nahtfestigkeit Folie", v: "10 N / 15 mm", sub: "Abziehkraft von Hand 8 bis 14 N" },
];

export const patent = {
  rows: [
    { k: "Bezeichnung", v: "Verpackungseinheit mit Vorratskammer im Schraubverschluss und Bodenkammer" },
    { k: "Internationale Klassifikation", v: "B65D 51/28" },
    { k: "Anmeldetag", v: "30. September 2026" },
    { k: "Erfinder", v: "Mika Fernandez Muniz" },
  ],
  core: "Der Kern ist das Zusammenspiel: Beide Kammern geben nach außen ab, keine der drei Abgaben löst eine andere aus, und die Trinkbewegung bringt jede Kammer von selbst in die richtige Lage.",
};

/* ---------- FAQ ---------- */

export const faq = {
  title: "Was man zuerst fragt",
  items: [
    {
      q: "Wird das Salz nicht feucht?",
      a: "Nein. Salz zieht Feuchtigkeit an und würde neben Flüssigkeit verklumpen. Deshalb liegen eine verschweißte Trennwand und eine Dichtlippe zwischen Salz und Tequila, und bis zum Salzen hält die Deckelfolie die Kammer nach außen dicht.",
    },
    {
      q: "Dreht sich der Deckel beim Salzen auf?",
      a: "Nein. Die Deckelfolie zieht nach oben ab und erzeugt kein Drehmoment um die Schraubachse. Umgekehrt öffnet das Abschrauben die Salzkammer nicht.",
    },
    {
      q: "Hält die Folie im Flugzeug?",
      a: "Ja. Die Naht hält 10 N je 15 mm, der Luftraum über dem Saft fängt Druckänderungen auf. Von Hand geht sie trotzdem leicht ab, weil sie Stück für Stück aufreißt.",
    },
    {
      q: "Wird die Abfüllung komplizierter?",
      a: "Nein. Salz und Saft werden beim Verschluss- und beim Flaschenhersteller eingefüllt. Die Abfülllinie füllt weiter nur den Tequila und schraubt zu.",
    },
    {
      q: "Wann kann ich TRES kaufen?",
      a: "Noch nicht. TRES ist fertig ausgelegt und zum Patent angemeldet. Wer auf der Liste steht, erfährt als Erstes, wann die erste Charge abgefüllt wird.",
    },
  ],
};

export const preorder = {
  title: "Erste Charge. Kleine Liste.",
  body: "Trag dich ein und du erfährst als Erstes, wann TRES abgefüllt wird.",
  placeholder: "deine@adresse.de",
  label: "E-Mail-Adresse",
  button: "Eintragen",
  sending: "Moment …",
  success: "Du stehst drauf. Wir melden uns.",
  fine: "Eine Mail zum Start, sonst nichts.",
};

export const partner = {
  title: "Partner & Investoren",
  body: "Du machst Tequila, füllst ab, betreibst Bars oder Festivals oder willst investieren? Dann lass uns reden.",
  cta: "Schreib uns",
};

export const footer = {
  disclaimer:
    "TRES ist ein Produktkonzept zur Patentanmeldung „Verpackungseinheit mit Vorratskammer im Schraubverschluss und Bodenkammer“ (KIT, Institut für Technik der Informationsverarbeitung, Seminar „Wir machen ein Patent“). Die Flasche ist noch nicht im Handel erhältlich.",
  age: "Alkohol erst ab 18. Genieße verantwortungsvoll.",
  links: [
    { label: "Impressum", href: "#" },
    { label: "Datenschutz", href: "#" },
    { label: "Kontakt", href: "mailto:partner@tres.example" },
  ],
};
