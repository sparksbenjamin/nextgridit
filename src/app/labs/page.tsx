import { JsonLd } from "@/components/content/JsonLd";
import Link from "next/link";
import type { Metadata } from "next"
import { LabsPageClient } from "@/components/pages/LabsPageClient"
import { createBreadcrumbSchema, createMetadata } from "@/lib/seo"

export const metadata: Metadata = createMetadata({
  title: "NextGrid Labs — Security Research",
  description:
    "Security research from NextGridIT: bug bounty research on Microsoft MSRC and HackerOne, identity exposure analysis, and published detection and mitigation research.",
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
