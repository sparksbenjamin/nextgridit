import { ProjectCTA } from "@/components/content/ProjectCTA";
import Link from "next/link";
import { JsonLd } from "@/components/content/JsonLd";
import { OpeningBand } from "@/components/site-style/OpeningBand";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createMetadata,
} from "@/lib/seo";
import { faqs } from "@/lib/site-data";

export const metadata = createMetadata({
  title: "FAQ",
  description:
    "Answers to common questions about NextGridIT services, service areas, industries, and project approach.",
  path: "/faq/",
});

// Batch 3: two FAQ answers run past 60 words — split at sentence
// boundaries, no word changes.
function splitAnswer(answer: string): string[] {
  const sentences = answer
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .filter((sentence) => sentence.trim().length > 0);
  const blocks: string[] = [];
  let current: string[] = [];
  let words = 0;
  for (const sentence of sentences) {
    const count = sentence.trim().split(/\s+/).length;
    if (words + count > 60 && current.length > 0) {
      blocks.push(current.join(" "));
      current = [];
      words = 0;
    }
    current.push(sentence.trim());
    words += count;
  }
  if (current.length > 0) blocks.push(current.join(" "));
  return blocks;
}

export default function FaqPage() {
  const faqSchema = createFaqSchema(faqs);
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "FAQ", path: "/faq/" },
  ]);

  return (
    <>
      <JsonLd id="faq-breadcrumb-schema" data={breadcrumbSchema} />
      <JsonLd id="faq-page-schema" data={faqSchema} />
      {/* Batch 3: the shared opening band — H1 and intro words unchanged;
          the question list moves to the shared pattern. */}
      <OpeningBand
        eyebrow="Common questions"
        title="Straight answers. Useful next steps."
        headline="What to expect from NextGridIT, which projects are a good fit, and how an engagement begins."
        buttonLabel="Send a project brief"
        buttonHref="/contact/#brief"
        breadcrumb={
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">FAQ</span>
          </nav>
        }
      />
      <div className="page-shell container">
      <div className="style-questions faq-list">
        {faqs.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            {splitAnswer(item.answer).map((block) => (
              <p key={block.slice(0, 32)}>{block}</p>
            ))}
          </details>
        ))}
      </div>
      <ProjectCTA title="Have a question about your environment?" />
      </div>
    </>
  );
}
