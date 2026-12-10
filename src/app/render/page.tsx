import type { Metadata } from "next";
import RenderStudio from "./RenderStudio";

// product stills for decks and press, rendered from the site's own bottle; not linked, not indexed
export const metadata: Metadata = { title: "TRES Render", robots: { index: false, follow: false } };

export default function RenderPage() {
  return <RenderStudio />;
}
