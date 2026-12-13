import { JsonLd } from "@/components/content/JsonLd";
import Link from "next/link";
import type { Metadata } from "next"
import { LabsPageClient } from "@/components/pages/LabsPageClient"
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo"

export const metadata: Metadata = createMetadata({
  title: "NextGrid Labs — Security Research",
  description:
    "Bug bounty research on Microsoft and HackerOne platforms. Identity exposure analysis, vulnerability discovery, and perimeter intelligence from NextGridIT.",
  path: "/labs/",
})

export default function LabsPage() {
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "NextGrid Labs", path: "/labs/" },
  ])

  return (
    <>
      <JsonLd id="labs-breadcrumb-schema" data={breadcrumbSchema} />
      {/* R-515: visible counterpart to the BreadcrumbList — the R-454 markup. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">NextGrid Labs</span>
      </nav>
      <LabsPageClient />
    </>
  )
}
