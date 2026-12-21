"use client";

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconCalendarCheck,
  IconFileText,
  IconMail,
  IconMapPin,
  IconPhone,
  IconRobot,
  IconStar,
} from "@tabler/icons-react";
import { PageIntro } from "@/components/content/PageIntro";
import { trackEvent } from "@/lib/analytics";
import { siteConfig } from "@/lib/site-data";

type FormState = {
  problem: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  location: string;
  environment: string;
  timeline: string;
  provider: string;
  providerName: string;
  consent: boolean;
  website: string;
};

type FormErrors = { problem?: string; name?: string; email?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Inline error styling lives here because this candidate touches no stylesheet;
   light-dark() follows the site's existing color-scheme switch. */
const errorTextStyle = {
  color: "light-dark(#b3261e, #ffb4ab)",
  fontWeight: 600,
} as const;
const initialFormState: FormState = {
  problem: "",
  name: "",
  email: "",
  company: "",
  phone: "",
  location: "",
  environment: "",
  timeline: "",
  provider: "",
  providerName: "",
  consent: false,
  website: "",
};
// R-489: without JS the brief form cannot send — a click on "Send the brief"
// reloads the page with every typed field in the query string and no delivery,
// because the form resolves to GET on its own URL. Hide the dead control (and
// its trailing space) so the no-JS page offers only the paths that work: the
// mailto: and the tel: in the notice above the form. The rules sit in
// @layer base because the site's [hidden] reset is an important declaration in
// that layer, and important declarations reverse layer order.
const noScriptContactStyle =
  "<style>@layer base{form#brief button[type=submit]{display:none !important}form#brief fieldset>button[type=submit]{margin:0 !important}}</style>";

// R-438: the brief form only works through fetch, so without JS it can never
// send. Say so and name the doors that do work.
const noScriptBriefNotice = `<p class="form-note">This form needs JavaScript to send. Without it you can still email <a href="mailto:${siteConfig.email}">${siteConfig.email}</a> or call <a href="tel:${siteConfig.phone}">${siteConfig.phoneDisplay}</a>.</p>`;

const timelineOptions = [
  { value: "no-deadline", label: "No deadline" },
  { value: "this-quarter", label: "This quarter" },
  { value: "date-event", label: "A date or event" },
  { value: "urgent", label: "Urgent - something is broken" },
];
const providerOptions = [
  { value: "in-house", label: "In-house staff" },
  { value: "msp", label: "An MSP" },
  { value: "nobody", label: "Nobody in particular" },
  { value: "complicated", label: "It’s complicated" },
];

// "Is this the hydrated client?" — server HTML keeps every door visible for
// no-JS visitors; the hydrated client snapshot switches tab hiding on.
const emptySubscribe = () => () => {};
function getClientSnapshot() {
  return true;
}
function getServerSnapshot() {
  return false;
}

// R-841: the Bookings door is gone. The URL hash still drives the two
// anchors that exist (#brief on the form, #agent on the disclosure), and the
// legacy #book / #book-panel hashes from the old two-door console land on the
// form so old shared links still arrive somewhere real.
function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}
function getHashSnapshot() {
  return window.location.hash.replace("#", "");
}
function getServerHashSnapshot() {
  return "";
}
const hashTargetIds: Record<string, string> = {
  brief: "brief",
  agent: "agent",
};

// R-373/R-841: a direct load can name a panel id instead of the anchor
// (#brief-panel), and the retired Bookings door's hashes (#book, #book-panel)
// still arrive from old shared links — everything lands on the form.
function hashTarget(hash: string): string | undefined {
  const name = hash.replace("#", "");
  const legacy: Record<string, string> = {
    "book-panel": "brief",
    "brief-panel": "brief",
    book: "brief",
  };
  return hashTargetIds[name] ?? legacy[name];
}

function alignHashTarget(hash: string) {
  const id = hashTarget(hash);
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  const header = document.querySelector<HTMLElement>(".site-header");
  const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
  // R-622 review fix: 16 px of clearance lost up to 0.3 px to fractional
  // scroll rounding (15.7 at 1440x900), so ask for one extra pixel.
  const top =
    window.scrollY + target.getBoundingClientRect().top - headerBottom - 17;
  window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
}

