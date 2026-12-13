import Corridor from "@/components/hero/Corridor";
import Work from "@/components/home/Work";
import About from "@/components/home/About";
import Curve from "@/components/chrome/Curve";
import Contact from "@/components/home/Contact";

export default function Home() {
  return (
    <>
      <main id="main" tabIndex={-1} className="page">
        <Corridor />
        <Work />
        <About />
        <Curve />
      </main>
      <Contact />
    </>
  );
}
