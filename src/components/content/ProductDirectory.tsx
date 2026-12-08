import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";

const pages = [
  { href: "/products/aegis-waf/", label: "Aegis WAF", stage: "Release candidate" },
  {
    href: "/products/aegis-ssh-mcp/",
    label: "Aegis SSH-MCP",
    stage: "1.00",
  },
  { href: "/products/aegis-api-mcp/", label: "Aegis API-MCP", stage: "1.0" },
  {
    href: "/products/dns-blocking/",
    label: "DNS Blocking",
    stage: "Feeds",
  },
  {
    href: "/products/aegis-dns/",
    label: "Aegis DNS",
    stage: "In development",
  },
  {
    href: "/products/aegis-ai-dlp/",
    label: "Aegis AI DLP",
    stage: "In development",
  },
  {
    href: "/products/exploit-detections/",
    label: "Exploit Detections",
    stage: "Research",
  },
  {
    href: "/products/exposure-intelligence/",
    label: "Exposure Intelligence",
    stage: "In development",
  },
];

export function ProductDirectory({ current }: { current: string }) {
  return (
    <ul className="product-directory">
      {pages
        .filter((page) => page.href !== current)
        .map((page) => (
          <li key={page.href}>
            <Link href={page.href} className="text-link">
              {page.label}
              <IconArrowRight size={16} aria-hidden="true" />
            </Link>
            <span>{page.stage}</span>
          </li>
        ))}
    </ul>
  );
}
