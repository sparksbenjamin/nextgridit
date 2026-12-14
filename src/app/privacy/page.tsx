import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/content/JsonLd";
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Privacy Policy",
  description:
    "Review the NextGridIT privacy policy for how inquiry and project information is handled.",
  path: "/privacy/",
});

export default function PrivacyPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy/" },
  ]);

  return (
    <div className="page-shell container mx-auto px-4 py-24 min-h-[70vh]">
      {/* R-509: /privacy/ carried neither a visible trail nor the BreadcrumbList;
          both now use the /about/ template's markup and names. */}
      <JsonLd id="privacy-breadcrumb-schema" data={breadcrumbSchema} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Privacy Policy</span>
      </nav>
      <div className="max-w-3xl">
        <h1 className="theme-heading mb-6  text-4xl font-bold   md:text-5xl">
          Privacy <span className="theme-accent">Policy</span>
        </h1>
        <div className="theme-rule mb-6 h-1 w-24" />
        <p className="theme-copy mb-6 text-sm">
          Last updated:{" "}
          <time dateTime="2026-12-06">December 6, 2026</time>
        </p>
        <div className="theme-copy space-y-6 leading-relaxed">
          <p>
            NextGridIT collects only the information needed to respond to
            inquiries, discuss potential projects, and provide requested
            services. We do not sell or rent contact information.
          </p>
          <p>
            If you contact NextGridIT by email, phone, or through the website,
            we may keep your name, company name, email address, phone number,
            and project details so we can respond, prepare estimates, and
            maintain business records related to active conversations or
            engagements.
          </p>
          <p>
            Information shared with NextGridIT is treated as confidential
            business information and is not publicly disclosed. We do not
            publish client names, project details, or environment-specific
            information without explicit written permission.
          </p>
          <p>
            Inquiry information is kept in the NextGridIT Microsoft 365 mailbox
            used for business communication. When CRM sync is enabled, a record
            is also created in NextGridIT&apos;s customer relationship system
            (Twenty) containing what you submitted — name, organization,
            email address, phone number if provided, your brief answers, the
            page and referral source that brought you to the form, and the
            reference ID issued with your inquiry — so the conversation can be
            picked up without asking you to repeat it. Access is limited to
            what is reasonably necessary to operate the business and deliver
            services.
          </p>
          <p>
            The website may load third-party analytics scripts, including
            Freshsales tracking (fw-cdn.com) and Cloudflare Web Analytics.
            Exactly what these tools collect, and who reads it, is being
            reviewed; this policy will be updated with the confirmed details.
          </p>
          <p>
            NextGridIT is evaluating privacy-respecting, cookieless analytics
            (Umami) hosted on our own infrastructure. It is not running on this
            site today, and the first-party arrangement it needs is not in place:
            the analytics requests this site makes today are the third-party
            scripts named above, and a first-party endpoint is not yet serving. If
            it is enabled, the intended design is to count page views, traffic
            sources, and button clicks — without cookies, and without collecting
            names, email addresses, or other personal data — served from
            nextgridit.com rather than from a third-party analytics endpoint.
          </p>
          <p>
            The contact form is not delivering yet. Once it is enabled, a
            submitted message will be processed by NextGridIT&apos;s
            Cloudflare-hosted website worker and delivered to a Microsoft 365
            mailbox for business communication and response handling.
          </p>
          <p>
            Consultation scheduling opens Microsoft Bookings. Information you
            provide there is processed through Microsoft 365 to manage your
            appointment and related communication.
          </p>
          <p>
            If you would like to request deletion of information you previously
            shared, contact{" "}
            <a className="theme-link" href="mailto:contact@nextgridit.com">
              contact@nextgridit.com
            </a>
            . Certain records may be retained when necessary for legal,
            accounting, security, or business continuity purposes.
          </p>
          <p>
            This privacy policy may be updated from time to time as business
            processes and tooling evolve.
          </p>
        </div>
      </div>
    </div>
  );
}
