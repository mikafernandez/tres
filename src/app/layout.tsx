import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import { RuntimeProvider } from "@/components/three/runtime";
import Stage3D from "@/components/three/Stage3D";
import { AgeProvider, ageScript } from "@/components/AgeGate";

/* One family with a width axis carries the whole page:
   expanded for display, normal for text, condensed for captions. */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tres.example"),
  title: {
    default: "TRES. Salz, Tequila, Limette. Eine Flasche.",
    template: "%s · TRES",
  },
  description:
    "Der erste Tequila-Shot, der mitbringt, was er braucht: Salz im Deckel, Limette im Boden, 20 ml Tequila dazwischen. Zum Patent angemeldet.",
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: "TRES",
    title: "TRES. Alles in einer Flasche.",
    description: "Salz im Deckel, Limette im Boden, Tequila dazwischen. Für Späti, Club und Festival.",
    images: [{ url: "/scenes/festival.webp", width: 2048, height: 1152 }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0c110e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${archivo.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* a plain inline script runs while the HTML is parsed, before the first paint:
            next/script "beforeInteractive" would only run right before hydration */}
        <script dangerouslySetInnerHTML={{ __html: ageScript }} />
      </head>
      <body className="min-h-full bg-night text-salt">
        <RuntimeProvider>
          <AgeProvider>
          <SmoothScroll />
          <a
            href="#inhalt"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:bg-salt focus:px-4 focus:py-2 focus:text-ink"
          >
            Zum Inhalt springen
          </a>
          {children}
          <Stage3D />
          </AgeProvider>
        </RuntimeProvider>
      </body>
    </html>
  );
}
