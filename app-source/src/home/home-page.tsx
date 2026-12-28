import { useEffect, useState, type ReactNode } from "react";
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
const CARDS: { to: string; img: string; title: string; text: string; alt: string; more: string }[] = [
  // Brent's 3x2 order: top row round duct and round fittings, bottom row oval duct and oval fittings.
  { to: SW_ROUND_HASH, img: "single-wall-round-duct.webp", title: "Single Wall Round Duct", text: "Galvanized single wall spiral pipe, round.", alt: "Stacked galvanized single wall round spiral duct", more: "VIEW IN CATALOG →" },
  { to: DW_ROUND_HASH, img: "double-wall-round-duct.webp", title: "Double Wall Round Duct", text: "Insulated double wall spiral pipe, round, with solid or perforated liner.", alt: "Stacked double wall round spiral duct with insulation between the inner and outer walls", more: "VIEW IN CATALOG →" },
  { to: SWF_ROUND_HASH, img: "round-fittings.webp", title: "Round Fittings", text: "Single wall and double wall round elbows, tees, laterals, wyes, reducers and more.", alt: "Galvanized round gored elbow", more: "VIEW IN CATALOG →" },
  { to: SW_OVAL_HASH, img: "single-wall-oval-duct.webp", title: "Single Wall Oval Duct", text: "Galvanized single wall flat oval spiral duct.", alt: "Stacked galvanized single wall flat oval spiral duct", more: "VIEW IN CATALOG →" },
  { to: DW_OVAL_HASH, img: "double-wall-oval-duct.webp", title: "Double Wall Oval Duct", text: "Insulated double wall flat oval spiral duct.", alt: "Stacked double wall flat oval spiral duct with insulation between the inner and outer walls", more: "VIEW IN CATALOG →" },
  { to: SWF_OVAL_HASH, img: "oval-fittings.webp", title: "Oval Fittings", text: "Single wall and double wall oval elbows, tees, laterals, wyes, reducers and more.", alt: "Galvanized flat oval gored elbow", more: "VIEW IN CATALOG →" },
];

function ProductCards({ cards }: { cards: typeof CARDS }) {
  return (
    <div className="cards">
      {cards.map((c) => (
        <AppLink key={c.title} to={c.to} className="card">
          <div className="card-img">
            <img src={`${BASE}home/img/${c.img}`} alt={c.alt} width={1024} height={1024} loading="lazy" />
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
          <div className="about-copy">
            <p className="eyebrow">ABOUT US</p>
            <h2 className="h2">Spiral Systems Incorporated</h2>
            <p className="about-est">
              <em>Established 1995</em>
            </p>
            <p>
              Founded in 1995, Spiral Systems Incorporated has built its reputation on quality craftsmanship, dependable service, and a
              commitment to meeting the needs of our customers.
            </p>
            <p>
              We specialize in the fabrication of spiral ductwork, fittings, and custom sheet metal products for commercial and industrial
              applications. Our products include single-wall and double-wall spiral duct, round and oval ductwork, elbows, reducers, tees, transitions, and a
              wide variety of custom fittings.
            </p>
            <p>
              With decades of fabrication experience, we understand that every project has unique requirements. Our goal is to provide accurately fabricated
              products that meet customer specifications while maintaining the quality and consistency our customers depend on.
            </p>
            <p>
              From standard ductwork to specialized custom fabrication, Spiral Systems Incorporated is committed to providing reliable products, quality
              workmanship, and exceptional customer service.
            </p>
            <p className="about-pride">
              At Spiral Systems Incorporated, we take pride in the products we manufacture and the relationships we build with our customers.
            </p>
            <p className="about-tagline">
              <em>Quality Fabrication. Dependable Service. Since 1995.</em>
            </p>
            <AppLink to={SITE_CONTACT_HASH} className="btn btn-primary">
              Contact Us
            </AppLink>
          </div>
          <div className="about-media">
            <div className="am-big am-photo">
              <img
                src={`${BASE}about-photo.webp`}
                width={1672}
                height={941}
                alt="Brushed stainless Spiral Systems Incorporated tumbler on a wood desk beside a manila folder with a flange drawing, an architectural scale ruler and a pen"
              />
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
        </div>
      </section>
      <ContactCta />
    </>
  );
}

/**
 * Mockup (mockup/quote-mailto-card): the Request a Quote card is a short intro plus an EMAIL QUOTE REQUEST button.
 * The button opens the visitor's email app with the To: address, subject and a fill-in template prefilled.
 * The quote inbox is only in the mailto: link; it is not shown as text on the page.
 */
const QUOTE_MAILTO_INBOX = "quote@spiralsystems.net";
const QUOTE_MAILTO_SUBJECT = "Quote Request — Spiral Systems";
const QUOTE_MAILTO_BODY = [
  "Hello Spiral Systems,",
  "",
  "I would like a quote. Here are my details:",
  "",
  "Name: ",
  "Company: ",
  "Phone: ",
  "Job Name / Location: ",
  "Product Type: ",
  "Sizes / Quantities / Notes: ",
  "",
  "Please attach any drawings, takeoffs or lists (PDF or JPEG) to this email.",
  "",
  "Thank you,",
].join("\r\n");
const QUOTE_MAILTO =
  "mailto:" + QUOTE_MAILTO_INBOX + "?subject=" + encodeURIComponent(QUOTE_MAILTO_SUBJECT) + "&body=" + encodeURIComponent(QUOTE_MAILTO_BODY);

function ContactPage() {
  return (
    <>
      <PageHead title="Contact" intro="Get pricing, submittals or help with a job." />
      <section className="contact">
        <div className="wrap contact-grid">
          <div className="quote-wrap">
            <div className="quote-bg"></div>
            <div className="quote quote-mail">
              <h3>REQUEST A QUOTE</h3>
              <p>Email us your sizes, quantities and job location, and attach any drawings or takeoffs (PDF or JPEG). We’ll get back to you with pricing.</p>
              <p className="quote-mail-label">Please include:</p>
              <ul className="quote-mail-list">
                <li>Name, company and phone</li>
                <li>Job name / location</li>
                <li>Product type</li>
                <li>Sizes, quantities and gauge</li>
                <li>Drawings or takeoffs (PDF or JPEG)</li>
              </ul>
              <a className="quote-mail-btn" href={QUOTE_MAILTO}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.4 2L12 12.3 19.6 7H4.4z" />
                </svg>
                EMAIL QUOTE REQUEST
              </a>
              <p className="quote-mail-note">
                Opens your email app with a ready-to-fill request. Prefer to talk? Call <a href={TEL}>{PHONE}</a>.
              </p>
            </div>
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
