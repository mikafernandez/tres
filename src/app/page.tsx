import Nav from "@/components/Nav";
import Hero from "@/components/sections/Hero";
import Film from "@/components/sections/Film";
import Anatomy from "@/components/sections/Anatomy";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="inhalt">
        <Hero />
        <Film />
        <Anatomy />
        <div className="h-[100vh]" />
      </main>
    </>
  );
}
