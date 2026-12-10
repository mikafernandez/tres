import Nav from "@/components/Nav";
import Hero from "@/components/sections/Hero";
import Film from "@/components/sections/Film";
import Anatomy from "@/components/sections/Anatomy";
import Ritual from "@/components/sections/Ritual";
import Editions from "@/components/sections/Editions";
import Business from "@/components/sections/Business";
import Faq from "@/components/sections/Faq";
import Closing from "@/components/sections/Closing";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="inhalt" tabIndex={-1}>
        <Hero />
        <Film />
        <Anatomy />
        <Ritual />
        <Editions />
        <Business />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
