import Nav from "@/components/Nav";
import Hero from "@/components/sections/Hero";
import Film from "@/components/sections/Film";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="inhalt">
        <Hero />
        <Film />
        <div className="h-[100vh]" />
      </main>
    </>
  );
}
