/**
 * Acknowledgment credit data.
 *
 * Each entry becomes one static credit in the responsible-disclosure band
 * on the homepage: the company's wordmark plus a link to its own public
 * acknowledgment. Add an entry ONLY when the acknowledgment is real and
 * publicly verifiable — for example, the company's own security researcher
 * acknowledgment list, a CVE entry credited to you, or a public hall of fame.
 * Never imply these companies are clients; the band copy says "reported to
 * and acknowledged by", which is a different claim.
 *
 * Logo files live in `public/acknowledgments/`. Use a monochrome wordmark
 * SVG (single color, `#f4f7ef`-on-transparent is ideal because the band is
 * dark green) and commit the file yourself so the license is clean. Provide
 * explicit width/height attributes so the credit causes zero layout shift.
 *
 * The homepage section renders only when this list is non-empty, so
 * shipping with an empty list is safe: nothing shows until you add entries.
 */
export type Acknowledgment = {
  /** Company name, shown to screen readers as the logo alt text. */
  company: string;
  /** Path under /acknowledgments/, e.g. "/acknowledgments/example.svg". */
  logo: string;
  /** Intrinsic logo width in pixels (used for the width attribute). */
  logoWidth: number;
  /** Intrinsic logo height in pixels (used for the height attribute). */
  logoHeight: number;
  /** Optional public proof URL (researcher list, CVE, hall of fame). */
  reference?: string;
};

export const acknowledgments: Acknowledgment[] = [
  {
    company: "Microsoft",
    logo: "/acknowledgments/microsoft.svg",
    logoWidth: 220,
    logoHeight: 56,
    // Credited in Microsoft's own advisory data as "Ben Sparks"
    // (document.acknowledgments), verified against the CSAF record.
    reference:
      "https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-33051",
  },
];

