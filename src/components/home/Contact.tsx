import { ArrowUpRightIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react/ssr";
import { SITE } from "@/content/site";
import CopyEmail from "./CopyEmail";
import BackToTop from "./BackToTop";

export default function Contact() {
  return (
    <footer id="contact" className="contact on-dark" aria-labelledby="contact-title">
      <div className="contact-inner shell">
        <div className="farewell">
          <h2 id="contact-title">Say hello</h2>
          <span className="pixel-face" aria-hidden="true"><i /><i /><b /></span>
        </div>
        <div className="contact-mail">
          <a className="ulink" href={`mailto:${SITE.email}`}><EnvelopeSimpleIcon aria-hidden="true" />{SITE.email}</a>
          <CopyEmail email={SITE.email} />
        </div>
        <div className="contact-foot">
          <span>© {new Date().getFullYear()} {SITE.name}</span>
          <nav aria-label="Elsewhere">
            <a className="uhover" href={SITE.github}>GitHub <ArrowUpRightIcon /></a>
            <a className="uhover" href={SITE.linkedin}>LinkedIn <ArrowUpRightIcon /></a>
            <a className="uhover" href={SITE.resume}>Résumé <ArrowUpRightIcon /></a>
          </nav>
          <BackToTop />
        </div>
      </div>
    </footer>
  );
}
