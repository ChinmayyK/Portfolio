import Hero from "@/components/hero/Hero";
import Work from "@/components/home/Work";
import About from "@/components/home/About";
import Contact from "@/components/home/Contact";

export default function Home() {
  return (
    <>
      <main id="main" tabIndex={-1} className="page">
        <Hero />
        <Work />
        <About />
      </main>
      <Contact />
    </>
  );
}
