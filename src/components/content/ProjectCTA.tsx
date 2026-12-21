import { BriefLink } from "@/components/content/BriefLink";

// R-841: the shared next-step CTA. The former booking button and the
// "Send project details" text link both led to a conversation; with Bookings
// gone they would be two links to the same brief form, so the component now
// carries ONE primary CTA (the clarity bar's one-primary-CTA rule).
export function ProjectCTA({
  title = "A clearer path forward starts here.",
  description = "Send a project brief and you’ll hear back within one business week — what you’re trying to fix, a bit about the environment, and a real first answer. Prefer to talk now? Call (864) 780-0202.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="project-cta" data-reveal>
      <div>
        <p className="eyebrow">Let’s work through it</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="project-cta-actions">
        <BriefLink />
      </div>
    </section>
  );
}
