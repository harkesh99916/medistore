import { StockTable, type StockRow, type StockTheme } from "./StockTable";
import { StockTableView, STOCK_PAGE_SIZE } from "./StockTableView";
import { Carousel, type CarouselSlide } from "./Carousel";
import { ProductCatalog } from "./ProductCatalog";
import { ProductCatalogView } from "./ProductCatalogView";
import type { CatalogProduct, CatalogTheme } from "./ProductCard";
import { Icon, type IconName } from "./icons";
import { telHrefFromPhone } from "@/lib/whatsapp";
import { publicBaseUrl } from "@/lib/baseUrl";

export type { StockRow } from "./StockTable";

export type PublicPharmacist = {
  id: string;
  name: string;
  qualification: string | null;
  regNumber: string;
  photoSrc: string | null;
};

/** Data every template receives — mapped from the Prisma store in page.tsx.
 * Each template renders a COMPLETE pharmacy website: its own branded navbar,
 * full-bleed section bands, shop, stock register and footer. The seven designs
 * deliberately differ in layout, not just colour, and are mobile-first. */
export type TemplateData = {
  name: string;
  slug: string;
  address: string;
  phone: string | null;
  isHospital: boolean;
  licenceNumbers: string;
  licenceValidTill?: string | null;
  licenceHolder: string;
  pharmacistName: string;
  pharmacistReg: string;
  pharmacists?: PublicPharmacist[];
  photoSrc: string | null;
  stockItems: StockRow[];
  fresh: boolean;
  /** True only when licence, pharmacist and fresh stock are all in place —
   * the "FSDA-compliant" claims are shown only then (never for incomplete or
   * stale stores). */
  compliant: boolean;
  stockLabel: string;
  /** Storefront photo: the hero background in most designs (featured in Warm). */
  shopImageSrc?: string | null;
  /** Public "Shop" catalog products (may be empty). */
  products: CatalogProduct[];
  /** Digits for WhatsApp "ADD" ordering links, or null. */
  whatsappDigits: string | null;
  /** Gallery-preview mode: render with no client components (no search box,
   * static carousel/catalog) so the preview iframe does no React hydration. */
  preview?: boolean;
};

export type TemplateKey = "classic" | "modern" | "minimal" | "bold" | "clinical" | "warm" | "royal";

export const TEMPLATES: { key: TemplateKey; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Trustworthy green local-pharmacy site with a licence card beside the hero." },
  { key: "modern", label: "Modern", description: "Bold gradient landing page with a highlights carousel and big service cards." },
  { key: "minimal", label: "Minimal", description: "Airy black-and-white editorial site — centred, lots of whitespace, pure typography." },
  { key: "bold", label: "Bold", description: "Dramatic black site with neon-green accents, a photo cover and a big stats band." },
  { key: "clinical", label: "Clinical", description: "Blue hospital-style site: info bar, quick-facts tiles and a sidebar with the register." },
  { key: "warm", label: "Warm", description: "Cosy amber apothecary with serif type, an arched shop photo and a licence certificate." },
  { key: "royal", label: "Royal", description: "Premium dark indigo-violet site with a centred glowing hero and glass panels." },
];

export const TEMPLATE_KEYS = TEMPLATES.map((t) => t.key);

export function isTemplateKey(v: string | undefined | null): v is TemplateKey {
  return !!v && (TEMPLATE_KEYS as string[]).includes(v);
}

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