export function ContactPageClient() {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [reference, setReference] = useState("");
  // R-77: the form was browser-native-only — no inline error, no aria-invalid,
  // no announcement. Errors are now owned by the component so each one can be
  // associated with its field and focused.
  const [errors, setErrors] = useState<FormErrors>({});
  // R-326: an error that only appears after submit leaves a blurred empty
  // required field silent. Validation now also runs on blur and announces the
  // message through a polite live region, so a keyboard or screen-reader pass
  // hears it without submitting.
  const [announcement, setAnnouncement] = useState("");
  const [sentAt, setSentAt] = useState("");
  // Tabs were a progressive enhancement over the two-door console; the brief
  // form is now the only path (R-841), so `enhanced` only gates the scroll
  // alignment for direct #brief / #agent loads.
  const enhanced = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const hashDoor = useSyncExternalStore(
    subscribeToHash,
    getHashSnapshot,
    getServerHashSnapshot,
  );
  // The agent path is guidance, not a conversation door: #agent still deep
  // links to it, but it renders as a disclosure below the form so it does
  // not carry the same weight as the path a person actually chooses.
  const agentFromHash = hashTarget(hashDoor) === "agent";
  // R-98: the summary toggles the disclosure itself. Toggling it used to be a
  // native open/close; with the body rendered by CSS the state has to be ours,
  // and it must not move the door — switching doors here collapsed a panel
  // above the summary and scrolled the page (887 px at 390).
  const [agentExpanded, setAgentExpanded] = useState(false);
  const agentOpen = agentFromHash || agentExpanded;

  // A direct load of /contact/#brief (bookmark, shared link, new tab) is
  // positioned by the browser before hydration. Once the tab shell hides the
  // inactive doors the document above the target shrinks, so the target ends
  // up under the sticky header. Re-align after hydration and once late layout
  // (fonts, media) settles. Clicking a door tab still uses pushState and does
  // not scroll.
  useEffect(() => {
    if (!enhanced) return;
    if (!window.location.hash) return;
    // Direct loads, pasted links and back/forward align, including the
    // second pass after late layout settles that R-42 needs.
    const align = () => {
      alignHashTarget(window.location.hash);
    };
    align();
    const frame = requestAnimationFrame(align);
    window.addEventListener("load", align);
    window.addEventListener("hashchange", align);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", align);
      window.removeEventListener("hashchange", align);
    };
  }, [enhanced, hashDoor]);

  // R-98/R-841: the agent disclosure visibility is a CSS decision keyed on the
  // flag the pre-paint script in the root layout sets. Keep it in step with the
  // live state so hydration changes nothing that was not already painted.
  useEffect(() => {
    // Only after the client snapshot is live: during hydration hashDoor is the
    // server value ("") and writing it would briefly close the agent panel the
    // pre-paint script had already opened (that was the 0.52 CLS at 390).
    if (!enhanced) return;
    document.documentElement.dataset.agent = agentOpen ? "open" : "closed";
    // R-282: keep the real disclosure state in step with the body the CSS
    // shows. Without this the server-rendered `open` attribute stayed true
    // forever, so AT announced "expanded" over a display:none body.
    const details = document.getElementById("agent");
    if (details instanceof HTMLDetailsElement) {
      details.open = agentOpen;
    }
  }, [agentOpen, enhanced]);

  function buildMailtoHref(values: FormState) {
    const subject = `NextGridIT brief from ${values.company || values.name || "Website visitor"}`;
    const body = [
      `What are you trying to fix: ${values.problem}`,
      `Name: ${values.name}`,
      `Email: ${values.email}`,
      `Organization: ${values.company || "Not provided"}`,
      `Phone: ${values.phone || "Not provided"}`,
      `Location: ${values.location || "Not provided"}`,
      `Environment: ${values.environment || "Not provided"}`,
      `Timeline: ${values.timeline || "Not provided"}`,
      `Current provider: ${values.provider || "Not provided"}${values.providerName ? ` - ${values.providerName}` : ""}`,
    ].join("\n");

    return `mailto:contact@nextgridit.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function requiredMessage(field: "problem" | "name" | "email"): string {
    if (field === "problem")
      return form.problem.trim()
        ? ""
        : "Add a sentence about what you’re trying to fix.";
    if (field === "name")
      return form.name.trim()
        ? ""
        : "Your name goes here — it’s how the reply gets addressed.";
    const email = form.email.trim();
    if (!email) return "Add the email address the reply should go to.";
    if (!EMAIL_PATTERN.test(email))
      return "Check the email address — the reply goes there and it needs an @.";
    return "";
  }

  // Focusing the submit button blurs the current field; validating then would
  // insert an error line under the pointer and move the button out from under
  // the click. The submit handler already validates and focuses the first
  // invalid field, so a blur onto submit is left to it.
  function handleRequiredBlur(
    field: "problem" | "name" | "email",
    related: EventTarget | null,
  ) {
    const next = related as HTMLButtonElement | null;
    if (next && next.tagName === "BUTTON" && next.type === "submit") return;
    validateField(field);
  }

  function validateField(field: "problem" | "name" | "email") {
    const message = requiredMessage(field);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
    setAnnouncement(message);
    return message;
  }

  function clearFieldError(field: keyof FormErrors) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const nextErrors: FormErrors = {};
    if (!form.problem.trim())
      nextErrors.problem = "Add a sentence about what you’re trying to fix.";
    if (!form.name.trim())
      nextErrors.name = "Your name goes here — it’s how the reply gets addressed.";
    const email = form.email.trim();
    if (!email)
      nextErrors.email = "Add the email address the reply should go to.";
    else if (!EMAIL_PATTERN.test(email))
      nextErrors.email =
        "Check the email address — the reply goes there and it needs an @.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = (["problem", "name", "email"] as const).find(
        (field) => nextErrors[field],
      );
      setAnnouncement(firstInvalid ? nextErrors[firstInvalid] ?? "" : "");
      if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      return;
    }
    setAnnouncement("");

    setStatus("sending");

    try {
      const params = new URLSearchParams(window.location.search);
      const attribution = {
        landingPage: `${window.location.pathname}${window.location.search}`,
        referrer: document.referrer,
        utmCampaign: params.get("utm_campaign") ?? "",
        utmContent: params.get("utm_content") ?? "",
        utmMedium: params.get("utm_medium") ?? "",
        utmSource: params.get("utm_source") ?? "",
        utmTerm: params.get("utm_term") ?? "",
      };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, ...attribution }),
        signal: AbortSignal.timeout(20000),
      });
      const payload = await response.json();
      if (!response.ok || payload.ok !== true)
        throw new Error("Delivery failed");
      setReference(typeof payload.reference === "string" ? payload.reference : "");
      setSentAt(
        new Date().toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      );
      setStatus("sent");
      setForm(initialFormState);
      trackEvent("form_submit", { reference: typeof payload.reference === "string" ? payload.reference : "" });
    } catch {
      setStatus("error");
      trackEvent("form_error");
    }
  }

  return (
    <div className="page-shell container">
      {/* R-454: visible counterpart of the page's BreadcrumbList schema. */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Contact</span>
      </nav>
      <PageIntro
        eyebrow="Contact"
        title="You talk to Ben."
        accent="Not a call center."
        description="Send a structured brief and you’ll hear back from Ben within one business week. Prefer to talk now? Call — the number is right below the form. AI assistants get their own guidance at the bottom of the page."
      />
      <noscript
        dangerouslySetInnerHTML={{ __html: noScriptContactStyle }}
      />
      <div className="contact-layout">
        <div className="contact-panels">
          <div id="brief-panel">
            <p className="contact-door-intro">
              If you’d rather write than talk, this is the path. Tell us what
              you’re trying to fix and a bit about the environment - that’s
              enough to start. No phone tag; the brief is enough for a real
              first answer.
            </p>
            <p className="form-note contact-door-intro">
              Takes about five minutes. Only three fields are required.
            </p>
            <noscript
              dangerouslySetInnerHTML={{ __html: noScriptBriefNotice }}
            />
            <form
              id="brief"
              className="contact-form"
              onSubmit={handleSubmit}
              aria-busy={status === "sending"}
              noValidate
            >
              <p className="form-live" aria-live="polite" aria-atomic="true">
                {announcement}
              </p>
              <p>
                Tell us what you’re trying to fix and a bit about the
                environment - that’s enough to start. Required fields are
                marked below.
              </p>
              {(errors.problem || errors.name || errors.email) && (
                <div role="alert" className="form-error-summary">
                  <p style={errorTextStyle}>
                    Check the highlighted fields before sending:
                  </p>
                  <ul className="form-note">
                    {errors.problem && <li>{errors.problem}</li>}
                    {errors.name && <li>{errors.name}</li>}
                    {errors.email && <li>{errors.email}</li>}
                  </ul>
                </div>
              )}
              <fieldset disabled={status === "sending"}>
                <div hidden aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(event) =>
                      setForm({ ...form, website: event.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="problem">
                    What are you trying to fix? <span>Required</span>
                  </label>
                  <textarea
                    id="problem"
                    name="problem"
                    required
                    maxLength={5000}
                    value={form.problem}
                    onChange={(event) => {
                      setForm({ ...form, problem: event.target.value });
                      clearFieldError("problem");
                    }}
                    onBlur={(event) => handleRequiredBlur("problem", event.relatedTarget)}
                    className="theme-input"
                    aria-describedby={
                      errors.problem ? "problem-help problem-error" : "problem-help"
                    }
                    aria-invalid={errors.problem ? true : undefined}
                    placeholder="A sentence or two is plenty. Example: &quot;We’re stuck with an MSP that doesn’t answer, and we’re not sure what we even own anymore.&quot;"
                  />
                  <p id="problem-help" className="form-note">
                    The more specific, the better the first answer. If you’re
                    mid-emergency, call instead.
                  </p>
                  {errors.problem && (
                    <p id="problem-error" className="form-note" style={errorTextStyle}>
                      {errors.problem}
                    </p>
                  )}
                </div>
                <div className="form-field">
                  <label htmlFor="name">
                    Your name <span>Required</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={120}
                    required
                    value={form.name}
                    onChange={(event) => {
                      setForm({ ...form, name: event.target.value });
                      clearFieldError("name");
                    }}
                    onBlur={(event) => handleRequiredBlur("name", event.relatedTarget)}
                    className="theme-input"
                    placeholder="Your name"
                    aria-describedby={errors.name ? "name-error" : undefined}
                    aria-invalid={errors.name ? true : undefined}
                  />
                  {errors.name && (
                    <p id="name-error" className="form-note" style={errorTextStyle}>
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="form-field">
                  <label htmlFor="email">
                    Email address <span>Required</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={320}
                    required
                    value={form.email}
                    onChange={(event) => {
                      setForm({ ...form, email: event.target.value });
                      clearFieldError("email");
                    }}
                    onBlur={(event) => handleRequiredBlur("email", event.relatedTarget)}
                    className="theme-input"
                    placeholder="you@yourcompany.com"
                    aria-describedby={errors.email ? "email-error" : undefined}
                    aria-invalid={errors.email ? true : undefined}
                  />
                  {errors.email && (
                    <p id="email-error" className="form-note" style={errorTextStyle}>
                      {errors.email}
                    </p>
                  )}
                  <p className="form-note">
                    This is where the reply goes.
                  </p>
                </div>
                <details className="form-details">
                  <summary>Add context — all optional</summary>
                  <div className="form-details-body">
                    <div className="form-field">
                      <label htmlFor="company">
                        Organization <span>Optional</span>
                      </label>
                      <input
                        id="company"
                        name="company"
                        type="text"
                        autoComplete="organization"
                        maxLength={200}
                        value={form.company}
                        onChange={(event) =>
                          setForm({ ...form, company: event.target.value })
                        }
                        className="theme-input"
                        placeholder="Your business or organization"
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="phone">
                        Phone <span>Optional</span>
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={40}
                        value={form.phone}
                        onChange={(event) =>
                          setForm({ ...form, phone: event.target.value })
                        }
                        className="theme-input"
                        placeholder="(864) 555-0100"
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="location">
                        Where are you? <span>Optional</span>
                      </label>
                      <input
                        id="location"
                        name="location"
                        type="text"
                        autoComplete="address-level2"
                        maxLength={120}
                        value={form.location}
                        onChange={(event) =>
                          setForm({ ...form, location: event.target.value })
                        }
                        className="theme-input"
                        placeholder="City - Seneca, Greenville, elsewhere?"
                      />
                      <p className="form-note">
                        Remote and scoped on-site work from Seneca, serving Greenville, Spartanburg, Anderson, Pickens and Oconee counties; remote work has no radius.
                      </p>
                    </div>
                    <div className="form-field">
                      <label htmlFor="environment">
                        What does the environment look like?{" "}
                        <span>Optional</span>
                      </label>
                      <textarea
                        id="environment"
                        name="environment"
                        maxLength={2000}
                        value={form.environment}
                        onChange={(event) =>
                          setForm({ ...form, environment: event.target.value })
                        }
                        className="theme-input"
                        placeholder="Roughly: people, offices, servers or cloud, the line-of-business apps you can’t live without. &quot;I don’t know&quot; is a valid answer."
                      />
                      <p className="form-note">
                        Whatever you know is useful. Not knowing is normal -
                        that’s what discovery is for.
                      </p>
                    </div>
                    <div className="form-field">
                      <label htmlFor="timeline">
                        Is something driving the timing? <span>Optional</span>
                      </label>
                      <select
                        id="timeline"
                        name="timeline"
                        value={form.timeline}
                        onChange={(event) =>
                          setForm({ ...form, timeline: event.target.value })
                        }
                        className="theme-input"
                      >
                        <option value="">Select an option (optional)</option>
                        {timelineOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <p className="form-note">
                        Urgent means someone is down today. If it’s a security
                        incident in progress, call - don’t wait on a form.
                      </p>
                    </div>
                    <div className="form-field">
                      <label htmlFor="provider">
                        Who handles IT today? <span>Optional</span>
                      </label>
                      <select
                        id="provider"
                        name="provider"
                        value={form.provider}
                        onChange={(event) =>
                          setForm({ ...form, provider: event.target.value })
                        }
                        className="theme-input"
                      >
                        <option value="">Select an option (optional)</option>
                        {providerOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <p className="form-note">
                        Names are optional. If the relationship is ending, the{" "}
                        <Link href="/services/msp-transition/">
                          MSP transition
                        </Link>{" "}
                        page describes how exits work.
                      </p>
                    </div>
                    {form.provider && (
                      <div className="form-field">
                        <label htmlFor="providerName">
                          Add a name if you want it considered{" "}
                          <span>Optional</span>
                        </label>
                        <input
                          id="providerName"
                          name="providerName"
                          type="text"
                          maxLength={120}
                          value={form.providerName}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              providerName: event.target.value,
                            })
                          }
                          className="theme-input"
                          placeholder="Current provider or MSP name"
                        />
                      </div>
                    )}
                  </div>
                </details>
                <p className="form-note form-warning">
                  <strong>Please don’t send sensitive data in this form.</strong>{" "}
                  No passwords, access keys, or credentials. No Social Security
                  numbers, tax IDs, or bank details. No client or patient
                  records - no matter how relevant they feel. Describe the
                  problem in plain language; the sensitive details come later,
                  inside a proper engagement with the paperwork that protects
                  them. Read the <Link href="/privacy/">privacy policy</Link>.
                </p>
                <div className="form-field form-consent">
                  <label htmlFor="consent" className="form-checkbox">
                    <input
                      id="consent"
                      name="consent"
                      type="checkbox"
                      checked={form.consent}
                      onChange={(event) =>
                        setForm({ ...form, consent: event.target.checked })
                      }
                    />
                    <span>
                      Email me occasional updates about NextGridIT services.
                    </span>
                  </label>
                  <p className="form-note">
                    Optional and unchecked by default - your reply does not
                    depend on it.
                  </p>
                </div>
                <button type="submit" className="button-primary w-full">
                  {status === "sending" ? "Sending your brief…" : "Send the brief"}
                  <IconArrowRight size={18} aria-hidden="true" />
                </button>
              </fieldset>
              {status === "sent" && (
                <div role="status" className="form-message">
                  <strong>We received your brief.</strong>
                  {reference && (
                    <p>
                      Your reference is <code>{reference}</code>.
                    </p>
                  )}
                  <p>
                    You’ll hear back within one business week. What happens
                    between now and then:
                  </p>
                  <ol>
                    <li>Ben reads the brief - the actual brief, not a summary.</li>
                    <li>
                      You get a reply with questions or a proposed next step: a
                      call, a scoped assessment, or a straight answer that this
                      isn’t the right fit.
                    </li>
                    <li>
                      If it’s a fit, you see a scope and a price before any work
                      starts.
                    </li>
                  </ol>
                  {sentAt && (
                    <p>
                      Received {sentAt}. If the reply doesn’t arrive within the
                      window, check your spam folder; adding contact@nextgridit.com
                      to your safe list now keeps it from getting lost.
                    </p>
                  )}
                </div>
              )}
              {status === "error" && (
                <div role="alert" className="form-message">
                  We couldn’t confirm delivery. Your brief is still here -
                  nothing you typed is lost. Try again, or{" "}
                  <a href={buildMailtoHref(form)}>open a pre-filled email</a>{" "}
                  with everything you’ve written.
                </div>
              )}
            </form>
          </div>
        </div>
        <aside className="contact-aside">
          <section>
            <p className="eyebrow mb-3">Prefer to reach out directly?</p>
            <h2>We’re easy to get in touch with.</h2>
            <a className="contact-direct" href={`mailto:${siteConfig.email}`}>
              <IconMail size={19} aria-hidden="true" />
              {siteConfig.email}
            </a>
            <a className="contact-direct" href={`tel:${siteConfig.phone}`}>
              <IconPhone size={19} aria-hidden="true" />
              {siteConfig.phoneDisplay}
            </a>
            <p className="form-note">
              Every path reaches the same person, and you’ll hear back within
              one business week.
            </p>
            {siteConfig.googleBusinessUrl && (
              <a
                className="contact-direct"
                href={siteConfig.googleBusinessUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconMapPin size={19} aria-hidden="true" />
                Find us on Google
              </a>
            )}
            {siteConfig.googleReviewUrl && (
              <a
                className="contact-direct"
                href={siteConfig.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconStar size={19} aria-hidden="true" />
                Leave a review
              </a>
            )}
          </section>
          <section>
            <h2>What happens next</h2>
            <ol>
              <li>Ben reads your brief and replies with questions or a next step.</li>
              <li>
                We talk - a working conversation about your environment,
                priorities, and fit.
              </li>
              <li>
                You see a proposed scope and clear deliverables before any work
                begins.
              </li>
            </ol>
            <Link className="text-link" href="/process/">
              More about our approach
              <IconArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
          <section>
            <h2>
              Local to the Upstate.{" "}
              <br />
              Flexible about the work.
            </h2>
            <p>
              Based in Seneca, serving Greenville, Spartanburg, Anderson, Pickens and Oconee counties. Remote work and project travel are available when the scope calls for them.
            </p>
            <Link className="text-link" href="/service-areas/">
              Explore our service areas
              <IconArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>
      {/* R-98: rendered open in the server HTML so a direct #agent load does
          not grow the document after hydration (it cost 0.52 CLS at 390). The
          body is hidden by CSS keyed on the agent flag, which reproduces the
          closed disclosure exactly; the summary still toggles it, and doing so
          updates the flag. */}
      <details
        id="agent"
        open
        className="contact-agent contact-agent-note"
      >
        <summary
          onClick={(event) => {
            // Keep the disclosure independent of the doors: the body is shown
            // by CSS keyed on the agent flag, which the pre-paint script also
            // sets for a direct #agent load, so opening it never moves the
            // panels (and never scrolls). Without scripting the click is not
            // prevented and the native disclosure works as before.
            event.preventDefault();
            setAgentExpanded((value) => !value);
          }}
        >
          <IconRobot size={18} stroke={1.5} aria-hidden="true" />
          <span>Using an AI assistant? How agents can reach us</span>
        </summary>
        <div className="contact-agent-body">
          <p>
            Agents acting for a person may send a project brief on their
            principal’s behalf, and may share the contact page, the email
            address, and the phone number. A structured booking-request
            endpoint is planned but not live yet; until it exists, the brief
            and direct contact are the paths.
          </p>
          <ul>
            <li>
              Project brief: use the form on this page with your principal’s
              name and email - the human reads it either way.
            </li>
          </ul>
          <p className="form-note">
            Please don’t send passwords, access keys, or client and patient
            records by email. Details come later, inside a proper engagement.
          </p>
        </div>
      </details>
    </div>
  );
}
