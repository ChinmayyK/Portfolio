import { ArrowUpRightIcon, BriefcaseIcon, GraduationCapIcon, WrenchIcon } from "@phosphor-icons/react/ssr";
import { CAPABILITIES, EDUCATION, EXPERIENCE, SITE } from "@/content/site";
import { TLink } from "@/components/chrome/Transition";

export default function About() {
  return (
    <section id="about" className="about shell" aria-labelledby="about-title">
      <div className="bio">
        <h2 className="headline" id="about-title">About me</h2>
        <p className="bio-lead">I’m Chinmay, a software engineer based in Mumbai.</p>
        <p>I like the parts of software that have to agree with each other. A phone and a laptop sharing a clipboard. A driver’s app and a dispatcher’s map showing the same trip.</p>
        <p>At ideaForge, I’m building <TLink href="/work/fleetdesk" label="iF FleetDesk" className="ulink">iF FleetDesk</TLink>. Outside work, I build open-source apps and study computer technology.</p>
        <a className="action" href={SITE.resume}>View résumé <ArrowUpRightIcon size={19} /></a>
      </div>
      <div className="background">
        <h3 className="micro"><BriefcaseIcon size={20} />Experience</h3>
        <ol>
          {EXPERIENCE.map((x) => (
            <li key={x.org}>
              <div><h4>{x.org}</h4><p>{x.role}</p></div>
              <span>{x.when}</span>
            </li>
          ))}
        </ol>
        <h3 className="micro"><GraduationCapIcon size={21} />Education</h3>
        <div className="education">
          <div><h4>{EDUCATION.degree}</h4><p>{EDUCATION.school}</p></div>
          <span>{EDUCATION.when}</span>
        </div>
        <h3 className="micro"><WrenchIcon size={20} />Tools I use</h3>
        <dl>
          {CAPABILITIES.map(([group, items]) => (
            <div key={group}><dt>{group}</dt><dd>{items.join(", ")}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}
