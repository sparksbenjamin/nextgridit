import { createMetadata } from "@/lib/seo";
import { HomePage2026 } from "@/components/sections/HomePage2026";

export const metadata = createMetadata({
  // R-831: revenue-launch headline choice (Ben, 2026-12-19).
  // Renders as "Cybersecurity & IT Consulting in Upstate SC | NextGridIT"
  // (57 characters — keep the rendered title ≤ 60).
  title: "Cybersecurity & IT Consulting in Upstate SC",
  description:
    "Hosted and local AI implementation, AI security and agent guardrails, cybersecurity assessments, HIPAA/NIST readiness, and MSP transitions in Upstate SC.",
  path: "/",
  socialImage: {
    url: "/og/home.png",
    alt: "NextGridIT — hosted and local AI implementation, AI security and cybersecurity consulting in Upstate SC",
  },
});

export default function Home() {
  return <HomePage2026 />;
}
