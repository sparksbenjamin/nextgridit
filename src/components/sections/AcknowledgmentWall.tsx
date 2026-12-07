import { acknowledgments } from "@/lib/acknowledgments";

/**
 * Acknowledgment credit: a dark full-width band presenting the consultant's
 * public vulnerability-disclosure acknowledgments — one static credit per
 * organization, with the contribution named and a link to the vendor's own
 * acknowledgment. Renders nothing while the acknowledgment list is empty:
 * the band only appears once there is something real and publicly
 * verifiable to show.
 */
export function AcknowledgmentWall() {
  if (acknowledgments.length === 0) return null;
  return (
    <section
      className="studio-ack-band"
      aria-labelledby="acknowledgment-heading"
    >
      <div className="site-shell studio-ack-inner">
        <p className="eyebrow">Responsible disclosure</p>
        <h2 id="acknowledgment-heading">
          Reported to Microsoft, and acknowledged for it.
        </h2>
        <p className="studio-ack-lede">
          Benjamin Sparks reported a vulnerability in Microsoft Exchange
          Server, and Microsoft credits him by name in its own security
          advisory for CVE-2025-33051.
        </p>
        <div className="ack-credit">
          {acknowledgments.map((entry) => (
            <div key={entry.company} className="ack-credit-entry">
              {entry.reference ? (
                <a
                  href={entry.reference}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size monochrome wordmark with explicit dimensions; no loader needed */}
                  <img
                    src={entry.logo}
                    alt={entry.company}
                    width={entry.logoWidth}
                    height={entry.logoHeight}
                    loading="lazy"
                  />
                </a>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- fixed-size monochrome wordmark with explicit dimensions; no loader needed
                <img
                  src={entry.logo}
                  alt={entry.company}
                  width={entry.logoWidth}
                  height={entry.logoHeight}
                  loading="lazy"
                />
              )}
              {entry.reference && (
                <a
                  className="ack-credit-link"
                  href={entry.reference}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read {entry.company}&rsquo;s acknowledgment
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
