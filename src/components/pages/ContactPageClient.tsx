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
import { BookingLink } from "@/components/content/BookingLink";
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
// R-438: with scripting off the door tabs cannot switch, so the tab shell is
// hidden and the panels present themselves statically.
// R-568: the booking panel is *not* force-shown. The head's
// `html:not([data-door]) #book-panel` rule hides it, and the no-JS brief notice
// below already carries the working booking, mailto: and tel: doors, so the
// panel is redundant weight above the form (and with scripting off it rendered
// as a second full panel at 350x344 px).
const noScriptContactStyle =
  // R-489: without JS the brief form cannot send — a click on "Send the brief"
  // reloads the page with every typed field in the query string and no delivery,
  // because the form resolves to GET on its own URL. Hide the dead control (and
  // its trailing space) so the no-JS page offers only the doors that work: the
  // booking anchor, the mailto: and the tel: in the notice above the form. The
  // rules sit in @layer base because the site's [hidden] reset is an important
  // declaration in that layer, and important declarations reverse layer order.
  "<style>@layer base{.contact-console{display:none !important}form#brief button[type=submit]{display:none !important}form#brief fieldset>button[type=submit]{margin:0 !important}}</style>";

// R-438: the brief form only works through fetch, so without JS it can never
// send. Say so and name the doors that do work.
const noScriptBriefNotice = `<p class="form-note">This form needs JavaScript to send. Without it you can still <a href="${siteConfig.bookingUrl}">book a working session</a>, email <a href="mailto:${siteConfig.email}">${siteConfig.email}</a>, or call <a href="tel:${siteConfig.phone}">${siteConfig.phoneDisplay}</a>.</p>`;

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
const doors = [
  {
    id: "book",
    heading: "Book a working session",
    hint: "Ready to talk now",
    icon: IconCalendarCheck,
  },
  {
    id: "brief",
    heading: "Send a project brief",
    hint: "Write instead",
    icon: IconFileText,
  },
] as const;
type DoorId = (typeof doors)[number]["id"];

// "Is this the hydrated client?" — server HTML keeps every door visible for
// no-JS visitors; the hydrated client snapshot switches tab hiding on.
const emptySubscribe = () => () => {};
function getClientSnapshot() {
  return true;
}
function getServerSnapshot() {
  return false;
}

// The active door lives in the URL hash (#book / #brief / #agent): selecting a
// tab writes the hash, and the hashchange subscription drives React state.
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
// True while a door tab is switching doors: that path must not scroll, so the
// alignment pass ignores the hashchange it causes.
let switchingDoor = false;

function setDoorHash(door: DoorId | "agent") {
  // pushState changes the URL without the browser's anchor-jump side effects
  // (scrolling and moving focus to the target); the dispatched event updates
  // the React hash snapshot.
  switchingDoor = true;
  window.history.pushState(null, "", `#${door}`);
  window.dispatchEvent(new Event("hashchange"));
  switchingDoor = false;
}

// The hash names a door, but the element carrying the id is not always the
// panel itself (#book lives on the panel, #brief on the form, #agent on the
// disclosure). Direct loads also need a second alignment pass: the browser
// jumps to the target before hydration, then the tab shell hides the inactive
// panel and the document above the target shrinks, leaving it under the
// sticky header.
const doorTargetIds: Record<string, string> = {
  book: "book-panel",
  brief: "brief",
  agent: "agent",
};

// R-373: a direct load can name a panel id instead of the door (#book-panel,
// #brief-panel). Those ids carry the same meaning as their door, so normalise
// them before the active door is derived; the supported #book / #brief / #agent
// hashes are unchanged.
const panelDoorAliases: Record<string, DoorId> = {
  "book-panel": "book",
  "brief-panel": "brief",
};

function doorFromHash(hash: string): string {
  const name = hash.replace("#", "");
  return panelDoorAliases[name] ?? name;
}

