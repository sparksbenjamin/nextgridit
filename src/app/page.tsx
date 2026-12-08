import { createMetadata } from "@/lib/seo";
import { HomePage2026 } from "@/components/sections/HomePage2026";

export const metadata = createMetadata({
  // Ben's exact string (C-HOME §1): 77 characters, no appended brand suffix.
  title: "NextGridIT | AI Security, Private AI & Cybersecurity Consulting in Upstate SC",
  description:
    "Independent cybersecurity and private AI consulting in Upstate SC. Assessments, on-prem AI, HIPAA/NIST readiness, and MSP transitions without vendor lock-in.",
  path: "/",
  absoluteTitle: true,
  socialImage: {
    url: "/og/home.png",
    alt: "NextGridIT — AI security, private AI and cybersecurity consulting in Upstate SC",
  },
});

export default function Home() {
  return <HomePage2026 />;
}
