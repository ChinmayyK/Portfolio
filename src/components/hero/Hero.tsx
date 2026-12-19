import localFont from "next/font/local";
import {
  ArrowBendLeftDownIcon, ArrowDownIcon, GithubLogoIcon,
  LinkedinLogoIcon, TerminalIcon,
} from "@phosphor-icons/react/ssr";
import { SITE } from "@/content/site";
import { TLink } from "@/components/chrome/Transition";
import Companion from "./Companion";

const note = localFont({ src: "../../assets/fonts/caveat.woff2", weight: "500", display: "swap" });

export default function Hero() {
  const [first, last] = SITE.name.split(" ");
  return (
    <section className="intro" aria-labelledby="intro-name">
      <div className="intro-inner">
        <div className="intro-copy">
          <p className="intro-role">
            <TerminalIcon weight="bold" size={23} aria-hidden="true" />
            Software engineer
          </p>
          <h1 id="intro-name">
            <span>{first}</span>{" "}<span>{last}</span>
          </h1>
          <p className="intro-summary">
            I built <TLink href="/work/link-all" label="Link All" className="ulink">Link All</TLink> so your phone and computer work as one, without the cloud.
          </p>
          <div className="intro-links">
            <TLink href="/#work" className="intro-work">
              View work <ArrowDownIcon size={20} weight="bold" aria-hidden="true" />
            </TLink>
            <a href={SITE.github} aria-label="GitHub" title="GitHub">
              <GithubLogoIcon size={28} weight="fill" aria-hidden="true" />
            </a>
            <a href={SITE.linkedin} aria-label="LinkedIn" title="LinkedIn">
              <LinkedinLogoIcon size={28} weight="fill" aria-hidden="true" />
            </a>
          </div>
        </div>
        <Companion>
          <span className={note.className} aria-hidden="true">
            Play me!
            <ArrowBendLeftDownIcon size={42} weight="light" />
          </span>
        </Companion>
      </div>
    </section>
  );
}
