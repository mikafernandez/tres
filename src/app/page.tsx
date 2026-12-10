import Nav from "@/components/Nav";
import Hero from "@/components/sections/Hero";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="inhalt">
        <Hero />
        <div className="h-[150vh]" />
      </main>
    </>
  );
}
