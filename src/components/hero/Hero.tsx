import { ArrowDownIcon, ArrowUpRightIcon, GithubLogoIcon, LinkedinLogoIcon } from "@phosphor-icons/react/ssr";
import { SITE } from "@/content/site";
import { PROJECTS } from "@/content/projects";
import { TLink } from "@/components/chrome/Transition";
import HungName from "./HungName";

const linkAll = PROJECTS[0].links.find((l) => l.label === "Website")!.href;

export default function Hero() {
  const [first, last] = SITE.name.split(" ");
  return (
    <section className="hung" aria-labelledby="intro-name">
      <HungName name={SITE.name} role="Software engineer" place="Mumbai, India">
        <h1 id="intro-name"><span>{first}</span>{" "}<span>{last}</span></h1>
        <p>Software engineer, Mumbai, India</p>
      </HungName>
      <div className="hung-foot">
        <div className="hung-about">
          <p className="hung-summary">
            I built <TLink href="/work/link-all" label="Link All" className="ulink">Link All</TLink> so your phone and computer work as one, without the cloud.
          </p>
          <a href={linkAll} className="hung-site">
            {linkAll.replace("https://", "")} <ArrowUpRightIcon size={16} weight="bold" aria-hidden="true" />
          </a>
        </div>
        <div className="hung-links">
          <a href={SITE.github} aria-label="GitHub" title="GitHub"><GithubLogoIcon size={28} weight="fill" aria-hidden="true" /></a>
          <a href={SITE.linkedin} aria-label="LinkedIn" title="LinkedIn"><LinkedinLogoIcon size={28} weight="fill" aria-hidden="true" /></a>
          <TLink href="/#work" className="hung-work">View work <ArrowDownIcon size={20} weight="bold" aria-hidden="true" /></TLink>
        </div>
      </div>
    </section>
  );
}
