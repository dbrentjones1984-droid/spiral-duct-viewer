import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { QUOTE_FORM_ENDPOINT, QUOTE_FORM_SUBJECT, WEB3FORMS_ACCESS_KEY } from "./quote-form-config";
import "./home.css";
import {
  CATALOG_HASH,
  DW_OVAL_HASH,
  DW_ROUND_HASH,
  DWF_OVAL_HASH,
  DWF_ROUND_HASH,
  navigate,
  SITE_ABOUT_HASH,
  SITE_CONTACT_HASH,
  SITE_HOME_HASH,
  SITE_PRODUCTS_HASH,
  SITE_SUBMITTALS_HASH,
  SW_OVAL_HASH,
  SW_ROUND_HASH,
  SWF_HANGER_3D_HASH,
  SWF_OVAL_HASH,
  SWF_ROUND_HASH,
  type SitePage,
} from "@/lib/route";
import { DW_OVAL_PDF, DW_OVAL_SHEETS, DW_ROUND_PDF, DW_ROUND_SHEETS, DWF_OVAL_PDF, DWF_OVAL_SHEETS, DWF_ROUND_PDF, DWF_ROUND_SHEETS, SUBMITTAL_SHEETS, SW_OVAL_PDF, SW_OVAL_SHEETS, SW_ROUND_PDF, SW_ROUND_SHEETS, SWF_OVAL_PDF, SWF_OVAL_SHEETS, SWF_ROUND_PDF, SWF_ROUND_SHEETS } from "@/lib/sheets";

/*
 * Spiral Systems website, split into five pages (mockup): Home (#/ or empty hash), Products (#/products), About (#/about),
 * Submittals (#/submittals) and Contact (#/contact). Same look as the one-page homepage it replaces (home.css, scoped
 * under .hp), with one shared layout: top utility bar, header / nav (active link highlighted, Catalog button to
 * #/catalog), footer and the phone call bar. Catalog, sheet, PDF and 3D model routes are unchanged.
 * [Bracketed yellow boxes] are placeholders Brent still has to supply content for.
 */

const BASE = import.meta.env.BASE_URL;
const PHONE = "1-662-429-0373";
const TEL = "tel:16624290373";