function alignHashTarget(hash: string) {
  const id = doorTargetIds[doorFromHash(hash)];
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
  // True while the current hash change came from a door tab, so the scroll
  // assist skips that run (R-85).
  const doorSwitchRef = useRef(false);
  // Tabs are a progressive enhancement: the client is the only place the door
  // hash is known, so `enhanced` gates the scroll alignment below. R-98: the
  // panels themselves are hidden from the server render instead of at
  // hydration — rendering the inactive door in flow and collapsing it after
  // hydration moved every following section 368 px and cost /contact/ 0.11 CLS
  // at 390. No-JS visitors keep the written-brief door plus the two booking
  // links in the page (one of them visible).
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
  const activeDoor: DoorId = doorFromHash(hashDoor) === "book" ? "book" : "brief";
  // The agent path is guidance, not a conversation door: #agent still deep
  // links to it, but it renders as a disclosure below the console so it does
  // not carry the same weight as the two paths a person actually chooses.
  const agentFromHash = doorFromHash(hashDoor) === "agent";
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
    // A door tab sets the hash itself. That run must not scroll the document at
    // all: the panel sits below the console, so aligning it would push the tab
    // that was just activated off the top of the viewport (R-85). Direct loads,
    // pasted links and back/forward still align, including the second pass after
    // late layout settles that R-42 needs.
    const byDoorSwitch = doorSwitchRef.current;
    doorSwitchRef.current = false;
    const align = () => {
      if (switchingDoor || byDoorSwitch) return;
      alignHashTarget(window.location.hash);
    };
    if (!byDoorSwitch) align();
    const frame = requestAnimationFrame(align);
    window.addEventListener("load", align);
    window.addEventListener("hashchange", align);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", align);
      window.removeEventListener("hashchange", align);
    };
  }, [enhanced, hashDoor]);

  // R-98: the panel visibility is a CSS decision keyed on the door resolved
  // before first paint (see the door-init script in the root layout). Keep that
  // attribute in step with the live door so hydration and tab switching change
  // nothing that was not already painted.
  useEffect(() => {
    // Only after the client snapshot is live: during hydration hashDoor is the
    // server value ("") and writing it would briefly close the agent panel the
    // pre-paint script had already opened (that was the 0.52 CLS at 390).
    if (!enhanced) return;
    document.documentElement.dataset.door = activeDoor;
    document.documentElement.dataset.agent = agentOpen ? "open" : "closed";
    // R-282: keep the real disclosure state in step with the body the CSS
    // shows. Without this the server-rendered `open` attribute stayed true
    // forever, so AT announced "expanded" over a display:none body.
    const details = document.getElementById("agent");
    if (details instanceof HTMLDetailsElement) {
      details.open = agentOpen;
    }
  }, [activeDoor, agentOpen, enhanced]);

  function selectDoor(door: DoorId) {
    // Flag the switch so the alignment effect leaves the scroll position alone.
    doorSwitchRef.current = true;
    setDoorHash(door);
  }

  function handleTabKeys(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const index = doors.findIndex((door) => door.id === activeDoor);
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % doors.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + doors.length) % doors.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = doors.length - 1;
    }
    if (next === null) return;
    event.preventDefault();
    const door = doors[next];
    selectDoor(door.id);
    document.getElementById(`${door.id}-tab`)?.focus();
  }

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
        description="One page, two ways in: book a working session or send a structured brief. AI assistants get their own guidance below. Every path reaches the same person; the booking and direct email paths get a reply within one business week, and the brief form is not delivering yet."
      />
      <noscript
        dangerouslySetInnerHTML={{ __html: noScriptContactStyle }}
      />
      <div className="contact-console" role="tablist" aria-label="Ways to get in touch">
        {doors.map((door) => {
          const Icon = door.icon;
          const selected = activeDoor === door.id;
          return (
            <button
              key={door.id}
              type="button"
              role="tab"
              id={`${door.id}-tab`}
              aria-selected={selected}
              aria-controls={`${door.id}-panel`}
              tabIndex={selected ? 0 : -1}
              className="contact-tab"
              onClick={() => selectDoor(door.id)}
              onKeyDown={handleTabKeys}
            >
              <Icon size={22} stroke={1.5} aria-hidden="true" />
              <span className="contact-tab-text">
                <span className="contact-tab-heading">{door.heading}</span>
                <span className="contact-tab-hint">{door.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="contact-layout">
        <div className="contact-panels">
          <div
            role="tabpanel"
            id="book-panel"
            aria-labelledby="book-tab"
            className="contact-door"
          >
            <h2>Book a working session</h2>
            <p>
              Pick an open time on Ben’s calendar. It’s a real calendar - you
              choose the slot, you get the invite, the time is yours. An
              introductory conversation about what you need and whether
              NextGridIT is the right fit, not a troubleshooting session or a
              security assessment.
            </p>
            <div className="project-cta-actions">
              <BookingLink>Choose a time</BookingLink>
            </div>
            <p className="form-note">Opens Microsoft Bookings in a new tab.</p>
          </div>
          <div
            role="tabpanel"
            id="brief-panel"
            aria-labelledby="brief-tab"
          >
            <p className="contact-door-intro">
              If you’d rather write than talk, this is the path. Tell us what
              you’re trying to fix and a bit about the environment - that’s
              enough to start. No phone tag; the brief is enough for a real
              first answer, and the form is not delivering yet - if a send
              fails, the email link on this page carries the same brief.
            </p>
            <p className="form-note contact-door-intro">
              Takes about five minutes. Only three fields are required.
            </p>
            {/* The booking door is hidden in this state, so the brief door
                carries its own visible booking entry — same component, label
                and URL as the one in #book-panel. */}
            <div className="project-cta-actions brief-booking">
              <BookingLink>Choose a time</BookingLink>
            </div>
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
              Every path reaches the same person. The booking and email paths
              get a reply within one business week; the brief form is not
              delivering yet.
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
              <li>Ben reads your brief - by email today, and through the form once its delivery is live - and replies with questions or a next step.</li>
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
          body is hidden by CSS for the brief and book doors, which reproduces
          the closed disclosure exactly; the summary still toggles it, and
          doing so updates the door flag. */}
      {/* R-98: open in the markup so a direct #agent load has the guidance in
          the first layout; the door flag hides the body for the two
          conversation doors, which is what the closed disclosure looked like.
          The summary toggles the same flag, so it never touches the doors. */}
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
            Agents acting for a person may read and share the public booking
            link, and may send a project brief on their principal’s behalf.
            Agents may not write the calendar: nothing is booked automatically,
            and a human confirms every appointment before it lands.
          </p>
          <ul>
            <li>
              Booking link (read and share only):{" "}
              <a
                href={siteConfig.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {siteConfig.bookingUrl}
              </a>
            </li>
            <li>
              Project brief: use the form on this page with your principal’s
              name and email - the human reads it either way.
            </li>
            <li>
              A structured booking-request endpoint is planned but not live
              yet. Until it exists, the booking link and the brief are the
              paths.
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
