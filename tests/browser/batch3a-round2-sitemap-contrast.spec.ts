import { expect, test } from "@playwright/test";
import { auditContrast } from "./contrast";

// Batch 3a round 2, handoff item A: contrast over EVERY page in the
// sitemap, both themes, with the theme set and asserted per page.

const PAGES = [
  "/",
  "/404/",
  "/about/",
  "/case-studies/",
  "/case-studies/aegis-dns-policy-enforcement/",
  "/case-studies/m365-admin-reset/",
  "/case-studies/msp-transition/",
  "/case-studies/vendor-lockout-recovery/",
  "/company-facts/",
  "/compliance/",
  "/contact/",
  "/faq/",
  "/guides/",
  "/guides/hipaa-security-assessment-checklist/",
  "/guides/how-to-transition-away-from-your-msp/",
  "/guides/m365-security-basics-every-business-should-know/",
  "/guides/network-segmentation-for-small-businesses/",
  "/guides/what-to-do-when-your-it-vendor-walks-away/",
  "/guides/why-local-dhcp-matters/",
  "/guides/why-local-dns-matters/",
  "/guides/why-local-network-monitoring-matters/",
  "/guides/why-local-ntp-matters/",
  "/guides/why-local-syslog-matters/",
  "/guides/why-your-small-business-needs-a-vulnerability-assessment/",
  "/industries/",
  "/industries/campgrounds/",
  "/industries/manufacturing-defense/",
  "/industries/medical-offices/",
  "/industries/multi-site-properties/",
  "/industries/municipalities/",
  "/industries/small-business/",
  "/labs/",
  "/local-first/",
  "/privacy/",
  "/process/",
  "/products/",
  "/products/aegis-ai-dlp/",
  "/products/aegis-api-mcp/",
  "/products/aegis-dns/",
  "/products/aegis-ssh-mcp/",
  "/products/aegis-waf/",
  "/products/dns-blocking/",
  "/products/exploit-detections/",
  "/products/exposure-intelligence/",
  "/project-fit/",
  "/resources/",
  "/resources/policy-starter-kit/",
  "/resources/policy-starter-kit/ai-acceptable-use-policy/",
  "/resources/policy-starter-kit/company-computer-use-policy/",
  "/resources/policy-starter-kit/employee-offboarding-access-checklist/",
  "/resources/policy-starter-kit/mobile-device-byod-policy/",
  "/resources/policy-starter-kit/msp-transition-checklist/",
  "/resources/policy-starter-kit/password-and-mfa-policy/",
  "/resources/policy-starter-kit/vendor-access-policy/",
  "/service-areas/",
  "/service-areas/anderson-sc/",
  "/service-areas/clemson-sc/",
  "/service-areas/easley-sc/",
  "/service-areas/greenville-sc/",
  "/service-areas/seneca-sc/",
  "/services/",
  "/services/ai-red-team-testing/",
  "/services/ai-security/",
  "/services/camera-systems/",
  "/services/cybersecurity-services/",
  "/services/hipaa-security-assessment/",
  "/services/infrastructure-hardening/",
  "/services/it-consulting/",
  "/services/managed-it-co-managed-it/",
  "/services/microsoft-365/",
  "/services/msp-transition/",
  "/services/network-wifi/",
  "/services/nist-800-171-readiness/",
  "/services/private-ai/",
  "/services/ransomware-response-recovery/",
  "/services/security-audits-pentesting/",
  "/services/vciso-security-leadership/",
  "/services/vendor-lockout-recovery/",
  "/services/vulnerability-assessment/",
  "/technologies/",
  "/technologies/active-directory/",
  "/technologies/apple-environments/",
  "/technologies/aws/",
  "/technologies/azure/",
  "/technologies/backup-systems/",
  "/technologies/documentation-and-standards/",
  "/technologies/entra-id/",
  "/technologies/firewalls/",
  "/technologies/google-workspace/",
  "/technologies/hipaa-compliance/",
  "/technologies/ip-cameras/",
  "/technologies/local-ai-processing/",
  "/technologies/local-nvr-systems/",
  "/technologies/mfa-and-access-controls/",
  "/technologies/microsoft-365/",
  "/technologies/nist-800-53/",
  "/technologies/public-wifi/",
  "/technologies/tenable-sc/",
  "/technologies/ubiquiti-unifi/",
  "/technologies/vlan-segmentation/",
  "/technologies/wifi-design/",
  "/technologies/windows-server/",
];

test("sitemap-wide contrast in both themes", async ({ page }) => {
  test.setTimeout(3_600_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of PAGES) {
    for (const theme of ["light", "dark"] as const) {
      await page.goto(`${path}${path.includes("?") ? "&" : "?"}cb=b3ar2full-${theme}`);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate((mode) => {
        localStorage.setItem("theme", mode);
        document.documentElement.dataset.theme = mode;
      }, theme);
      await page.waitForTimeout(350);
      const active = await page.evaluate(
        () => document.documentElement.dataset.theme ?? "",
      );
      expect(active, `${path}: ${theme} pass runs ${theme}`).toBe(theme);
      const failures = await auditContrast(page, "main");
      expect(
        failures,
        `contrast on ${path} in ${theme}: ${JSON.stringify(failures.slice(0, 6))}`,
      ).toEqual([]);
    }
  }
});
