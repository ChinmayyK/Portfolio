import localFont from "next/font/local";
import { ArrowBendLeftDownIcon } from "@phosphor-icons/react/ssr";
import Disc from "@/components/chrome/Disc";
import Companion from "@/components/game/Companion";

const note = localFont({ src: "../assets/fonts/caveat.woff2", weight: "500", display: "swap", preload: false });

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="page nf frame">
      <div className="nf-copy">
        <p className="t-label">404</p>
        <h1 className="t-h1">Not here.</h1>
        <p className="t-lead nf-lead">This page doesn&apos;t exist, or it moved when the site was rebuilt.</p>
        <Disc href="/" label="Index">Back home</Disc>
      </div>
      <Companion>
        <span className={note.className} aria-hidden="true">
          Play me!
          <ArrowBendLeftDownIcon size={42} weight="light" />
        </span>
      </Companion>
    </main>
  );
}