function Photo({ src, alt, className }: { src: string; alt: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}

/**
 * The pharmacist's photograph, shown beside their name and registration in
 * every design — it is one of the FSDA disclosure items. Renders nothing when
 * no photo has been added. Never reused as a storefront/hero picture.
 */
function PharmacistPhoto({ d, className }: { d: TemplateData; className: string }) {
  if (!d.photoSrc) return null;
  return <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`.trim()} className={`object-cover object-top ${className}`} />;
}

/**
 * Storefront photo as the hero background, replacing the hero's flat colour.
 * `tone` matches the hero's text: "light" keeps dark text on a whitened photo,
 * "dark" keeps white text on a darkened photo. The host section must be
 * `relative overflow-hidden`, with its content in `relative z-10`.
 */
function HeroBg({ src, tone, centered = false }: { src?: string | null; tone: "light" | "dark"; centered?: boolean }) {
  if (!src) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {/* A slight blur keeps the shop recognisable while stopping signboard
          lettering from competing with the hero text. */}
      <img src={src} alt="" className="h-full w-full scale-105 object-cover blur-[2px]" />
      {/* Readability scrim — heaviest on the left where the hero text sits (so
          lettering on a shop signboard can't compete with the headline), and
          clear on the right so the photo still replaces the flat colour. */}
      {tone === "light" ? (
        <div className="absolute inset-0 bg-gradient-to-r from-white/92 via-white/80 to-white/35" />
      ) : (
        <>
          <div className={`absolute inset-0 ${centered ? "bg-slate-950/65" : "bg-slate-950/45"}`} />
          {!centered && (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/60 via-slate-950/25 to-transparent" />
          )}
        </>
      )}
    </div>
  );
}

const kind = (isHospital: boolean) => (isHospital ? "Hospital Pharmacy" : "Retail Pharmacy");
const telHref = (phone: string) => telHrefFromPhone(phone);
const getPharmacists = (d: TemplateData): PublicPharmacist[] => {
  if (d.pharmacists && d.pharmacists.length > 0) return d.pharmacists;
  if (d.pharmacistName.trim() || d.pharmacistReg.trim() || d.photoSrc) {
    return [
      {
        id: "primary",
        name: d.pharmacistName,
        qualification: null,
        regNumber: d.pharmacistReg,
        photoSrc: d.photoSrc,
      },
    ];
  }
  return [];
};
const pharmacistHeading = (d: TemplateData) =>
  getPharmacists(d).length > 1 ? "Registered Pharmacists" : "Registered Pharmacist";
const pharmacistSummary = (d: TemplateData) => {
  const list = getPharmacists(d).filter((p) => p.name.trim().length > 0);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0].name;
  return `${list[0].name} +${list.length - 1} more`;
};
const hasLicence = (d: TemplateData) => d.licenceNumbers.trim().length > 0;
const hasPharmacist = (d: TemplateData) =>
  getPharmacists(d).some((p) => p.name.trim().length > 0);
const stockStatusWord = (d: TemplateData, freshWord: string, listedWord: string, emptyWord = "Not added") =>
  d.fresh ? freshWord : d.stockItems.length > 0 ? listedWord : emptyWord;

const freshBadge = (fresh: boolean) =>
  `inline-block rounded-full px-3 py-1 text-xs font-semibold ${fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`;

/** Stock register: interactive (with search) on the real page, static in previews. */
function StockList({ d, theme }: { d: TemplateData; theme: StockTheme }) {
  return d.preview ? (
    <StockTableView items={d.stockItems.slice(0, STOCK_PAGE_SIZE)} isHospital={d.isHospital} theme={theme} allItemsCount={d.stockItems.length} />
  ) : (
    <StockTable items={d.stockItems} isHospital={d.isHospital} theme={theme} />
  );
}

/** Shop catalog: interactive tabs on the real page, static list in previews. */
function Catalog({ d, theme }: { d: TemplateData; theme: CatalogTheme }) {
  return d.preview ? (
    <ProductCatalogView products={d.products} whatsappDigits={d.whatsappDigits} theme={theme} />
  ) : (
    <ProductCatalog products={d.products} whatsappDigits={d.whatsappDigits} theme={theme} />
  );
}

/** Label/value rows that stack on phones (long licence numbers wrap instead of
 * pushing the card off-screen) and sit side by side from `sm` up. */
function InfoRows({ rows, dt, dd }: { rows: [string, string][]; dt: string; dd: string }) {
  return (
    <dl className="space-y-2.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
          <dt className={`shrink-0 ${dt}`}>{k}</dt>
          <dd className={`min-w-0 break-words sm:text-right ${dd}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const licenceRows = (d: TemplateData): [string, string][] => [
  ["Licence number(s)", d.licenceNumbers || "—"],
  ...(d.licenceValidTill?.trim() ? ([["Valid till", d.licenceValidTill.trim()]] as [string, string][]) : []),
  ["Licence holder", d.licenceHolder || "—"],
];
const pharmacistRowsFor = (p: PublicPharmacist): [string, string][] => [
  ["Name", p.name || "—"],
  ...(p.qualification?.trim() ? ([["Qualification", p.qualification.trim()]] as [string, string][]) : []),
  ["Registration no.", p.regNumber || "—"],
];
const pharmacistRows = (d: TemplateData): [string, string][] => {
  const first = getPharmacists(d)[0];
  return first
    ? pharmacistRowsFor(first)
    : [
        ["Name", "—"],
        ["Registration no.", "—"],
      ];
};

function PharmacistsBlock({
  d,
  dt,
  dd,
  photoClass,
  dividerClass,
  showPrimaryPhoto = true,
}: {
  d: TemplateData;
  dt: string;
  dd: string;
  photoClass?: string;
  dividerClass: string;
  showPrimaryPhoto?: boolean;
}) {
  const list = getPharmacists(d);
  if (list.length === 0) {
    return <InfoRows rows={pharmacistRows(d)} dt={dt} dd={dd} />;
  }
  return (
    <div className="space-y-4">
      {list.map((p, idx) => (
        <div key={p.id} className={idx > 0 ? `border-t pt-4 ${dividerClass}` : ""}>
          {p.photoSrc && photoClass && (showPrimaryPhoto || idx > 0) && (
            <Photo
              src={p.photoSrc}
              alt={`Pharmacist ${p.name}`.trim()}
              className={`mb-3 object-cover object-top ${photoClass}`}
            />
          )}
          <InfoRows rows={pharmacistRowsFor(p)} dt={dt} dd={dd} />
        </div>
      ))}
    </div>
  );
}

/* --- Store-branded navbar + footer (every design styles its own) ---------- */

type NavTheme = { bar: string; mark: string; name: string; link: string; call: string };

function StoreNav({ d, t }: { d: TemplateData; t: NavTheme }) {
  // Only include "Stock" in the text links when the right-side CTA is "Call";
  // without a phone number the CTA itself is already "Stock" (avoid duplicate).
  const links: [string, string][] = [
    ...(d.products.length ? ([["#shop", "Shop"]] as [string, string][]) : []),
    ...(d.phone ? ([["#stock", "Stock"]] as [string, string][]) : []),
    ["#licence", "Licence"],
    ["#visit", "Visit us"],
  ];
  const initial = d.name.trim().charAt(0).toUpperCase() || "+";
  return (
    <header className={`sticky top-0 z-30 ${t.bar}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="#" className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center text-sm ${t.mark}`}>{initial}</span>
          <span className={`truncate ${t.name}`}>{d.name}</span>
        </a>
        <nav className="flex shrink-0 items-center gap-1">
          {links.map(([href, label]) => (
            <a key={href} href={href} className={`hidden md:inline-block ${t.link}`}>
              {label}
            </a>
          ))}
          {d.phone ? (
            <a href={telHref(d.phone)} className={`ml-1 inline-flex items-center gap-1.5 text-sm ${t.call}`}>
              <Icon name="phone" className="h-4 w-4" /> Call
            </a>
          ) : (
            <a href="#stock" className={`ml-1 inline-flex items-center text-sm ${t.call}`}>
              Stock
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

type FootTheme = { wrap: string; muted: string; link: string; rule: string };

function StoreFooter({ d, t }: { d: TemplateData; t: FootTheme }) {
  return (
    <footer className={t.wrap}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-lg font-bold">{d.name}</p>
            {d.address && <p className={`mt-1 max-w-md break-words text-sm ${t.muted}`}>{d.address}</p>}
            {d.phone && (
              <a href={telHref(d.phone)} className={`mt-2 inline-block text-sm font-semibold ${t.link}`}>
                {d.phone}
              </a>
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a href="#stock" className={t.link}>Medicine stock</a>
            <a href="#licence" className={t.link}>Licence</a>
            <a href={`/s/${d.slug}/standee`} className={`font-semibold ${t.link}`}>Counter QR standee →</a>
          </div>
        </div>
        <div className={`mt-8 border-t pt-6 text-xs ${t.rule} ${t.muted}`}>
          <p>
            Published for UP FSDA transparency (Order FSDA/OC/2026-27/3208). This is an
            independent compliance tool and is not an official FSDA / Government of Uttar
            Pradesh portal. Data is maintained by the store; verify exact requirements with
            your district Drug Inspector.
          </p>
          <p className="mt-3">
            Website by{" "}
            {/* Absolute: on a store subdomain "/" is the store itself, not MediStore. */}
            <a href={publicBaseUrl()} className={`font-semibold ${t.link}`}>
              MediStore Compliance
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

/** Non-interactive first-slide render of the Modern carousel, for previews. */
function StaticCarousel({ slides }: { slides: CarouselSlide[] }) {
  const s = slides[0];
  if (!s) return null;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-8">
      <div className="flex items-center gap-4 sm:gap-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 sm:h-16 sm:w-16">
          <Icon name={s.icon} className="h-6 w-6 sm:h-8 sm:w-8" />
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-800 sm:text-xl">{s.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{s.text}</p>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 1. CLASSIC — trustworthy green local pharmacy, licence card beside the hero */
/* ========================================================================== */

function Classic(d: TemplateData) {
  const features: { icon: IconName; title: string; body: string }[] = [
    d.compliant
      ? { icon: "shield", title: "Licensed & FSDA-compliant", body: "Valid UP drug licence, published here for public verification." }
      : hasLicence(d)
        ? { icon: "shield", title: "Licence on record", body: "Drug licence details are published below for public verification." }
        : { icon: "shield", title: "Drug licence", body: "Licence details will appear here once added." },
    { icon: "badge", title: "Registered pharmacist", body: hasPharmacist(d) ? `${d.pharmacistName} on duty for dispensing.` : "Pharmacist details will appear here once added." },
    { icon: "pill", title: "Genuine medicines", body: "Stocked from trusted, well-known manufacturers." },
    { icon: "clipboard", title: "Transparent stock", body: `${d.stockItems.length} medicines listed with live pricing.` },
  ];

  return (
    <>
      <StoreNav
        d={d}
        t={{
          bar: "border-b border-slate-200 bg-white/95 backdrop-blur",
          mark: "rounded-lg bg-emerald-600 font-bold text-white",
          name: "text-base font-bold text-slate-900",
          link: "rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900",
          call: "rounded-lg bg-emerald-600 px-3.5 py-2 font-semibold text-white hover:bg-emerald-700",
        }}
      />

      {/* HERO: text + licence card */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-emerald-50/70 to-white">
        <HeroBg src={d.shopImageSrc} tone="light" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-20">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Icon name="shield" className="h-3.5 w-3.5" /> {d.compliant ? `UP FSDA-compliant ${kind(d.isHospital)}` : kind(d.isHospital)}
            </span>
            <h1 className="mt-5 break-words text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{d.name}</h1>
            <p className="mt-4 max-w-xl text-base text-slate-600 sm:mt-5 sm:text-lg">
              Your trusted neighbourhood pharmacy — {hasPharmacist(d) ? "genuine medicines, a registered pharmacist on duty, and" : "genuine medicines and"} {d.compliant ? "a fully FSDA-compliant" : "a public"} stock register you can
              check any time.
            </p>
            {d.address && (
              <p className="mt-4 flex items-start gap-2 text-slate-600 sm:mt-5">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> <span className="min-w-0 break-words">{d.address}</span>
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
              <a href="#stock" className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">Browse our stock</a>
              {d.phone && (
                <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                  <Icon name="phone" className="h-4 w-4" /> {d.phone}
                </a>
              )}
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-emerald-200/30 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {d.photoSrc ? (
                <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-44 w-full object-cover object-[50%_45%] sm:h-52" />
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-500 text-white sm:h-52">
                  <Icon name="cross" className="h-20 w-20 opacity-90 sm:h-24 sm:w-24" />
                </div>
              )}
              <div className="space-y-2.5 p-5 sm:p-6">
                {([
                  ["Drug licence", d.licenceNumbers || "Not added yet"],
                  ["Pharmacist", pharmacistSummary(d) || "Not added yet"],
                  ["Stock updated", stockStatusWord(d, "Recently", "See register", "Not added yet")],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="shrink-0 text-slate-500">{k}</span>
                    <span className="min-w-0 break-words text-right font-semibold text-slate-800">{v}</span>
                  </div>
                ))}
                {d.compliant && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">✓</span>
                    All FSDA requirements met
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900">Why patients trust us</h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-4 text-center sm:p-6">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 sm:h-12 sm:w-12">
                <Icon name={f.icon} className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-800 sm:mt-4 sm:text-base">{f.title}</h3>
              <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT / LICENSING */}
      <section id="licence" className="scroll-mt-20 border-y border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-10">
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-600">About this pharmacy</span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Licensed, and accountable to you</h2>
            <p className="mt-4 max-w-md text-slate-600">
              {d.compliant
                ? "We operate under valid Uttar Pradesh FSDA drug licences, with a registered pharmacist responsible for every prescription we dispense."
                : "Our drug licence and pharmacist details are listed below."}{" "}
              They are published for anyone to verify — exactly as the FSDA requires.
            </p>
          </div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
            <ClassicInfo title="Drug Licence" icon="doc" rows={licenceRows(d)} />
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <Icon name="badge" className="h-5 w-5 text-emerald-600" />
                <h3 className="font-semibold text-slate-800">{pharmacistHeading(d)}</h3>
              </div>
              <PharmacistsBlock
                d={d}
                dt="text-slate-500"
                dd="font-medium text-slate-800"
                photoClass="h-16 w-16 rounded-xl ring-1 ring-slate-200"
                dividerClass="border-slate-100"
                showPrimaryPhoto={false}
              />
            </div>
          </div>
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-14">
          <h2 className="mb-6 text-center text-2xl font-bold text-slate-900 sm:mb-8">Shop by category</h2>
          <Catalog
            d={d}
            theme={{
              tabActive: "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
              tabIdle: "rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100",
              heading: "mb-4 text-lg font-bold text-slate-900 sm:text-xl",
              card: "flex flex-col rounded-2xl border border-slate-200 bg-white p-3",
              title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-800",
              price: "font-bold text-slate-900",
              add: "inline-block rounded-lg border border-emerald-600 px-4 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50",
              badge: "absolute left-2 top-2 z-10 rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white",
            }}
          />
        </section>
      )}

      {/* STOCK */}
      <section id="stock" className="scroll-mt-20 border-t border-slate-100">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Our medicine stock</h2>
              <p className="mt-2 max-w-xl text-slate-600">Search our regularly-updated register for availability, brand and pricing.</p>
            </div>
            <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
          </div>
          <div className="mt-6 sm:rounded-2xl sm:border sm:border-slate-200 sm:bg-white sm:p-6">
            <StockList
              d={d}
              theme={{
                wrap: "overflow-x-auto",
                thead: "border-b text-xs uppercase text-slate-500",
                th: "py-2 pr-4",
                trBase: "border-b border-slate-100",
                trAlt: "border-b border-slate-100",
                td: "py-2 pr-4",
                empty: "py-6 text-center text-slate-400",
                searchInput: "mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-xs",
                card: "rounded-xl border border-slate-200 bg-white p-4 text-slate-800",
              }}
            />
          </div>
        </div>
      </section>

      {/* VISIT US */}
      <section id="visit" className="scroll-mt-20 bg-emerald-600 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            {d.address && (
              <p className="mt-2 flex items-start gap-2 text-emerald-50">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> <span className="min-w-0 break-words">{d.address}</span>
              </p>
            )}
            <p className="mt-1 text-sm text-emerald-100">Scan the QR standee at our billing counter to open this page.</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "bg-slate-900 text-white", muted: "text-slate-400", link: "text-emerald-400 hover:underline", rule: "border-slate-800" }}
      />
    </>
  );
}

function ClassicInfo({ title, icon, rows }: { title: string; icon: IconName; rows: [string, string][] }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-3 flex items-center gap-2">
        <Icon name={icon} className="h-5 w-5 text-emerald-600" />
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      <InfoRows rows={rows} dt="text-slate-500" dd="font-medium text-slate-800" />
    </div>
  );
}

/* ========================================================================== */
/* 2. MODERN — bold gradient landing page, carousel + big service cards       */
/* ========================================================================== */

function Modern(d: TemplateData) {
  const slides: CarouselSlide[] = [
    d.compliant
      ? { icon: "shield", title: "FSDA-Compliant Pharmacy", text: "Licence and pharmacist details are publicly disclosed, as required by UP FSDA." }
      : { icon: "shield", title: "Public Disclosure", text: "Licence and pharmacist details are listed on this page." },
    { icon: "clock", title: d.fresh ? "Stock Updated Regularly" : "Live Stock Register", text: d.stockLabel },
    { icon: "badge", title: pharmacistHeading(d), text: hasPharmacist(d) ? `${pharmacistSummary(d)}${d.pharmacistReg ? ` · Reg. ${d.pharmacistReg}` : ""}` : "Details will appear here once added." },
    { icon: "qr", title: "Verify at the Counter", text: "A QR standee at the billing counter links straight to this page." },
  ];
  const services: { icon: IconName; title: string; body: string }[] = [
    { icon: "pill", title: "Prescription & OTC medicines", body: "A broad, regularly-refreshed range from trusted manufacturers — searchable below." },
    { icon: "badge", title: "Pharmacist-led dispensing", body: hasPharmacist(d) ? `${d.pharmacistName} oversees safe, correct dispensing.` : "Registered pharmacist details will appear below once added." },
    { icon: "shield", title: d.compliant ? "Compliant & transparent" : "Transparent", body: "Licence, pharmacist and live stock — all publicly verifiable on this page." },
  ];
  return (
    <>
      <StoreNav
        d={d}
        t={{
          bar: "bg-emerald-700/95 text-white backdrop-blur",
          mark: "rounded-full bg-white font-bold text-emerald-700",
          name: "text-base font-bold text-white",
          link: "rounded-full px-3 py-2 text-sm font-medium text-emerald-50 hover:bg-white/10",
          call: "rounded-full bg-white px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50",
        }}
      />

      {/* HERO (full-bleed gradient) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-500 text-white">
        <HeroBg src={d.shopImageSrc} tone="dark" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-28">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Icon name="shield" className="h-3.5 w-3.5" /> {d.compliant ? `UP FSDA-compliant ${kind(d.isHospital)}` : kind(d.isHospital)}
          </span>
          <h1 className="mt-5 max-w-3xl break-words text-4xl font-extrabold tracking-tight sm:mt-6 sm:text-6xl">{d.name}</h1>
          <p className="mt-4 max-w-xl text-base text-emerald-50 sm:mt-5 sm:text-lg">
            Modern, reliable pharmacy care — genuine medicines, expert advice and a
            stock list you can search in seconds.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 sm:mt-8">
            <a href="#stock" className="rounded-full bg-white px-6 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10">
                <Icon name="phone" className="h-4 w-4" /> {d.phone}
              </a>
            )}
          </div>
          <div className="mt-8 flex flex-wrap gap-2 sm:mt-10 sm:gap-3">
            <StatChip icon="pill" value={`${d.stockItems.length}`} label="medicines" />
            <StatChip icon="badge" value={pharmacistSummary(d) || "Pending"} label={getPharmacists(d).length > 1 ? "pharmacists" : "pharmacist"} />
            <StatChip icon="clock" value={stockStatusWord(d, "Fresh", "Listed", "Pending")} label="stock" />
          </div>
        </div>
      </section>

      {/* CAROUSEL */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {d.preview ? <StaticCarousel slides={slides} /> : <Carousel slides={slides} />}
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-14">
        <h2 className="text-2xl font-bold text-slate-900">What we offer</h2>
        <div className="mt-6 grid gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="flex gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:block sm:p-7">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 sm:h-14 sm:w-14">
                <Icon name={s.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-800 sm:mt-5 sm:text-lg">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-500 sm:mt-2">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="scroll-mt-20 bg-gradient-to-b from-emerald-50/60 to-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
            <h2 className="mb-6 text-2xl font-bold text-slate-900 sm:mb-8">Shop</h2>
            <Catalog
              d={d}
              theme={{
                tabActive: "rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm",
                tabIdle: "rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:ring-emerald-300",
                heading: "mb-4 text-lg font-bold text-slate-900 sm:text-xl",
                card: "flex flex-col rounded-3xl bg-white p-3 shadow-sm ring-1 ring-slate-100",
                title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-800",
                price: "font-bold text-emerald-700",
                add: "inline-block rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700",
                badge: "absolute left-2 top-2 z-10 rounded-full bg-teal-500 px-2 py-0.5 text-[11px] font-bold text-white",
              }}
            />
          </div>
        </section>
      )}

      {/* STOCK */}
      <section id="stock" className="scroll-mt-20 border-y border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-slate-800">Medicine stock</h2>
            <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
          </div>
          <div className="sm:rounded-3xl sm:bg-white sm:p-6 sm:shadow-sm sm:ring-1 sm:ring-slate-100">
            <StockList
              d={d}
              theme={{
                wrap: "overflow-x-auto rounded-2xl ring-1 ring-slate-100",
                thead: "bg-slate-50 text-xs uppercase text-slate-500",
                th: "px-4 py-3",
                trBase: "bg-white",
                trAlt: "bg-slate-50/60",
                td: "px-4 py-3",
                empty: "py-8 text-center text-slate-400",
                searchInput: "mb-4 w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-sm",
                card: "rounded-2xl bg-white p-4 text-slate-800 shadow-sm ring-1 ring-slate-100",
              }}
            />
          </div>
        </div>
      </section>

      {/* LICENSING */}
      <section id="licence" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          <ModCard title="Drug Licence" rows={licenceRows(d)} />
          <div className="min-w-0 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
            <h3 className="mb-3 text-base font-bold text-emerald-700">{pharmacistHeading(d)}</h3>
            <PharmacistsBlock
              d={d}
              dt="text-slate-400"
              dd="font-semibold text-slate-700"
              photoClass="h-20 w-20 rounded-2xl ring-1 ring-slate-100"
              dividerClass="border-slate-100"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="visit" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 sm:px-6 sm:pb-16">
        <div className="flex flex-col gap-6 rounded-3xl bg-slate-900 p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            {d.address && <p className="mt-2 break-words text-slate-300">{d.address}</p>}
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "border-t border-slate-100 bg-white text-slate-900", muted: "text-slate-500", link: "text-emerald-700 hover:underline", rule: "border-slate-100" }}
      />
    </>
  );
}

function StatChip({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur sm:gap-3 sm:px-4 sm:py-3">
      <Icon name={icon} className="h-5 w-5 shrink-0 text-emerald-100" />
      <span className="min-w-0">
        <span className="block max-w-[9rem] truncate text-sm font-bold leading-tight">{value}</span>
        <span className="block text-xs text-emerald-100">{label}</span>
      </span>
    </div>
  );
}

function ModCard({ title, rows, photo }: { title: string; rows: [string, string][]; photo?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
      <h3 className="mb-3 text-base font-bold text-emerald-700">{title}</h3>
      {photo}
      <InfoRows rows={rows} dt="text-slate-400" dd="font-semibold text-slate-700" />
    </div>
  );
}

/* ========================================================================== */
/* 3. MINIMAL — airy black-and-white editorial website, centred typography     */
/* ========================================================================== */

function Minimal(d: TemplateData) {
  const points: { title: string; body: string }[] = [
    d.compliant
      ? { title: "Licensed", body: "Valid UP FSDA drug licences, on public record." }
      : hasLicence(d)
        ? { title: "On record", body: "Drug licence details are listed on this page." }
        : { title: "Public disclosure", body: "Drug licence details will be listed here once added." },
    hasPharmacist(d)
      ? { title: "Pharmacist-led", body: `${d.pharmacistName} oversees dispensing.` }
      : { title: "Pharmacist", body: "Registered pharmacist details will be listed here once added." },
    { title: "Transparent", body: `${d.stockItems.length} medicines, openly listed with pricing.` },
  ];
  return (
    <>
      <StoreNav
        d={d}
        t={{
          bar: "border-b border-slate-100 bg-white/95 backdrop-blur",
          mark: "rounded-full border border-slate-900 font-light text-slate-900",
          name: "text-xs font-medium uppercase tracking-[0.2em] text-slate-900 sm:text-sm",
          link: "px-3 py-2 text-xs uppercase tracking-[0.15em] text-slate-500 hover:text-slate-900",
          call: "border-b border-slate-900 px-1 py-1 font-medium text-slate-900",
        }}
      />

      {/* HERO */}
      <section className="mx-auto max-w-3xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-14 sm:pt-20">
        <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-slate-400">{kind(d.isHospital)} — UP FSDA Disclosure</p>
        <h1 className="mt-5 break-words text-4xl font-light tracking-tight text-slate-900 sm:mt-6 sm:text-6xl">{d.name}</h1>
        <p className="mx-auto mt-5 max-w-xl text-base font-light leading-relaxed text-slate-500 sm:mt-6 sm:text-lg">
          A calm, carefully-run pharmacy. Genuine medicines, honest pricing, and a
          registered pharmacist you can rely on.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm">
          <a href="#stock" className="border-b border-slate-800 pb-0.5 font-medium text-slate-800">View stock</a>
          {d.phone && <a href={telHref(d.phone)} className="border-b border-transparent pb-0.5 text-slate-500 hover:border-slate-300">{d.phone}</a>}
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 sm:px-6"><hr className="border-slate-200" /></div>

      {/* PRINCIPLES */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-8 text-center sm:grid-cols-3 sm:gap-10 sm:text-left">
          {points.map((p) => (
            <div key={p.title}>
              <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-slate-700">{p.title}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-500">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING */}
      <section id="licence" className="mx-auto max-w-3xl scroll-mt-20 border-t border-slate-200 px-4 py-12 sm:px-6 sm:py-14">
        <h2 className="text-xs font-medium uppercase tracking-[0.25em] text-slate-400">Licensing &amp; {getPharmacists(d).length > 1 ? "pharmacists" : "pharmacist"}</h2>
        <dl className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <MinRow label="Drug licence number(s)" value={d.licenceNumbers || "—"} />
          {d.licenceValidTill?.trim() && (
            <MinRow label="Valid till" value={d.licenceValidTill.trim()} />
          )}
          <MinRow label="Licence holder" value={d.licenceHolder || "—"} />
        </dl>
        <div className="mt-8 border-t border-slate-200 pt-8">
          <div className="grid gap-8 sm:grid-cols-2">
            {(getPharmacists(d).length > 0 ? getPharmacists(d) : [{ id: "empty", name: "", qualification: null, regNumber: "", photoSrc: null }]).map((p) => (
              <div key={p.id} className="min-w-0 space-y-4">
                {p.photoSrc && (
                  <Photo src={p.photoSrc} alt={`Pharmacist ${p.name}`.trim()} className="h-24 w-24 object-cover object-top grayscale" />
                )}
                <dl className="space-y-3">
                  <MinRow label="Registered pharmacist" value={p.name || "—"} />
                  {p.qualification?.trim() && (
                    <MinRow label="Qualification" value={p.qualification.trim()} />
                  )}
                  <MinRow label="Registration no." value={p.regNumber || "—"} />
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="mx-auto max-w-5xl scroll-mt-20 border-t border-slate-200 px-4 py-12 sm:px-6 sm:py-14">
          <h2 className="mb-8 text-center text-xs font-medium uppercase tracking-[0.25em] text-slate-400">Shop</h2>
          <Catalog
            d={d}
            theme={{
              tabActive: "border-b border-slate-900 px-3 py-1.5 text-sm text-slate-900",
              tabIdle: "border-b border-transparent px-3 py-1.5 text-sm text-slate-400 hover:text-slate-700",
              heading: "mb-4 text-sm font-medium uppercase tracking-[0.15em] text-slate-700",
              card: "flex flex-col border-t border-slate-200 pt-3",
              title: "line-clamp-2 min-h-[2.5rem] text-sm font-light text-slate-800",
              price: "text-sm font-medium text-slate-900",
              add: "inline-block border-b border-slate-900 pb-0.5 text-xs font-medium uppercase tracking-wider text-slate-900",
              badge: "absolute left-2 top-2 z-10 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white",
            }}
          />
        </section>
      )}

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-3xl scroll-mt-20 border-t border-slate-200 px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-sm font-medium uppercase tracking-[0.25em] text-slate-400">Medicine stock</h2>
          <span className={`text-xs ${d.fresh ? "text-emerald-600" : "text-amber-600"}`}>{d.stockLabel}</span>
        </div>
        <StockList
          d={d}
          theme={{
            wrap: "overflow-x-auto",
            thead: "text-[11px] uppercase tracking-wider text-slate-300",
            th: "py-2 pr-4 font-medium",
            trBase: "border-t border-slate-100",
            trAlt: "border-t border-slate-100",
            td: "py-3 pr-4 text-slate-600",
            empty: "py-8 text-center text-slate-300",
            searchInput: "mb-5 w-full border-0 border-b border-slate-200 bg-transparent px-0 py-2 text-sm outline-none focus:border-slate-800 sm:max-w-xs",
            card: "border-t border-slate-100 py-3 text-slate-700",
          }}
        />
      </section>

      {/* CONTACT */}
      <section id="visit" className="scroll-mt-20 border-t border-slate-200">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">Visit</p>
          {d.address && <p className="mt-3 break-words font-light text-slate-600">{d.address}</p>}
          {d.phone && <a href={telHref(d.phone)} className="mt-2 inline-block text-lg font-light text-slate-900">{d.phone}</a>}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "border-t border-slate-200 bg-white text-slate-800", muted: "text-slate-400", link: "text-slate-900 underline-offset-4 hover:underline", rule: "border-slate-200" }}
      />
    </>
  );
}

function MinRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-lg font-light text-slate-800">{value}</dd>
    </div>
  );
}

/* ========================================================================== */
/* 4. BOLD — dramatic black site with neon-green accents + stats band         */
/* ========================================================================== */

function Bold(d: TemplateData) {
  return (
    <>
      <StoreNav
        d={d}
        t={{
          bar: "border-b border-white/10 bg-slate-950 text-white",
          mark: "bg-emerald-400 font-black text-slate-900",
          name: "text-sm font-black uppercase tracking-tight text-white sm:text-base",
          link: "px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-emerald-400",
          call: "bg-emerald-400 px-4 py-2 font-black uppercase text-slate-900 hover:bg-emerald-300",
        }}
      />

      {/* HERO (dark, full-bleed, photo cover) */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        {d.shopImageSrc && (
          <Photo src={d.shopImageSrc} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        )}
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-900/90 via-slate-900/70 to-emerald-900/30" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:py-32">
          <span className="inline-block bg-emerald-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-900">{kind(d.isHospital)} · UP FSDA</span>
          <h1 className="mt-5 max-w-4xl break-words text-[2.6rem] font-black uppercase leading-[0.95] tracking-tight sm:mt-6 sm:text-7xl">{d.name}</h1>
          <p className="mt-5 max-w-xl text-base text-slate-300 sm:mt-6 sm:text-lg">
            {hasPharmacist(d)
              ? "Your medicines, sorted. Genuine stock, a registered pharmacist, and nothing hidden."
              : "Public pharmacy information and live medicine stock register."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3 sm:mt-8">
            <a href="#stock" className="bg-emerald-400 px-6 py-3 text-sm font-black uppercase tracking-wide text-slate-900 hover:bg-emerald-300">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="border-2 border-white/30 px-6 py-3 text-sm font-black uppercase tracking-wide text-white hover:bg-white/10">Call {d.phone}</a>
            )}
          </div>
        </div>
      </section>

      {/* STATS BAND */}
      <section className="bg-emerald-400 text-slate-900">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-slate-900/15 px-2 py-8 text-center sm:px-6 sm:py-10">
          <BoldStat value={`${d.stockItems.length}`} label="Medicines in stock" />
          <BoldStat value={d.compliant ? "100%" : hasLicence(d) ? "Open" : "Draft"} label={d.compliant ? "FSDA-compliant" : "Public disclosure"} />
          <BoldStat value={hasPharmacist(d) ? "On-site" : "Pending"} label="Registered pharmacist" />
        </div>
      </section>

      {/* ABOUT / LICENSING (dark) */}
      <section id="licence" className="scroll-mt-20 bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">The details, in the open</h2>
          <p className="mt-3 max-w-xl text-slate-400">Everything the FSDA asks us to publish — licence, licence holder and pharmacist — right here.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5">
            <BoldCard title="Drug Licence" rows={licenceRows(d)} />
            <div className="min-w-0 rounded-xl border-2 border-slate-700 bg-slate-800 p-5 sm:p-6">
              <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-emerald-400">{pharmacistHeading(d)}</h3>
              <PharmacistsBlock
                d={d}
                dt="text-slate-400"
                dd="font-bold text-white"
                photoClass="h-20 w-20 rounded-lg border-2 border-emerald-400"
                dividerClass="border-slate-700"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="scroll-mt-20 bg-slate-950 text-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <h2 className="mb-6 text-2xl font-black uppercase tracking-tight sm:mb-8 sm:text-3xl">Shop</h2>
            <Catalog
              d={d}
              theme={{
                tabActive: "bg-emerald-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-900",
                tabIdle: "border-2 border-slate-700 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-slate-300 hover:border-emerald-400",
                heading: "mb-4 text-lg font-black uppercase tracking-tight text-white",
                card: "flex flex-col border-2 border-slate-800 bg-slate-900 p-3",
                title: "line-clamp-2 min-h-[2.5rem] text-sm font-bold text-white",
                price: "font-black text-emerald-400",
                add: "inline-block border-2 border-emerald-400 px-4 py-1 text-xs font-black uppercase tracking-wider text-emerald-400 hover:bg-emerald-400 hover:text-slate-900",
                badge: "absolute left-2 top-2 z-10 bg-emerald-400 px-1.5 py-0.5 text-[11px] font-black text-slate-900",
              }}
            />
          </div>
        </section>
      )}

      {/* STOCK (dramatic) */}
      <section id="stock" className="scroll-mt-20 border-t border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Medicine stock</h2>
            <span className={`px-3 py-1 text-xs font-black uppercase ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-400 text-slate-900"}`}>{d.stockLabel}</span>
          </div>
          <StockList
            d={d}
            theme={{
              wrap: "overflow-x-auto text-slate-200",
              thead: "border-b-2 border-slate-700 text-xs uppercase text-emerald-400",
              th: "py-3 pr-4 font-black",
              trBase: "border-b border-slate-800",
              trAlt: "border-b border-slate-800",
              td: "py-3 pr-4",
              empty: "py-8 text-center text-slate-500",
              searchInput: "mb-4 w-full rounded border-2 border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400 sm:max-w-xs",
              card: "border-2 border-slate-800 bg-slate-900 p-4 text-slate-100",
            }}
          />
        </div>
      </section>

      {/* CTA */}
      <section id="visit" className="scroll-mt-20 bg-emerald-400 text-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-14">
          <div className="min-w-0">
            <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Visit the counter</h2>
            {d.address && <p className="mt-2 break-words font-medium">{d.address}</p>}
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="shrink-0 bg-slate-900 px-6 py-3 text-center text-sm font-black uppercase tracking-wide text-white hover:bg-slate-800">Call {d.phone}</a>
          )}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "bg-slate-950 text-white", muted: "text-slate-500", link: "text-emerald-400 hover:underline", rule: "border-slate-800" }}
      />
    </>
  );
}

function BoldStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 px-1.5 sm:px-2">
      <div className="text-2xl font-black tracking-tight sm:text-5xl">{value}</div>
      <div className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-wide sm:text-xs">{label}</div>
    </div>
  );
}

function BoldCard({ title, rows, photo }: { title: string; rows: [string, string][]; photo?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border-2 border-slate-700 bg-slate-800 p-5 sm:p-6">
      <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-emerald-400">{title}</h3>
      {photo}
      <InfoRows rows={rows} dt="text-slate-400" dd="font-bold text-white" />
    </div>
  );
}

/* ========================================================================== */
/* 5. CLINICAL — blue hospital-style site: info bar, quick-facts tiles, and a  */
/*    sidebar layout with patient information beside the stock register       */
/* ========================================================================== */

function Clinical(d: TemplateData) {
  const tiles: { icon: IconName; label: string; value: string }[] = [
    { icon: "doc", label: "Drug licence", value: d.licenceNumbers || "Not added yet" },
    { icon: "badge", label: pharmacistHeading(d), value: pharmacistSummary(d) || "Not added yet" },
    { icon: "clock", label: "Stock register", value: stockStatusWord(d, "Recently updated", "See register", "Not added yet") },
  ];
  return (
    <>
      {/* Utility bar */}
      <div className="bg-sky-800 text-xs text-sky-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
          {d.phone ? (
            <a href={telHref(d.phone)} className="inline-flex shrink-0 items-center gap-1.5 font-semibold">
              <Icon name="phone" className="h-3.5 w-3.5" /> {d.phone}
            </a>
          ) : (
            <span className="shrink-0 font-semibold">{kind(d.isHospital)}</span>
          )}
          {d.address && (
            <span className="hidden min-w-0 items-center gap-1.5 truncate sm:inline-flex">
              <Icon name="pin" className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{d.address}</span>
            </span>
          )}
          <span className="truncate text-sky-200">
            {hasPharmacist(d) ? `Pharmacist on duty: ${d.pharmacistName}` : "UP FSDA Public Disclosure"}
          </span>
        </div>
      </div>

      <StoreNav
        d={d}
        t={{
          bar: "border-b border-sky-100 bg-white/95 backdrop-blur",
          mark: "rounded-md bg-sky-600 font-bold text-white",
          name: "text-base font-semibold text-slate-900",
          link: "rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-sky-50 hover:text-sky-700",
          call: "rounded-md border border-sky-600 px-3.5 py-2 font-semibold text-sky-700 hover:bg-sky-50",
        }}
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-sky-100/60">
        <HeroBg src={d.shopImageSrc} tone="light" />
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
            <Icon name="cross" className="h-3.5 w-3.5" /> UP FSDA Public Disclosure
          </span>
          <h1 className="mt-5 max-w-3xl break-words text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{d.name}</h1>
          <p className="mt-4 max-w-2xl text-base text-slate-600 sm:mt-5 sm:text-lg">
            A professional {kind(d.isHospital).toLowerCase()} committed to safe,
            genuine medicine and clear public information for every patient.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
            <a href="#stock" className="rounded-md bg-sky-600 px-5 py-3 font-semibold text-white hover:bg-sky-700">View medicine stock</a>
            <a href="#licence" className="rounded-md bg-white px-5 py-3 font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50">Patient information</a>
          </div>
        </div>
      </section>

      {/* QUICK-FACTS tiles overlapping the hero */}
      <div className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:-mt-16 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {tiles.map((t) => (
            <div key={t.label} className="flex min-w-0 items-start gap-3 rounded-xl border border-sky-100 bg-white p-4 shadow-lg shadow-sky-100/60 sm:p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <Icon name={t.icon} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">{t.label}</p>
                <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">{t.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SIDEBAR + MAIN */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:py-16">
        {/* Sidebar: patient information */}
        <aside id="licence" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-xl border border-sky-100 bg-white">
            <h2 className="border-b border-sky-100 bg-sky-50/70 px-5 py-3 text-sm font-bold uppercase tracking-wide text-sky-800">Patient information</h2>
            <div className="space-y-5 p-5">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">{pharmacistHeading(d)}</p>
                {(getPharmacists(d).length > 0 ? getPharmacists(d) : [{ id: "empty", name: "", qualification: null, regNumber: "", photoSrc: null }]).map((p, idx) => (
                  <div key={p.id} className={`flex items-center gap-4 ${idx > 0 ? "border-t border-sky-100 pt-4" : ""}`}>
                    {p.photoSrc ? (
                      <Photo src={p.photoSrc} alt={`Pharmacist ${p.name}`.trim()} className="h-14 w-14 shrink-0 rounded-lg object-cover object-top ring-1 ring-sky-100" />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-500"><Icon name="badge" className="h-7 w-7" /></div>
                    )}
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-slate-800">{p.name || "Not added yet"}</p>
                      {p.qualification?.trim() && <p className="break-words text-xs font-medium text-sky-700">{p.qualification.trim()}</p>}
                      {p.regNumber && <p className="break-words text-sm text-slate-500">Reg. {p.regNumber}</p>}
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-sky-600">Drug licence</p>
                <InfoRows rows={licenceRows(d)} dt="text-slate-500" dd="font-semibold text-slate-800" />
              </div>
              {d.compliant && (
                <div className="flex items-center gap-2 rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25 text-xs">✓</span>
                  All FSDA requirements met
                </div>
              )}
              {d.address && (
                <div className="flex items-start gap-2 text-sm text-slate-600">
                  <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" /> <span className="min-w-0 break-words">{d.address}</span>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main: stock register + shop */}
        <div className="min-w-0 space-y-12">
          <section id="stock" className="scroll-mt-24">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Medicine stock register</h2>
                <p className="mt-1 text-slate-600">Search for availability, brand and pricing.</p>
              </div>
              <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
            </div>
            <StockList
              d={d}
              theme={{
                wrap: "overflow-x-auto rounded-xl ring-1 ring-sky-100",
                thead: "bg-sky-50 text-xs uppercase text-sky-700",
                th: "px-4 py-3",
                trBase: "bg-white",
                trAlt: "bg-sky-50/50",
                td: "px-4 py-3 border-t border-sky-50",
                empty: "py-8 text-center text-slate-400",
                searchInput: "mb-4 w-full rounded-md border border-sky-200 px-3 py-2 text-sm outline-none focus:border-sky-500 sm:max-w-sm",
                card: "rounded-lg border border-sky-100 bg-white p-4 text-slate-800",
              }}
            />
          </section>

          {d.products.length > 0 && (
            <section id="shop" className="scroll-mt-24">
              <h2 className="mb-5 text-2xl font-bold text-slate-900">Pharmacy shop</h2>
              <Catalog
                d={d}
                theme={{
                  tabActive: "rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white",
                  tabIdle: "rounded-md px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-sky-100 hover:bg-sky-50",
                  heading: "mb-4 text-lg font-semibold text-slate-900",
                  card: "flex flex-col rounded-lg border border-sky-100 bg-white p-3",
                  title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-slate-800",
                  price: "font-bold text-sky-800",
                  add: "inline-block rounded-md bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-sky-700",
                  badge: "absolute left-2 top-2 z-10 rounded bg-sky-600 px-1.5 py-0.5 text-[11px] font-bold text-white",
                }}
              />
            </section>
          )}
        </div>
      </div>

      {/* CONTACT */}
      <section id="visit" className="scroll-mt-20 bg-sky-700 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Visit or call us</h2>
            {d.address && (
              <p className="mt-2 flex items-start gap-2 text-sky-100">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> <span className="min-w-0 break-words">{d.address}</span>
              </p>
            )}
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-white px-5 py-3 font-semibold text-sky-700 hover:bg-sky-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "bg-sky-950 text-white", muted: "text-sky-200/70", link: "text-sky-300 hover:underline", rule: "border-sky-900" }}
      />
    </>
  );
}

/* ========================================================================== */
/* 6. WARM — cosy amber apothecary: serif type, an arched shop photo, numbered */
/*    promises and a licence "certificate"                                    */
/* ========================================================================== */

function Warm(d: TemplateData) {
  const promises: { title: string; body: string }[] = [
    { title: "Everyday medicines", body: "Prescription and daily-need medicines, kept in genuine, fresh stock." },
    { title: "A pharmacist who knows you", body: hasPharmacist(d) ? `${d.pharmacistName} is here to help and advise.` : "Registered pharmacist details will appear here once added." },
    hasLicence(d)
      ? { title: "Licensed & open", body: "Our UP FSDA licence and pharmacist details are on this page for anyone to see." }
      : { title: "Open disclosure", body: "Licence and pharmacist details will be published below once added." },
  ];
  // Storefront photo only — the pharmacist's portrait is shown with their details.
  const archSrc = d.shopImageSrc;
  return (
    <>
      <StoreNav
        d={d}
        t={{
          bar: "border-b border-amber-200/60 bg-amber-50/95 backdrop-blur",
          mark: "rounded-full bg-amber-700 font-serif font-bold text-amber-50",
          name: "font-serif text-base font-bold text-amber-950 sm:text-lg",
          link: "rounded-full px-3 py-2 text-sm font-medium text-amber-900/80 hover:bg-amber-100",
          call: "rounded-full bg-amber-600 px-3.5 py-2 font-semibold text-white hover:bg-amber-700 sm:px-4",
        }}
      />

      {/* HERO: text + arched photo */}
      <section className="overflow-hidden bg-gradient-to-b from-amber-50 via-orange-50/60 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <Icon name="shield" className="h-3.5 w-3.5" /> {d.compliant ? `UP FSDA-compliant ${kind(d.isHospital)}` : kind(d.isHospital)}
            </span>
            <h1 className="mt-5 break-words font-serif text-4xl font-bold tracking-tight text-amber-950 sm:text-6xl">{d.name}</h1>
            <p className="mt-4 max-w-xl text-base text-amber-900/80 sm:mt-5 sm:text-lg">
              Your friendly neighbourhood pharmacy — honest advice, genuine medicines,
              and a stock list you&apos;re always welcome to check.
            </p>
            {d.address && (
              <p className="mt-4 flex items-start gap-2 text-amber-900/80 sm:mt-5">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /> <span className="min-w-0 break-words">{d.address}</span>
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
              <a href="#stock" className="rounded-full bg-amber-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-amber-700">Browse our stock</a>
              {d.phone && (
                <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white/80 px-6 py-3 font-semibold text-amber-800 hover:bg-amber-50">
                  <Icon name="phone" className="h-4 w-4" /> {d.phone}
                </a>
              )}
            </div>
            <p className="mt-6 font-serif text-sm italic text-amber-800/70">
              {d.compliant ? "Licensed · Pharmacist-led · Genuine stock" : "UP FSDA public pharmacy disclosure"}
            </p>
          </div>

          {/* Arched frame */}
          <div className="relative mx-auto w-full max-w-[15rem] sm:max-w-xs lg:max-w-sm">
            <div className="aspect-[4/5] overflow-hidden rounded-t-full border-8 border-white bg-amber-100 shadow-xl shadow-amber-200/60">
              {archSrc ? (
                <Photo src={archSrc} alt={d.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-amber-200 via-orange-200 to-rose-200 text-amber-800/80">
                  <Icon name="cross" className="h-24 w-24" />
                </div>
              )}
            </div>
            <div className="absolute -bottom-4 -left-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-lg sm:-left-6">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-600">Stock</p>
              <p className="font-serif text-lg font-bold leading-tight text-amber-950">{stockStatusWord(d, "Freshly updated", "Live register", "Not added yet")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* PROMISES — numbered, divided columns */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="text-center font-serif text-3xl font-bold text-amber-950">Our promise to you</h2>
        <div className="mt-8 grid divide-y divide-amber-200 sm:mt-10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {promises.map((p, i) => (
            <div key={p.title} className="py-6 lg:px-8 lg:py-2">
              <span className="font-serif text-4xl font-bold text-amber-500">{["I", "II", "III"][i]}</span>
              <h3 className="mt-2 font-serif text-xl font-bold text-amber-950">{p.title}</h3>
              <p className="mt-2 text-sm text-amber-900/70">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENCE CERTIFICATE */}
      <section id="licence" className="scroll-mt-20 bg-orange-50/50 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl rounded-2xl border-4 border-double border-amber-300 bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 ring-4 ring-amber-50">
            <Icon name="shield" className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-bold text-amber-950 sm:text-3xl">Licence &amp; pharmacist</h2>
          <p className="mt-2 text-sm text-amber-900/60">Published as required by UP FSDA, for anyone to verify.</p>
          <div className="mt-8 grid gap-8 text-left sm:grid-cols-2">
            <div className="min-w-0">
              <h3 className="mb-3 font-serif text-lg font-bold text-amber-700">Drug Licence</h3>
              <InfoRows rows={licenceRows(d)} dt="text-amber-900/50" dd="font-semibold text-amber-950" />
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 font-serif text-lg font-bold text-amber-700">{pharmacistHeading(d)}</h3>
              <PharmacistsBlock
                d={d}
                dt="text-amber-900/50"
                dd="font-semibold text-amber-950"
                photoClass="h-20 w-20 rounded-full border-4 border-double border-amber-300"
                dividerClass="border-amber-200/70"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="mb-6 text-center font-serif text-3xl font-bold text-amber-950 sm:mb-8">From our shelves</h2>
          <Catalog
            d={d}
            theme={{
              tabActive: "rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white",
              tabIdle: "rounded-full px-4 py-2 text-sm font-medium text-amber-900/70 ring-1 ring-amber-200 hover:bg-amber-50",
              heading: "mb-4 font-serif text-xl font-bold text-amber-950",
              card: "flex flex-col rounded-3xl border border-amber-100 bg-amber-50/40 p-3",
              title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-amber-950",
              price: "font-bold text-amber-800",
              add: "inline-block rounded-full bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700",
              badge: "absolute left-2 top-2 z-10 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white",
            }}
          />
        </section>
      )}

      {/* STOCK */}
      <section id="stock" className="scroll-mt-20 border-t border-amber-100">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-3xl font-bold text-amber-950">Our medicine stock</h2>
              <p className="mt-2 max-w-xl text-amber-900/70">Search our regularly-updated register for availability, brand and pricing.</p>
            </div>
            <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
          </div>
          <div className="sm:rounded-3xl sm:border sm:border-amber-100 sm:bg-white sm:p-6 sm:shadow-sm">
            <StockList
              d={d}
              theme={{
                wrap: "overflow-x-auto rounded-2xl ring-1 ring-amber-100",
                thead: "bg-amber-50 text-xs uppercase text-amber-700",
                th: "px-4 py-3",
                trBase: "bg-white",
                trAlt: "bg-amber-50/40",
                td: "px-4 py-3 border-t border-amber-50 text-amber-950",
                empty: "py-8 text-center text-amber-700/50",
                searchInput: "mb-4 w-full rounded-full border border-amber-200 px-4 py-2 text-sm outline-none focus:border-amber-500 sm:max-w-sm",
                card: "rounded-2xl border border-amber-100 bg-amber-50/40 p-4 text-amber-950",
              }}
            />
          </div>
        </div>
      </section>

      {/* VISIT — split card */}
      <section id="visit" className="scroll-mt-20 px-4 pb-14 sm:px-6 sm:pb-16">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl sm:grid-cols-2">
          <div className="min-w-0 bg-amber-700 p-7 text-white sm:p-10">
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">Come and see us</h2>
            {d.address && (
              <p className="mt-3 flex items-start gap-2 text-amber-50">
                <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> <span className="min-w-0 break-words">{d.address}</span>
              </p>
            )}
            {d.phone && (
              <a href={telHref(d.phone)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-amber-700 hover:bg-amber-50">
                <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
              </a>
            )}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-3 bg-amber-100 p-7 text-amber-950 sm:p-10">
            <Icon name="qr" className="h-10 w-10 text-amber-700" />
            <p className="font-serif text-xl font-bold">Scan at our counter</p>
            <p className="text-sm text-amber-900/70">The QR standee by our billing counter opens this page — licence, pharmacist and live stock, any time.</p>
          </div>
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "bg-amber-950 text-amber-50", muted: "text-amber-200/70", link: "text-amber-300 hover:underline", rule: "border-amber-900" }}
      />
    </>
  );
}

/* ========================================================================== */
/* 7. ROYAL — premium dark indigo-violet site: centred glowing hero, glass     */
/*    stats panel, numbered services and glass cards throughout               */
/* ========================================================================== */

function Royal(d: TemplateData) {
  const services: { title: string; body: string }[] = [
    { title: "Curated medicine range", body: "A broad, regularly-refreshed range from trusted manufacturers — searchable below." },
    { title: "Expert pharmacist care", body: hasPharmacist(d) ? `${d.pharmacistName} oversees safe, correct dispensing.` : "Registered pharmacist details will appear below once added." },
    { title: "Fully transparent", body: "Licence, pharmacist and live stock — all publicly verifiable on this page." },
  ];
  const stats: [string, string][] = [
    [`${d.stockItems.length}`, "Medicines"],
    [pharmacistSummary(d) || "Pending", getPharmacists(d).length > 1 ? "Pharmacists" : "Pharmacist"],
    [stockStatusWord(d, "Fresh", "Listed", "Pending"), "Stock"],
  ];
  return (
    <div className="bg-indigo-950 text-white">
      <StoreNav
        d={d}
        t={{
          bar: "border-b border-white/10 bg-indigo-950/80 backdrop-blur",
          mark: "rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold text-white",
          name: "text-base font-bold text-white",
          link: "rounded-full px-3 py-2 text-sm font-medium text-violet-200 hover:bg-white/10 hover:text-white",
          call: "rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 font-semibold text-white hover:opacity-90",
        }}
      />

      {/* HERO (centred, glowing) */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-violet-950 to-indigo-950" />
        <HeroBg src={d.shopImageSrc} tone="dark" centered />
        <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-fuchsia-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:py-28">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-violet-100 ring-1 ring-white/20 backdrop-blur">
            <Icon name="shield" className="h-3.5 w-3.5" /> {d.compliant ? `UP FSDA-compliant ${kind(d.isHospital)}` : kind(d.isHospital)}
          </span>
          <h1 className="mt-6 break-words text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            <span className="bg-gradient-to-r from-white via-violet-100 to-fuchsia-200 bg-clip-text text-transparent">{d.name}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-violet-100/90 sm:text-lg">
            A premium pharmacy experience — genuine medicines, expert guidance and a
            stock register you can search in seconds.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#stock" className="rounded-full bg-white px-6 py-3 font-semibold text-violet-800 hover:bg-violet-50">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">
                <Icon name="phone" className="h-4 w-4" /> {d.phone}
              </a>
            )}
          </div>

          {/* Glass stats panel */}
          <div className="mx-auto mt-12 grid max-w-3xl grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/5 py-5 ring-1 ring-white/10 backdrop-blur">
            {stats.map(([v, l]) => (
              <div key={l} className="min-w-0 px-2 sm:px-4">
                <p className="break-words text-base font-bold leading-tight text-white sm:text-2xl">{v}</p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-violet-300 sm:text-xs">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICES — numbered */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">Why choose us</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {services.map((s, i) => (
            <div key={s.title} className="border-t border-white/10 pt-6">
              <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-5xl font-black text-transparent">0{i + 1}</span>
              <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
              <p className="mt-2 text-sm text-violet-200/80">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING — glass cards */}
      <section id="licence" className="scroll-mt-20 border-y border-white/10 bg-white/[0.03]">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:grid-cols-2 sm:gap-6 sm:px-6 sm:py-16">
          <RoyalCard title="Drug Licence" rows={licenceRows(d)} />
          <div className="min-w-0 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10 backdrop-blur sm:p-6">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-fuchsia-300">{pharmacistHeading(d)}</h3>
            <PharmacistsBlock
              d={d}
              dt="text-violet-300/70"
              dd="font-semibold text-white"
              photoClass="h-20 w-20 rounded-full ring-2 ring-fuchsia-300/60"
              dividerClass="border-white/10"
            />
          </div>
        </div>
      </section>

      {/* SHOP */}
      {d.products.length > 0 && (
        <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="mb-6 text-center text-2xl font-bold sm:mb-8 sm:text-3xl">Shop</h2>
          <Catalog
            d={d}
            theme={{
              tabActive: "rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white",
              tabIdle: "rounded-full px-4 py-2 text-sm font-medium text-violet-200 ring-1 ring-white/10 hover:bg-white/10",
              heading: "mb-4 text-lg font-bold text-white sm:text-xl",
              card: "flex flex-col rounded-2xl bg-white/5 p-3 ring-1 ring-white/10",
              title: "line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-white",
              price: "font-bold text-fuchsia-200",
              add: "inline-block rounded-full border border-fuchsia-400 px-4 py-1.5 text-sm font-semibold text-fuchsia-200 hover:bg-fuchsia-500/10",
              badge: "absolute left-2 top-2 z-10 rounded-full bg-fuchsia-500 px-2 py-0.5 text-[11px] font-bold text-white",
            }}
          />
        </section>
      )}

      {/* STOCK — dark glass */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-bold sm:text-3xl">Medicine stock</h2>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="sm:rounded-3xl sm:bg-white/5 sm:p-6 sm:ring-1 sm:ring-white/10">
          <StockList
            d={d}
            theme={{
              wrap: "overflow-x-auto rounded-2xl ring-1 ring-white/10",
              thead: "bg-white/5 text-xs uppercase text-violet-300",
              th: "px-4 py-3",
              trBase: "",
              trAlt: "bg-white/[0.03]",
              td: "px-4 py-3 border-t border-white/5 text-violet-50",
              empty: "py-8 text-center text-violet-300/60",
              searchInput: "mb-4 w-full rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white placeholder-violet-300/50 outline-none focus:border-fuchsia-400 sm:max-w-sm",
              card: "rounded-2xl bg-white/5 p-4 text-violet-50 ring-1 ring-white/10",
            }}
          />
        </div>
      </section>

      {/* CTA */}
      <section id="visit" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 sm:px-6 sm:pb-16">
        <div className="flex flex-col gap-6 rounded-3xl bg-gradient-to-r from-violet-600 to-fuchsia-600 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            {d.address && <p className="mt-2 break-words text-violet-100">{d.address}</p>}
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-violet-800 hover:bg-violet-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>

      <StoreFooter
        d={d}
        t={{ wrap: "border-t border-white/10 bg-indigo-950 text-white", muted: "text-violet-300/70", link: "text-fuchsia-300 hover:underline", rule: "border-white/10" }}
      />
    </div>
  );
}

function RoyalCard({ title, rows, photo }: { title: string; rows: [string, string][]; photo?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10 backdrop-blur sm:p-6">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-fuchsia-300">{title}</h3>
      {photo}
      <InfoRows rows={rows} dt="text-violet-300/70" dd="font-semibold text-white" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

const COMPONENTS: Record<TemplateKey, (d: TemplateData) => React.ReactElement> = {
  classic: Classic,
  modern: Modern,
  minimal: Minimal,
  bold: Bold,
  clinical: Clinical,
  warm: Warm,
  royal: Royal,
};

export function renderTemplate(key: TemplateKey, data: TemplateData) {
  return COMPONENTS[key](data);
}