/** In-app link to a route (same tab, normal history so the phone's back button returns here). */
function AppLink({ to, className, children, ariaLabel, current }: { to: string; className?: string; children: ReactNode; ariaLabel?: string; current?: boolean }) {
  return (
    <a
      href={to}
      className={className}
      aria-label={ariaLabel}
      aria-current={current ? "page" : undefined}
      onClick={(e) => {
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

const NAV: { page: SitePage; to: string; label: string }[] = [
  { page: "home", to: SITE_HOME_HASH, label: "Home" },
  { page: "products", to: SITE_PRODUCTS_HASH, label: "Products" },
  { page: "submittals", to: SITE_SUBMITTALS_HASH, label: "Submittals" },
  { page: "about", to: SITE_ABOUT_HASH, label: "About" },
  { page: "contact", to: SITE_CONTACT_HASH, label: "Contact" },
];

/** Products grid: the six product lines, each linked to its catalog page. */
const CARDS: { to: string; img: string; title: string; text: string; more: string }[] = [
  { to: SW_ROUND_HASH, img: "r_sw_round.webp", title: "Single Wall Round", text: "Galvanized spiral pipe with stock gauges by diameter.", more: "VIEW IN CATALOG →" },
  { to: SW_OVAL_HASH, img: "r_sw_oval.webp", title: "Single Wall Oval", text: "Flat oval spiral duct with nominal sizes and gauge chart.", more: "VIEW IN CATALOG →" },
  { to: DW_ROUND_HASH, img: "r_dw_round.webp", title: "Double Wall Round", text: "Insulated inner and outer wall pipe, solid or perforated liner.", more: "VIEW IN CATALOG →" },
  { to: DWF_OVAL_HASH, img: "r_oval_elbow.webp", title: "Double Wall Oval", text: "Double wall oval fittings: elbows, tees, laterals, wyes, reducers and more.", more: "VIEW IN CATALOG →" },
  { to: SWF_ROUND_HASH, img: "r_sw_tee.webp", title: "Fittings", text: "Elbows, tees, laterals, wyes, reducers, taps, caps and more, round and oval.", more: "VIEW IN CATALOG →" },
  { to: SWF_HANGER_3D_HASH, img: "r_hanger.webp", title: "Accessories", text: "Hangers and other accessories for a complete install.", more: "VIEW IN CATALOG →" },
];

function ProductCards({ cards }: { cards: typeof CARDS }) {
  return (
    <div className="cards">
      {cards.map((c) => (
        <AppLink key={c.title} to={c.to} className="card">
          <div className="card-img">
            <img src={`${BASE}home/img/${c.img}`} alt="" />
          </div>
          <h3>{c.title}</h3>
          <p>{c.text}</p>
          <span className="more">{c.more}</span>
        </AppLink>
      ))}
    </div>
  );
}

function FactsBand() {
  return (
    <section className="facts">
      <div className="wrap facts-grid">
        <div>
          <b>2</b>
          <span>Locations: Nesbit, MS &amp; Nashville, TN</span>
        </div>
        <div>
          <b>Single &amp; Double</b>
          <span>Wall Pipe and Fittings</span>
        </div>
        <div>
          <b>Round &amp; Oval</b>
          <span>Spiral Duct Profiles</span>
        </div>
        <div>
          <b>3D</b>
          <span>Interactive Catalog Models</span>
        </div>
      </div>
    </section>
  );
}

function FeaturesBand() {
  return (
    <section className="features">
      <div className="wrap feat-grid">
        <div className="feat">
          <svg viewBox="0 0 48 48">
            <path d="M24 4 42 14v20L24 44 6 34V14z M6 14l18 10 18-10 M24 24v20" />
          </svg>
          <h3>INTERACTIVE 3D CATALOG</h3>
          <p>Spec sheets and 3D models of our pipe and fittings, ready on any phone.</p>
        </div>
        <div className="feat">
          <svg viewBox="0 0 48 48">
            <path d="M12 4h17l9 9v31H12z M29 4v9h9 M18 24h14 M18 31h14 M18 38h9" />
          </svg>
          <h3>SUBMITTAL SHEETS</h3>
          <p>Fillable submittals for single wall round and double wall rectangular.</p>
        </div>
        <div className="feat">
          <svg viewBox="0 0 48 48">
            <path d="M24 44s14-13 14-25a14 14 0 0 0-28 0c0 12 14 25 14 25z M24 13a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" />
          </svg>
          <h3>TWO LOCATIONS</h3>
          <p>Nesbit, Mississippi and Nashville, Tennessee.</p>
        </div>
      </div>
    </section>
  );
}

function Locations() {
  return (
    <div className="locs">
      <div>
        <h4>Main Office · Nesbit, MS</h4>
        <p>
          860 Old Hwy 51 North
          <br />
          P.O. Box 513
          <br />
          Nesbit, MS 38651
        </p>
      </div>
      <div>
        <h4>Nashville, TN</h4>
        <p>
          399 Old Hickory Blvd
          <br />
          Old Hickory, TN 37138
        </p>
      </div>
    </div>
  );
}

/** Inner page header: breadcrumb, title and a one-line intro, in the hero banner's look. */
function PageHead({ title, intro }: { title: string; intro: string }) {
  return (
    <section className="page-head">
      <div className="wrap">
        <p className="crumb">
          <AppLink to={SITE_HOME_HASH}>Home</AppLink> <span>/</span> {title}
        </p>
        <h1>{title}</h1>
        <p className="page-intro">{intro}</p>
      </div>
    </section>
  );
}

function SiteLayout({ page, children, footer = false }: { page: SitePage; children: ReactNode; footer?: boolean }) {
  const [navOpen, setNavOpen] = useState(false);
  // Close the phone menu whenever the page changes.
  useEffect(() => setNavOpen(false), [page]);
  const close = () => setNavOpen(false);

  return (
    <div className="hp">
      {/* 1. Top utility bar */}
      <div className="topbar">
        <div className="wrap topbar-in">
          <span className="tb-loc">Nesbit, MS &nbsp;•&nbsp; Nashville, TN</span>
          <span className="tb-right">
            <a href={TEL}>Phone {PHONE}</a>
          </span>
        </div>
      </div>

      {/* 2. Header / nav */}
      <header className="header">
        <div className="wrap header-in">
          <AppLink to={SITE_HOME_HASH} className="brand" ariaLabel="Spiral Systems home">
            <img src={`${BASE}splash-mark.webp`} alt="Spiral Systems Incorporated" width={720} height={358} />
          </AppLink>
          <input type="checkbox" id="navtoggle" hidden checked={navOpen} onChange={(e) => setNavOpen(e.target.checked)} />
          <nav className="nav" aria-label="Website">
            {NAV.map((n) => (
              <a
                key={n.page}
                href={n.to}
                className={page === n.page ? "active" : undefined}
                aria-current={page === n.page ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  close();
                  if (page === n.page) window.scrollTo({ top: 0, behavior: "smooth" });
                  else navigate(n.to);
                }}
              >
                {n.label}
              </a>
            ))}
            <AppLink to={CATALOG_HASH} className="nav-catalog">
              Catalog
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </AppLink>
          </nav>
          <div className="callnow">
            <small>CALL NOW</small>
            <a href={TEL}>{PHONE}</a>
          </div>
          <AppLink to={CATALOG_HASH} className="m-catalog">Catalog</AppLink>
          <label htmlFor="navtoggle" className="burger" aria-label="Menu" aria-expanded={navOpen}>
            <span></span>
            <span></span>
            <span></span>
          </label>
        </div>
      </header>

      <main>{children}</main>

      {/* Footer (Brent's redlines: only on the Contact page) */}
      {footer && (
      <footer className="footer">
        <div className="wrap foot-grid">
          <div>
            <div className="foot-logo">
              <img src={`${BASE}splash-mark.webp`} alt="Spiral Systems Incorporated" />
            </div>
            <p className="foot-tag">Quality Spiral Duct Products for Commercial, Industrial and Custom Applications.</p>
          </div>
          <div>
            <h4>COMPANY</h4>
            <AppLink to={SITE_HOME_HASH}>Home</AppLink>
            <AppLink to={SITE_SUBMITTALS_HASH}>Submittals</AppLink>
            <AppLink to={SITE_ABOUT_HASH}>About</AppLink>
            <AppLink to={SITE_CONTACT_HASH}>Contact</AppLink>
            <AppLink to={CATALOG_HASH}>Catalog</AppLink>
          </div>
          <div>
            <h4>PRODUCTS</h4>
            <AppLink to={SW_ROUND_HASH}>Single Wall Round</AppLink>
            <AppLink to={SW_OVAL_HASH}>Single Wall Oval</AppLink>
            <AppLink to={DW_ROUND_HASH}>Double Wall Round</AppLink>
            <AppLink to={DWF_OVAL_HASH}>Double Wall Oval</AppLink>
            <AppLink to={SWF_ROUND_HASH}>Fittings</AppLink>
            <AppLink to={SWF_HANGER_3D_HASH}>Accessories</AppLink>
            <AppLink to={SITE_PRODUCTS_HASH}>All Products</AppLink>
          </div>
          <div>
            <h4>CONTACT US</h4>
            <p>
              860 Old Hwy 51 North, P.O. Box 513
              <br />
              Nesbit, MS 38651
            </p>
            <p>
              399 Old Hickory Blvd
              <br />
              Old Hickory, TN 37138
            </p>
            <p>
              Phone <a className="inline" href={TEL}>{PHONE}</a>
            </p>
          </div>
        </div>
        <div className="copy">© 2026 Spiral Systems Incorporated · All Rights Reserved</div>
      </footer>
      )}

      {/* Mobile sticky call bar */}
      <div className="callbar">
        <a href={TEL}>Call {PHONE}</a>
        <AppLink to={CATALOG_HASH}>Catalog</AppLink>
      </div>
    </div>
  );
}

function ContactCta() {
  return (
    <section className="cta-band">
      <div className="wrap cta-in">
        <div>
          <h2 className="h2">Need Pricing, Submittals or Help With a Job?</h2>
          <p>Send us your sizes and quantities, or call <a className="cta-phone" href={TEL}>{PHONE}</a>.</p>
        </div>
        <div className="btns">
          <AppLink to={SITE_CONTACT_HASH} className="btn btn-light">Request a Quote</AppLink>
          <a className="btn btn-outline-light" href={TEL}>
            Call {PHONE}
          </a>
        </div>
      </div>
    </section>
  );
}

export function HomePage({ page = "home" }: { page?: SitePage }) {
  if (page === "products") return <SiteLayout page={page}><ProductsPage /></SiteLayout>;
  if (page === "about") return <SiteLayout page={page}><AboutPage /></SiteLayout>;
  if (page === "submittals") return <SiteLayout page={page}><SubmittalsPage /></SiteLayout>;
  if (page === "contact") return <SiteLayout page={page} footer><ContactPage /></SiteLayout>;
  return (
    <SiteLayout page="home">
      {/* Hero (load-screen look) */}
      <section className="hero">
        <div className="hero-frame">
          <div className="banner">
            <h1>SPIRAL DUCT PRODUCTS</h1>
          </div>
          <p className="lines">ROUND • OVAL • FITTINGS • ACCESSORIES • CUSTOM FABRICATION</p>
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h2>
                Spiral Pipe &amp; Fittings, <span>Single &amp; Double Wall</span>
              </h2>
              <p className="tag">
                Quality Spiral Duct Products
                <br />
                for Commercial, Industrial and Custom Applications
              </p>
              <p className="hero-p">
                Round and oval spiral pipe, fittings, double wall duct, manifolding, accessories and custom fabrication, from our locations in Nesbit, Mississippi
                and Nashville, Tennessee.
              </p>
              <div className="btns">
                <AppLink to={CATALOG_HASH} className="btn btn-primary">Open the Product Catalog</AppLink>
                <AppLink to={SITE_CONTACT_HASH} className="btn btn-ghost">Request a Quote</AppLink>
              </div>
            </div>
            <div className="hero-photo">
              <img src={`${BASE}splash-photo.webp`} alt="Galvanized spiral pipe, elbow, reducer and tee" width={1080} height={716} />
            </div>
          </div>
          <div className="addr-row">
            <p>
              860 Old Hwy 51 North
              <br />
              Nesbit, MS 38651
            </p>
            <i></i>
            <p>
              399 Old Hickory Blvd
              <br />
              Old Hickory, TN 37138
            </p>
            <i></i>
            <p>
              Phone
              <br />
              <a className="addr-phone" href={TEL}>{PHONE}</a>
            </p>
          </div>
        </div>
      </section>

      {/* Quick highlights */}
      <FactsBand />
      <FeaturesBand />

      <ContactCta />
    </SiteLayout>
  );
}

function ProductsPage() {
  return (
    <>
      <PageHead title="Products" intro="Single and double wall spiral pipe, round and oval, fittings, manifolding, accessories and custom fabrication." />
      <section className="products">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <p className="eyebrow">OUR PRODUCTS</p>
              <h2 className="h2">
                Spiral Pipe, Fittings
                <br />
                &amp; Accessories
              </h2>
            </div>
            <p className="sec-intro">Every product line below is in our online catalog, with spec sheets and interactive 3D models you can open right on your phone.</p>
          </div>
          <ProductCards cards={CARDS} />
          <div className="center">
            <AppLink to={CATALOG_HASH} className="btn btn-primary btn-lg">Open the Full Catalog</AppLink>
          </div>
        </div>
      </section>
      <ContactCta />
    </>
  );
}

function AboutPage() {
  return (
    <>
      <PageHead title="About Us" intro="Spiral Systems Incorporated · Nesbit, Mississippi and Old Hickory, Tennessee." />
      <section className="about">
        <div className="wrap about-grid">
          <div>
            <p className="eyebrow">ABOUT US</p>
            <h2 className="h2">Spiral Systems Incorporated</h2>
            <p>
              Spiral Systems manufactures spiral ductwork for commercial, industrial and custom applications: single wall and double wall round and oval pipe, a
              full line of fittings, manifolding, accessories and custom fabrication.
            </p>
            <p>We serve customers from two locations: our main office in Nesbit, Mississippi, and our Nashville-area shop in Old Hickory, Tennessee.</p>
            <p className="ph">[About story placeholder: company history, years in business, shop capabilities and equipment. Brent to supply.]</p>
            <AppLink to={SITE_CONTACT_HASH} className="btn btn-primary">Contact Us</AppLink>
          </div>
          <div className="about-media">
            <div className="am-big">
              <img src={`${BASE}home/img/r_oval_elbow.webp`} alt="Oval gored elbow (3D model from the catalog)" />
            </div>
            <div className="am-small">
              <img src={`${BASE}splash-mark.webp`} alt="Spiral Systems logo" />
            </div>
          </div>
        </div>
      </section>
      <section className="about-locs">
        <div className="wrap">
          <p className="eyebrow center-t">OUR LOCATIONS</p>
          <h2 className="h2 center-t">Two Locations</h2>
          <div className="loc-cards">
            <div className="loc-card">
              <h3>Main Office · Nesbit, MS</h3>
              <p>
                860 Old Hwy 51 North
                <br />
                P.O. Box 513
                <br />
                Nesbit, MS 38651
              </p>
            </div>
            <div className="loc-card">
              <h3>Nashville, TN</h3>
              <p>
                399 Old Hickory Blvd
                <br />
                Old Hickory, TN 37138
              </p>
            </div>
          </div>
          <p className="center-t loc-phone">
            Phone <a href={TEL}>{PHONE}</a>
          </p>
        </div>
      </section>
      <ContactCta />
    </>
  );
}

const CATALOG_DOCS: { title: string; kind: string; to: string; pdf: { href: string; fileName: string; sizeLabel: string }; img: string }[] = [
  { title: "Single Wall Round Duct", kind: `Spiral duct · sheets 1-${SW_ROUND_SHEETS.length}`, to: SW_ROUND_HASH, pdf: SW_ROUND_PDF, img: "sheets/single-wall-round-1.webp" },
  { title: "Single Wall Oval Duct", kind: `Spiral duct · sheets 1-${SW_OVAL_SHEETS.length}`, to: SW_OVAL_HASH, pdf: SW_OVAL_PDF, img: "sheets/single-wall-oval-1.webp" },
  { title: "Single Wall Round Fittings", kind: `Fittings · sheets 1-${SWF_ROUND_SHEETS.length}`, to: SWF_ROUND_HASH, pdf: SWF_ROUND_PDF, img: "sheets/single-wall-round-fittings-1.webp" },
  { title: "Single Wall Oval Fittings", kind: `Fittings · sheets 1-${SWF_OVAL_SHEETS.length}`, to: SWF_OVAL_HASH, pdf: SWF_OVAL_PDF, img: "sheets/single-wall-oval-fittings-1.webp" },
  { title: "Double Wall Round Duct", kind: `Spiral pipe · sheets 1-${DW_ROUND_SHEETS.length}`, to: DW_ROUND_HASH, pdf: DW_ROUND_PDF, img: "sheets/double-wall-round-1.webp" },
  { title: "Double Wall Oval Duct", kind: `Spiral pipe · sheets 1-${DW_OVAL_SHEETS.length}`, to: DW_OVAL_HASH, pdf: DW_OVAL_PDF, img: "sheets/double-wall-oval-1.webp" },
  { title: "Double Wall Round Fittings", kind: `Fittings · sheets 1-${DWF_ROUND_SHEETS.length}`, to: DWF_ROUND_HASH, pdf: DWF_ROUND_PDF, img: "sheets/double-wall-round-fittings-1.webp" },
  { title: "Double Wall Oval Fittings", kind: `Fittings · sheets 1-${DWF_OVAL_SHEETS.length}`, to: DWF_OVAL_HASH, pdf: DWF_OVAL_PDF, img: "sheets/double-wall-oval-fittings-1.webp" },
];

function SubmittalsPage() {
  return (
    <>
      <PageHead title="Submittals" intro="Catalog sheets and fillable submittal sheets, ready to view or download." />
      <section className="submittals">
        <div className="wrap">
          <h2 className="h2 center-t">Catalog Sheets</h2>
          <div className="u-line"></div>
          <div className="doc-grid">
            {CATALOG_DOCS.map((d) => (
              <div className="doc" key={d.title}>
                <AppLink to={d.to} className="doc-thumb" ariaLabel={`View ${d.title} sheets`}>
                  <img src={`${BASE}${d.img}`} alt={`${d.title} sheet 1`} loading="lazy" />
                </AppLink>
                <div className="doc-body">
                  <h3>{d.title}</h3>
                  <p>
                    {d.kind} · PDF {d.pdf.sizeLabel}
                  </p>
                  <div className="doc-btns">
                    <AppLink to={d.to} className="btn btn-primary sm-solid">View Sheets</AppLink>
                    <a className="btn btn-ghost sm-ghost" href={d.pdf.href} download={d.pdf.fileName}>
                      Download PDF
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <h2 className="h2 center-t mt">Submittal Sheets</h2>
          <div className="u-line"></div>
          <div className="sub-grid">
            {SUBMITTAL_SHEETS.map((s) => (
              <div className="sub" key={s.id}>
                <div className="sub-ic">PDF</div>
                <div>
                  <h3>{s.title}</h3>
                  <p>Fillable PDF · {s.sizeLabel}</p>
                </div>
                <div className="doc-btns">
                  <a className="btn btn-ghost sm-ghost" href={s.href} target="_blank" rel="noopener">
                    View
                  </a>
                  <a className="btn btn-primary sm-solid" href={s.href} download={s.fileName}>
                    Download
                  </a>
                </div>
              </div>
            ))}
          </div>

          <h2 className="h2 center-t mt">Project Gallery</h2>
          <div className="u-line"></div>
          <div className="gallery">
            {[0, 1, 2, 3].map((i) => (
              <div className="g-ph" key={i}>
                [Project photo placeholder]
              </div>
            ))}
          </div>
        </div>
      </section>
      <ContactCta />
    </>
  );
}

type QuoteStatus = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; text: string } | { kind: "invalid"; text: string };

/** Attachments on the quote form: PDF or JPEG only. */
const ATTACH_EXT = /\.(pdf|jpe?g)$/i;
const ATTACH_MAX_BYTES = 20 * 1024 * 1024; // total size of all attachments

function ContactPage() {
  const [status, setStatus] = useState<QuoteStatus>({ kind: "idle" });
  const [files, setFiles] = useState<File[]>([]);

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.currentTarget.files ?? []);
    const bad = picked.filter((f) => !ATTACH_EXT.test(f.name));
    if (bad.length) {
      e.currentTarget.value = "";
      setFiles([]);
      setStatus({ kind: "invalid", text: "Please attach PDF or JPEG files only." });
      return;
    }
    if (picked.reduce((n, f) => n + f.size, 0) > ATTACH_MAX_BYTES) {
      e.currentTarget.value = "";
      setFiles([]);
      setStatus({ kind: "invalid", text: "Attachments are too large (20 MB total max). Please call " + PHONE + " to send large files." });
      return;
    }
    setFiles(picked);
    if (status.kind === "invalid") setStatus({ kind: "idle" });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "").trim();

    // Spam protection: bots fill the hidden "botcheck" field; quietly ignore those submissions.
    if (get("botcheck")) return;

    // Name is required, plus at least one way to reach the visitor (phone or email).
    if (!get("name")) {
      setStatus({ kind: "invalid", text: "Please enter your name." });
      (form.elements.namedItem("name") as HTMLInputElement | null)?.focus();
      return;
    }
    if (!get("phone") && !get("email")) {
      setStatus({ kind: "invalid", text: "Please enter a phone number or email so we can get back to you." });
      (form.elements.namedItem("phone") as HTMLInputElement | null)?.focus();
      return;
    }
    const emailEl = form.elements.namedItem("email") as HTMLInputElement | null;
    if (get("email") && emailEl && !emailEl.checkValidity()) {
      setStatus({ kind: "invalid", text: "Please check the email address." });
      emailEl.focus();
      return;
    }

    const data = {
      name: get("name"),
      company: get("company"),
      phone: get("phone"),
      email: get("email"),
      job_location: get("job_location"),
      product_type: get("product_type"),
      details: get("details"),
      include_submittals: fd.get("include_submittals") ? "yes" : "no",
    };

    // Not connected yet (tech guy has not filled in the settings): stay quiet, show nothing (per Brent).
    if (!QUOTE_FORM_ENDPOINT && !WEB3FORMS_ACCESS_KEY) {
      setStatus({ kind: "idle" });
      return;
    }

    setStatus({ kind: "sending" });
    try {
      let ok = false;
      if (QUOTE_FORM_ENDPOINT) {
        // multipart/form-data so the attachments (PDF / JPEG) upload with the fields.
        const body = new FormData();
        for (const [k, v] of Object.entries(data)) body.append(k, v);
        for (const f of files) body.append("attachment[]", f, f.name);
        if (get("botcheck")) body.append("botcheck", "1");
        const res = await fetch(QUOTE_FORM_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body });
        ok = res.ok;
      } else {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: WEB3FORMS_ACCESS_KEY, subject: QUOTE_FORM_SUBJECT, from_name: "Spiral Systems Website", ...data }),
        });
        const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
        ok = res.ok && json?.success !== false;
      }
      if (ok) {
        setStatus({ kind: "sent" });
        form.reset();
        setFiles([]);
      } else {
        setStatus({ kind: "error", text: "Sorry, your request could not be sent." });
      }
    } catch {
      setStatus({ kind: "error", text: "Sorry, your request could not be sent." });
    }
  }

  const sending = status.kind === "sending";

  return (
    <>
      <PageHead title="Contact" intro="Get pricing, submittals or help with a job." />
      <section className="contact">
        <div className="wrap contact-grid">
          <div className="quote-wrap">
            <div className="quote-bg"></div>
            {/* Sending is set up in ./quote-form-config.ts (see app-source/TECH-HANDOFF.md). Until then SEND REQUEST does nothing visible. */}
            <form className="quote" onSubmit={onSubmit} noValidate>
              <h3>REQUEST A QUOTE</h3>
              {/* Honeypot: hidden from people, filled in by spam bots. */}
              <input type="checkbox" name="botcheck" className="quote-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div className="row2">
                <input name="name" placeholder="Name" aria-label="Name" autoComplete="name" required />
                <input name="company" placeholder="Company" aria-label="Company" autoComplete="organization" />
              </div>
              <div className="row2">
                <input type="tel" name="phone" placeholder="Phone" aria-label="Phone" autoComplete="tel" />
                <input type="email" name="email" placeholder="Email" aria-label="Email" autoComplete="email" />
              </div>
              <input name="job_location" placeholder="Job name / location" aria-label="Job name / location" />
              <select name="product_type" defaultValue="" aria-label="Product type">
                {["Product type", "Single wall round", "Single wall oval", "Double wall round", "Double wall oval", "Fittings", "Manifolding", "Accessories", "Custom fabrication"].map((o) => (
                  <option key={o} value={o === "Product type" ? "" : o}>
                    {o}
                  </option>
                ))}
              </select>
              <textarea name="details" placeholder="Sizes, quantities, gauge, notes" aria-label="Sizes, quantities, gauge, notes"></textarea>
              <div className="quote-attach">
                <label className="quote-file">
                  <span className="quote-file-btn">CHOOSE FILES</span>
                  <span className="quote-file-text">{files.length ? files.map((f) => f.name).join(", ") : "Attach drawings or list (PDF or JPEG)"}</span>
                  <input type="file" name="attachment" accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" multiple onChange={onFiles} aria-label="Attach drawings or list (PDF or JPEG)" />
                </label>
              </div>
              <label className="chk">
                <input type="checkbox" name="include_submittals" value="yes" /> Include submittal sheets
              </label>
              <button type="submit" disabled={sending}>
                {sending ? "SENDING…" : "SEND REQUEST"}
              </button>
              {status.kind !== "idle" && status.kind !== "sending" && (
                <p className={"quote-status" + (status.kind === "sent" ? " ok" : "")} role="status" aria-live="polite">
                  {status.kind === "sent" && <>Thank you — your request was sent. We’ll get back to you soon.</>}
                  {status.kind === "invalid" && <>{status.text}</>}
                  {status.kind === "error" && (
                    <>
                      {status.text} Please call <a href={TEL}>{PHONE}</a>.
                    </>
                  )}
                </p>
              )}
            </form>
          </div>
          <div className="contact-copy">
            <p className="eyebrow">CONTACT US</p>
            <h2 className="h2">
              Get Pricing, Submittals
              <br />
              or Help With a Job
            </h2>
            <p>Call either location, or send us your sizes and quantities and we’ll get back to you.</p>
            <ul className="checks">
              <li>Single wall &amp; double wall, round &amp; oval</li>
              <li>Submittal sheets available</li>
              <li>Custom fabrication to your drawings</li>
            </ul>
            <Locations />
            <p className="phones">
              Phone <a href={TEL}>{PHONE}</a>
            </p>
            <a className="btn btn-dark" href={TEL}>
              CALL NOW
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
