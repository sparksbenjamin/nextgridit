import Link from "next/link";
import {
  IconBrandGithub,
  IconBrandGoogle,
  IconBrandLinkedin,
  IconBrandYoutube,
  IconMail,
  IconPhone,
} from "@tabler/icons-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { siteConfig } from "@/lib/site-data";

const columns = [
  {
    title: "Expertise",
    links: [
      ["All services", "/services/"],
      ["AI implementation", "/services/private-ai/"],
      ["AI security & guardrails", "/services/ai-security/"],
      ["MSP transition", "/services/msp-transition/"],
      ["Security assessments", "/services/vulnerability-assessment/"],
      ["Microsoft 365", "/services/microsoft-365/"],
      ["Networks, Wi-Fi & cabling", "/services/network-wifi/"],
      ["Technology expertise", "/technologies/"],
    ],
  },
  {
    title: "NextGridIT",
    links: [
      ["About", "/about/"],
      ["Case studies", "/case-studies/"],
      ["Products", "/products/"],
      ["Who we help", "/industries/"],
      ["Service areas", "/service-areas/"],
      ["Our process", "/process/"],
      ["Company facts", "/company-facts/"],
      // R-832: the pricing page joins the footer's NextGridIT column.
      ["Pricing", "/pricing/"],
    ],
  },
  {
    title: "Resources",
    links: [
      // The section index; without it /resources/ had no inbound link at all.
      ["Resources overview", "/resources/"],
      ["Guides & field notes", "/guides/"],
      ["IT policy starter kit", "/resources/policy-starter-kit/"],
      ["Compliance", "/compliance/"],
      ["Local-first systems", "/local-first/"],
      ["Project fit", "/project-fit/"],
      ["Common questions", "/faq/"],
      ["Aegis WAF", "/products/aegis-waf/"],
      ["NextGrid Labs", "/labs/"],
    ],
  },
];
export function Footer2026() {
  return (
    <footer className="site-footer">
      <div className="site-shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="wordmark">
              <span>
                Next<span className="brand-green">Grid</span>IT.
              </span>
            </Link>
            <p>
              Practical IT. Stronger security.{" "}
              <br />
              Clear ownership of what comes next.
            </p>
            <p>
              Based in Seneca, South Carolina.{" "}
              <br />
              Serving the Upstate and beyond.
            </p>
            <div className="footer-socials">
              {/* R-678: the icons carry no text, so a printed footer had no phone
                  or email on it at all - only the hrefs the print stylesheet
                  appends. A visually hidden label gives the anchor a real name for
                  assistive tech and is what innerText and the printed page get. */}
              <a
                href={`mailto:${siteConfig.email}`}
                aria-label="Email NextGridIT"
              >
                <IconMail size={19} aria-hidden="true" />
                <span className="sr-only">{siteConfig.email}</span>
              </a>
              <a href={`tel:${siteConfig.phone}`} aria-label="Call NextGridIT">
                <IconPhone size={19} aria-hidden="true" />
                <span className="sr-only">(864) 780-0202</span>
              </a>
              <a
                href={siteConfig.sameAs[1]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NextGridIT on LinkedIn"
              >
                <IconBrandLinkedin size={19} aria-hidden="true" />
              </a>
              <a
                href={siteConfig.sameAs[0]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NextGridIT on GitHub"
              >
                <IconBrandGithub size={19} aria-hidden="true" />
              </a>
              <a
                href={`${siteConfig.youtube}?utm_source=nextgridit.com&utm_medium=social&utm_campaign=consulting-local`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NextGridIT on YouTube"
              >
                <IconBrandYoutube size={19} aria-hidden="true" />
              </a>
              {siteConfig.googleBusinessUrl && (
                <a
                  href={siteConfig.googleBusinessUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Find us on Google"
                >
                  <IconBrandGoogle size={19} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="footer-heading">{column.title}</h2>
              <nav className="footer-links" aria-label={column.title}>
                {column.links.map(([label, href]) => (
                  <Link key={href} href={href}>
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} {siteConfig.legalName}
          </p>
          <div className="footer-utility">
            <Link href="/contact/">Contact</Link>
            <Link href="/privacy/">Privacy</Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
