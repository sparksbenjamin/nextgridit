import { createMetadata } from "@/lib/seo";
import { HomePage2026 } from "@/components/sections/HomePage2026";

export const metadata = createMetadata({
  // Ben's exact string (C-HOME §1): branded once, no appended suffix.
  title:
    "NextGridIT | Hosted & Local AI Implementation and Cybersecurity in Upstate SC",
  description:
    "Hosted, local, and hybrid AI implementation with Claude, OpenAI and Grok, plus cybersecurity assessments, HIPAA/NIST readiness, and MSP transitions in Upstate SC.",
  path: "/",
  absoluteTitle: true,
  socialImage: {
    url: "/og/home.png",
    alt: "NextGridIT — hosted and local AI implementation, AI security and cybersecurity consulting in Upstate SC",
  },
});

export default function Home() {
  return <HomePage2026 />;
}
