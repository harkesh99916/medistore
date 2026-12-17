import { StockTable, type StockRow, type StockTheme } from "./StockTable";
import { StockTableView } from "./StockTableView";
import { Carousel, type CarouselSlide } from "./Carousel";
import { Icon, type IconName } from "./icons";

export type { StockRow } from "./StockTable";

/** Data every template receives — mapped from the Prisma store in page.tsx.
 * Each template renders a FULL pharmacy website (its own full-bleed section
 * bands with inner max-w-6xl content). The shared SiteHeader/SiteFooter come
 * from page.tsx. The five designs are deliberately different websites. */
export type TemplateData = {
  name: string;
  slug: string;
  address: string;
  phone: string | null;
  isHospital: boolean;
  licenceNumbers: string;
  licenceHolder: string;
  pharmacistName: string;
  pharmacistReg: string;
  photoSrc: string | null;
  stockItems: StockRow[];
  fresh: boolean;
  stockLabel: string;
  /** Storefront cover photo, rendered as a faded background behind the hero. */
  shopImageSrc?: string | null;
  /** Gallery-preview mode: render with no client components (no search box,
   * static carousel) so the preview iframe does no React hydration. */
  preview?: boolean;
};

export type TemplateKey = "classic" | "modern" | "minimal" | "bold" | "clinical" | "warm" | "royal";

export const TEMPLATES: { key: TemplateKey; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Trustworthy local-pharmacy site: hero, highlights, about, stock, visit-us." },
  { key: "modern", label: "Modern", description: "Bold gradient landing page with a highlights carousel and big service cards." },
  { key: "minimal", label: "Minimal", description: "Airy editorial site — centred, lots of whitespace, pure typography." },
  { key: "bold", label: "Bold", description: "Dramatic dark brand site with a photo cover and a big stats band." },
  { key: "clinical", label: "Clinical", description: "Clean blue healthcare site with patient-info cards and a tidy register." },
  { key: "warm", label: "Warm", description: "Friendly neighbourhood-apothecary site in warm amber & rose tones." },
  { key: "royal", label: "Royal", description: "Premium deep indigo-violet brand site with a glowing gradient hero." },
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
 * Storefront photo as a faded background behind a hero. `tone` matches the
 * hero's base so the overlaid text stays readable: "light" keeps dark text on a
 * whitened photo, "dark" keeps white text on a darkened photo. The host hero
 * section must be `relative overflow-hidden`, with its content in `relative z-10`.
 */
function HeroBg({ src, tone }: { src?: string | null; tone: "light" | "dark" }) {
  if (!src) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
      {/* Readability scrim — kept light enough that the photo clearly replaces
          the hero's flat colour, while the overlaid text stays legible. */}
      <div
        className={
          tone === "light"
            ? "absolute inset-0 bg-gradient-to-br from-white/78 via-white/60 to-white/45"
            : "absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/55 to-slate-950/35"
        }
      />
    </div>
  );
}

const kind = (isHospital: boolean) => (isHospital ? "Hospital Pharmacy" : "Retail Pharmacy");
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

const freshBadge = (fresh: boolean) =>
  `rounded-full px-3 py-1 text-xs font-semibold ${fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`;

/** Stock table: interactive (with search) on the real page, static in previews. */
function StockList({ d, theme }: { d: TemplateData; theme: StockTheme }) {
  return d.preview ? (
    <StockTableView items={d.stockItems} isHospital={d.isHospital} theme={theme} />
  ) : (
    <StockTable items={d.stockItems} isHospital={d.isHospital} theme={theme} />
  );
}

/** Non-interactive first-slide render of the Modern carousel, for previews. */
function StaticCarousel({ slides }: { slides: CarouselSlide[] }) {
  const s = slides[0];
  if (!s) return null;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-center gap-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Icon name={s.icon} className="h-8 w-8" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-bold text-slate-800">{s.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{s.text}</p>
        </div>
      </div>
      {slides.length > 1 && (
        <div className="mt-6 flex gap-2">
          {slides.map((_, k) => (
            <span
              key={k}
              className={`h-2 rounded-full ${k === 0 ? "w-6 bg-emerald-500" : "w-2 bg-slate-200"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 1. CLASSIC — a complete, trustworthy local-pharmacy website                */
/* ========================================================================== */

function Classic(d: TemplateData) {
  const features: { icon: IconName; title: string; body: string }[] = [
    { icon: "shield", title: "Licensed & FSDA-compliant", body: "Valid UP drug licence, published here for public verification." },
    { icon: "badge", title: "Registered pharmacist", body: d.pharmacistName ? `${d.pharmacistName} on duty for dispensing.` : "A registered pharmacist on duty." },
    { icon: "pill", title: "Genuine medicines", body: "Stocked from trusted, well-known manufacturers." },
    { icon: "clipboard", title: "Transparent stock", body: `${d.stockItems.length} medicines listed with live pricing.` },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-emerald-50/70 to-white">
        <HeroBg src={d.shopImageSrc} tone="light" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Icon name="shield" className="h-3.5 w-3.5" /> UP FSDA-Verified {kind(d.isHospital)}
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{d.name}</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Your trusted neighbourhood pharmacy — genuine medicines, a registered
              pharmacist on duty, and a fully FSDA-compliant stock register you can
              check any time.
            </p>
            <p className="mt-5 flex items-start gap-2 text-slate-600">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> {d.address}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#stock" className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">Browse our stock</a>
              {d.phone && (
                <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                  <Icon name="phone" className="h-4 w-4" /> {d.phone}
                </a>
              )}
            </div>
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-emerald-200/30 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {d.photoSrc ? (
                <Photo src={d.photoSrc} alt={d.name} className="h-52 w-full object-cover" />
              ) : (
                <div className="flex h-52 w-full items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-500 text-white">
                  <Icon name="cross" className="h-24 w-24 opacity-90" />
                </div>
              )}
              <div className="space-y-2.5 p-6">
                {([
                  ["Drug licence", d.licenceNumbers || "On record"],
                  ["Pharmacist", d.pharmacistName || "On record"],
                  ["Stock updated", d.fresh ? "Recently" : "See register"],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="text-slate-500">{k}</span>
                    <span className="truncate text-right font-semibold text-slate-800">{v}</span>
                  </div>
                ))}
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">✓</span>
                  All FSDA requirements met
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900">Why patients trust us</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Icon name={f.icon} className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">{f.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT / LICENSING */}
      <section className="border-y border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-6 py-14 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-600">About this pharmacy</span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Licensed, and accountable to you</h2>
            <p className="mt-4 max-w-md text-slate-600">
              We operate under valid Uttar Pradesh FSDA drug licences, with a
              registered pharmacist responsible for every prescription we dispense.
              The details below are published for anyone to verify — exactly as the
              FSDA requires.
            </p>
            <a href="#stock" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline">
              See what&apos;s in stock <span aria-hidden>→</span>
            </a>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <ClassicInfo title="Drug Licence" icon="doc" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
            <ClassicInfo title="Registered Pharmacist" icon="badge" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
          </div>
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Our medicine stock</h2>
            <p className="mt-2 max-w-xl text-slate-600">Search our regularly-updated register for availability, brand and pricing.</p>
          </div>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <StockList d={d} theme={classicStock} />
        </div>
      </section>

      {/* VISIT US */}
      <section className="bg-emerald-600 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-12">
          <div>
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            <p className="mt-2 flex items-start gap-2 text-emerald-50">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> {d.address}
            </p>
            <p className="mt-1 text-sm text-emerald-100">Scan the QR standee at our billing counter to open this page.</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

const classicStock: StockTheme = {
  wrap: "overflow-x-auto",
  thead: "border-b text-xs uppercase text-slate-500",
  th: "py-2 pr-4",
  trBase: "border-b border-slate-100",
  trAlt: "border-b border-slate-100",
  td: "py-2 pr-4",
  empty: "py-6 text-center text-slate-400",
  searchInput: "mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-xs",
};

function ClassicInfo({ title, icon, rows }: { title: string; icon: IconName; rows: [string, string][] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-3 flex items-center gap-2">
        <Icon name={icon} className="h-5 w-5 text-emerald-600" />
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      <dl className="space-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-medium text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/* 2. MODERN — bold gradient landing page, carousel + big service cards       */
/* ========================================================================== */

function Modern(d: TemplateData) {
  const slides: CarouselSlide[] = [
    { icon: "shield", title: "FSDA-Compliant Pharmacy", text: "Licence and pharmacist details are publicly disclosed, as required by UP FSDA." },
    { icon: "clock", title: d.fresh ? "Stock Updated Regularly" : "Live Stock Register", text: d.stockLabel },
    { icon: "badge", title: "Registered Pharmacist", text: `${d.pharmacistName || "On record"}${d.pharmacistReg ? ` · Reg. ${d.pharmacistReg}` : ""}` },
    { icon: "qr", title: "Verify at the Counter", text: "A QR standee at the billing counter links straight to this page." },
  ];
  const services: { icon: IconName; title: string; body: string }[] = [
    { icon: "pill", title: "Prescription & OTC medicines", body: "A broad, regularly-refreshed range from trusted manufacturers — searchable below." },
    { icon: "badge", title: "Pharmacist-led dispensing", body: d.pharmacistName ? `${d.pharmacistName} oversees safe, correct dispensing.` : "A registered pharmacist oversees dispensing." },
    { icon: "shield", title: "Compliant & transparent", body: "Licence, pharmacist and live stock — all publicly verifiable on this page." },
  ];
  return (
    <>
      {/* HERO (full-bleed gradient) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-500 text-white">
        <HeroBg src={d.shopImageSrc} tone="dark" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 lg:py-28">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Icon name="shield" className="h-3.5 w-3.5" /> UP FSDA-Verified {kind(d.isHospital)}
          </span>
          <h1 className="mt-6 max-w-3xl text-5xl font-extrabold tracking-tight sm:text-6xl">{d.name}</h1>
          <p className="mt-5 max-w-xl text-lg text-emerald-50">
            Modern, reliable pharmacy care — genuine medicines, expert advice and a
            stock list you can search in seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#stock" className="rounded-full bg-white px-6 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10">
                <Icon name="phone" className="h-4 w-4" /> {d.phone}
              </a>
            )}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <StatChip icon="pill" value={`${d.stockItems.length}`} label="medicines" />
            <StatChip icon="badge" value={d.pharmacistName || "On duty"} label="pharmacist" />
            <StatChip icon="clock" value={d.fresh ? "Fresh" : "Live"} label="stock" />
          </div>
        </div>
      </section>

      {/* CAROUSEL */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        {d.preview ? <StaticCarousel slides={slides} /> : <Carousel slides={slides} />}
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-6xl px-6 pb-14">
        <h2 className="text-2xl font-bold text-slate-900">What we offer</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-100">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Icon name={s.icon} className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-800">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="scroll-mt-20 border-y border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-slate-800">Medicine stock</h2>
            <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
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
                searchInput: "mb-4 w-full rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-sm",
              }}
            />
          </div>
        </div>
      </section>

      {/* LICENSING */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-6 sm:grid-cols-2">
          <ModCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <ModCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-slate-900 p-10 text-white">
          <div>
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            <p className="mt-2 text-slate-300">{d.address}</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function StatChip({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
      <Icon name={icon} className="h-5 w-5 text-emerald-100" />
      <span>
        <span className="block max-w-[10rem] truncate text-sm font-bold leading-tight">{value}</span>
        <span className="block text-xs text-emerald-100">{label}</span>
      </span>
    </div>
  );
}

function ModCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
      <h3 className="mb-3 text-base font-bold text-emerald-700">{title}</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-400">{k}</dt>
            <dd className="text-right font-semibold text-slate-700">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/* 3. MINIMAL — airy editorial website, centred, pure typography              */
/* ========================================================================== */

function Minimal(d: TemplateData) {
  const points: { title: string; body: string }[] = [
    { title: "Licensed", body: "Valid UP FSDA drug licences, on public record." },
    { title: "Pharmacist-led", body: `${d.pharmacistName || "A registered pharmacist"} oversees dispensing.` },
    { title: "Transparent", body: `${d.stockItems.length} medicines, openly listed with pricing.` },
  ];
  return (
    <>
      {/* HERO */}
      <section className="mx-auto max-w-3xl px-6 pt-20 pb-14 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-slate-400">{kind(d.isHospital)} — UP FSDA Disclosure</p>
        <h1 className="mt-6 text-5xl font-light tracking-tight text-slate-900 sm:text-6xl">{d.name}</h1>
        <p className="mx-auto mt-6 max-w-xl text-lg font-light leading-relaxed text-slate-500">
          A calm, carefully-run pharmacy. Genuine medicines, honest pricing, and a
          registered pharmacist you can rely on.
        </p>
        <div className="mt-8 flex items-center justify-center gap-6 text-sm">
          <a href="#stock" className="border-b border-slate-800 pb-0.5 font-medium text-slate-800">View stock</a>
          {d.phone && <a href={telHref(d.phone)} className="border-b border-transparent pb-0.5 text-slate-500 hover:border-slate-300">{d.phone}</a>}
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-6"><hr className="border-slate-200" /></div>

      {/* PRINCIPLES */}
      <section className="mx-auto max-w-3xl px-6 py-16">
        <div className="grid gap-10 sm:grid-cols-3">
          {points.map((p) => (
            <div key={p.title}>
              <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-slate-700">{p.title}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-500">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING */}
      <section className="mx-auto max-w-3xl border-t border-slate-200 px-6 py-14">
        <h2 className="text-xs font-medium uppercase tracking-[0.25em] text-slate-400">Licensing &amp; pharmacist</h2>
        <div className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <MinRow label="Drug licence number(s)" value={d.licenceNumbers || "—"} />
          <MinRow label="Licence holder" value={d.licenceHolder || "—"} />
          <MinRow label="Registered pharmacist" value={d.pharmacistName || "—"} />
          <MinRow label="Registration no." value={d.pharmacistReg || "—"} />
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-3xl scroll-mt-20 border-t border-slate-200 px-6 py-14">
        <div className="mb-6 flex items-baseline justify-between">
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
          }}
        />
      </section>

      {/* CONTACT */}
      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-3xl px-6 py-12 text-center">
          <p className="font-light text-slate-500">{d.address}</p>
          {d.phone && <a href={telHref(d.phone)} className="mt-2 inline-block text-lg font-light text-slate-800">{d.phone}</a>}
        </div>
      </section>
    </>
  );
}

function MinRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-1 text-lg font-light text-slate-800">{value}</dd>
    </div>
  );
}

/* ========================================================================== */
/* 4. BOLD — dramatic dark brand website with a photo cover + stats band      */
/* ========================================================================== */

function Bold(d: TemplateData) {
  return (
    <>
      {/* HERO (dark, full-bleed, photo cover) */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        {(d.shopImageSrc ?? d.photoSrc) && (
          <Photo src={(d.shopImageSrc ?? d.photoSrc)!} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        )}
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-900/90 via-slate-900/70 to-emerald-900/30" />
        <div className="relative mx-auto max-w-6xl px-6 py-24 lg:py-32">
          <span className="inline-block bg-emerald-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-900">{kind(d.isHospital)} · UP FSDA</span>
          <h1 className="mt-6 max-w-4xl text-6xl font-black leading-[0.95] tracking-tight sm:text-7xl">{d.name}</h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">Your medicines, sorted. Genuine stock, a registered pharmacist, and nothing hidden.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#stock" className="bg-emerald-400 px-6 py-3 text-sm font-black uppercase tracking-wide text-slate-900 hover:bg-emerald-300">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="border-2 border-white/30 px-6 py-3 text-sm font-black uppercase tracking-wide text-white hover:bg-white/10">Call {d.phone}</a>
            )}
          </div>
        </div>
      </section>

      {/* STATS BAND */}
      <section className="bg-emerald-400 text-slate-900">
        <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-slate-900/15 px-6 py-10 text-center">
          <BoldStat value={`${d.stockItems.length}`} label="Medicines in stock" />
          <BoldStat value="100%" label="FSDA-compliant" />
          <BoldStat value="On-site" label="Registered pharmacist" />
        </div>
      </section>

      {/* ABOUT / LICENSING (dark) */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-black uppercase tracking-tight">The details, in the open</h2>
          <p className="mt-3 max-w-xl text-slate-400">Everything the FSDA asks us to publish — licence, licence holder and pharmacist — right here.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <BoldCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
            <BoldCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
          </div>
        </div>
      </section>

      {/* STOCK (dramatic) */}
      <section id="stock" className="scroll-mt-20 bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-black uppercase tracking-tight">Medicine stock</h2>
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
            }}
          />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-emerald-400 text-slate-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tight">Visit the counter</h2>
            <p className="mt-2 font-medium">{d.address}</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="bg-slate-900 px-6 py-3 text-sm font-black uppercase tracking-wide text-white hover:bg-slate-800">Call {d.phone}</a>
          )}
        </div>
      </section>
    </>
  );
}

function BoldStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="px-2">
      <div className="text-4xl font-black tracking-tight sm:text-5xl">{value}</div>
      <div className="mt-1 text-xs font-bold uppercase tracking-wide">{label}</div>
    </div>
  );
}

function BoldCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-xl border-2 border-slate-700 bg-slate-800 p-6">
      <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-emerald-400">{title}</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-400">{k}</dt>
            <dd className="text-right font-bold text-white">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/* 5. CLINICAL — clean blue healthcare website (NOT a form)                   */
/* ========================================================================== */

function Clinical(d: TemplateData) {
  const info: { icon: IconName; title: string; body: string }[] = [
    { icon: "shield", title: "Licensed & regulated", body: "We operate under valid UP FSDA drug licences." },
    { icon: "badge", title: "Registered pharmacist", body: `${d.pharmacistName || "On staff"}${d.pharmacistReg ? ` · Reg. ${d.pharmacistReg}` : ""}` },
    { icon: "clock", title: "Stock kept current", body: d.stockLabel },
  ];
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-sky-100 bg-gradient-to-b from-sky-50 to-white">
        <HeroBg src={d.shopImageSrc} tone="light" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
              <Icon name="cross" className="h-3.5 w-3.5" /> UP FSDA Public Disclosure
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{d.name}</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              A professional {kind(d.isHospital).toLowerCase()} committed to safe,
              genuine medicine and clear public information for every patient.
            </p>
            <p className="mt-5 flex items-start gap-2 text-slate-600">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" /> {d.address}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#stock" className="rounded-lg bg-sky-600 px-5 py-3 font-semibold text-white hover:bg-sky-700">View medicine stock</a>
              {d.phone && (
                <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-white px-5 py-3 font-semibold text-sky-700 hover:bg-sky-50">
                  <Icon name="phone" className="h-4 w-4" /> {d.phone}
                </a>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-lg shadow-sky-100/50">
            <div className="flex items-center gap-4">
              {d.photoSrc ? (
                <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-16 w-16 rounded-xl object-cover ring-1 ring-sky-100" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-sky-50 text-sky-500"><Icon name="badge" className="h-8 w-8" /></div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-600">Registered pharmacist</p>
                <p className="font-semibold text-slate-800">{d.pharmacistName || "On record"}</p>
                <p className="text-sm text-slate-500">{d.pharmacistReg || ""}</p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              {([
                ["Drug licence", d.licenceNumbers || "On record"],
                ["Licence holder", d.licenceHolder || "On record"],
                ["Stock updated", d.fresh ? "Recently" : "See register"],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 rounded-lg bg-sky-50/70 px-3 py-2 text-sm">
                  <span className="text-slate-500">{k}</span>
                  <span className="truncate text-right font-semibold text-slate-800">{v}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 text-xs">✓</span>
                All FSDA requirements met
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PATIENT INFO */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900">Patient information</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {info.map((c) => (
            <div key={c.title} className="rounded-2xl border border-sky-100 bg-white p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Icon name={c.icon} className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">{c.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING */}
      <section className="border-y border-sky-100 bg-sky-50/50">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-14 sm:grid-cols-2">
          <ClinicalCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <ClinicalCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Medicine stock</h2>
            <p className="mt-2 max-w-xl text-slate-600">Search our current register for availability, brand and pricing.</p>
          </div>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-white p-6">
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
              searchInput: "mb-4 w-full rounded-lg border border-sky-200 px-3 py-2 text-sm outline-none focus:border-sky-500 sm:max-w-sm",
            }}
          />
        </div>
      </section>

      {/* CONTACT */}
      <section className="bg-sky-700 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-12">
          <div>
            <h2 className="text-2xl font-bold">Visit or call us</h2>
            <p className="mt-2 flex items-start gap-2 text-sky-100">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> {d.address}
            </p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-sky-700 hover:bg-sky-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function ClinicalCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white">
      <h3 className="border-b border-sky-100 bg-sky-50/70 px-5 py-3 text-sm font-bold uppercase tracking-wide text-sky-800">{title}</h3>
      <dl className="space-y-2 px-5 py-4 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-semibold text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/* 6. WARM — friendly neighbourhood apothecary, warm amber & rose tones        */
/* ========================================================================== */

function Warm(d: TemplateData) {
  const features: { icon: IconName; title: string; body: string }[] = [
    { icon: "pill", title: "Everyday medicines", body: "Prescription and daily-need medicines, kept in genuine, fresh stock." },
    { icon: "badge", title: "A pharmacist who knows you", body: d.pharmacistName ? `${d.pharmacistName} is here to help and advise.` : "A registered pharmacist on hand to help and advise." },
    { icon: "shield", title: "Licensed & open", body: "Our UP FSDA licence and pharmacist details are on this page for anyone to see." },
  ];
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-amber-100 bg-gradient-to-b from-amber-50 via-orange-50/60 to-white">
        <HeroBg src={d.shopImageSrc} tone="light" />
        <div className="relative z-10 mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            <Icon name="shield" className="h-3.5 w-3.5" /> UP FSDA-Verified {kind(d.isHospital)}
          </span>
          <h1 className="mt-5 max-w-3xl font-serif text-5xl font-bold tracking-tight text-amber-950 sm:text-6xl">{d.name}</h1>
          <p className="mt-5 max-w-xl text-lg text-amber-900/80">
            Your friendly neighbourhood pharmacy — honest advice, genuine medicines,
            and a stock list you&apos;re always welcome to check.
          </p>
          <p className="mt-5 flex items-start gap-2 text-amber-900/80">
            <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /> {d.address}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#stock" className="rounded-full bg-amber-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-amber-700">Browse our stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white/80 px-6 py-3 font-semibold text-amber-800 hover:bg-amber-50">
                <Icon name="phone" className="h-4 w-4" /> {d.phone}
              </a>
            )}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <WarmChip icon="pill" value={`${d.stockItems.length}`} label="medicines" />
            <WarmChip icon="badge" value={d.pharmacistName || "On duty"} label="pharmacist" />
            <WarmChip icon="clock" value={d.fresh ? "Fresh" : "Live"} label="stock" />
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl border border-amber-100 bg-amber-50/40 p-7">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Icon name={f.icon} className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-amber-950">{f.title}</h3>
              <p className="mt-2 text-sm text-amber-900/70">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING */}
      <section className="border-y border-amber-100 bg-orange-50/50">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 sm:grid-cols-2">
          <WarmCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <WarmCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-3xl font-bold text-amber-950">Our medicine stock</h2>
            <p className="mt-2 max-w-xl text-amber-900/70">Search our regularly-updated register for availability, brand and pricing.</p>
          </div>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="rounded-3xl border border-amber-100 bg-white p-6 shadow-sm">
          <StockList
            d={d}
            theme={{
              wrap: "overflow-x-auto rounded-2xl ring-1 ring-amber-100",
              thead: "bg-amber-50 text-xs uppercase text-amber-700",
              th: "px-4 py-3",
              trBase: "bg-white",
              trAlt: "bg-amber-50/40",
              td: "px-4 py-3 border-t border-amber-50",
              empty: "py-8 text-center text-amber-700/50",
              searchInput: "mb-4 w-full rounded-full border border-amber-200 px-4 py-2 text-sm outline-none focus:border-amber-500 sm:max-w-sm",
            }}
          />
        </div>
      </section>

      {/* VISIT */}
      <section className="bg-amber-600 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
          <div>
            <h2 className="font-serif text-2xl font-bold">Come and see us</h2>
            <p className="mt-2 flex items-start gap-2 text-amber-50">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" /> {d.address}
            </p>
            <p className="mt-1 text-sm text-amber-100">Scan the QR standee at our counter to open this page.</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-amber-700 hover:bg-amber-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function WarmChip({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-3 rounded-2xl border border-amber-200 bg-white/70 px-4 py-3">
      <Icon name={icon} className="h-5 w-5 text-amber-600" />
      <span>
        <span className="block max-w-[10rem] truncate text-sm font-bold leading-tight text-amber-950">{value}</span>
        <span className="block text-xs text-amber-700">{label}</span>
      </span>
    </div>
  );
}

function WarmCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-3xl border border-amber-100 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-base font-bold text-amber-700">{title}</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-amber-900/50">{k}</dt>
            <dd className="text-right font-semibold text-amber-950">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/* 7. ROYAL — premium deep indigo-violet brand site with a glowing hero        */
/* ========================================================================== */

function Royal(d: TemplateData) {
  const services: { icon: IconName; title: string; body: string }[] = [
    { icon: "pill", title: "Curated medicine range", body: "A broad, regularly-refreshed range from trusted manufacturers — searchable below." },
    { icon: "badge", title: "Expert pharmacist care", body: d.pharmacistName ? `${d.pharmacistName} oversees safe, correct dispensing.` : "A registered pharmacist oversees dispensing." },
    { icon: "shield", title: "Fully transparent", body: "Licence, pharmacist and live stock — all publicly verifiable on this page." },
  ];
  return (
    <>
      {/* HERO (glowing gradient) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900 text-white">
        <HeroBg src={d.shopImageSrc} tone="dark" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 lg:py-28">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-violet-100 ring-1 ring-white/20 backdrop-blur">
            <Icon name="shield" className="h-3.5 w-3.5" /> UP FSDA-Verified {kind(d.isHospital)}
          </span>
          <h1 className="mt-6 max-w-3xl text-5xl font-extrabold tracking-tight sm:text-6xl">
            <span className="bg-gradient-to-r from-white via-violet-100 to-fuchsia-200 bg-clip-text text-transparent">{d.name}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-violet-100/90">
            A premium pharmacy experience — genuine medicines, expert guidance and a
            stock register you can search in seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#stock" className="rounded-full bg-white px-6 py-3 font-semibold text-violet-800 hover:bg-violet-50">Browse stock</a>
            {d.phone && (
              <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">
                <Icon name="phone" className="h-4 w-4" /> {d.phone}
              </a>
            )}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <RoyalChip icon="pill" value={`${d.stockItems.length}`} label="medicines" />
            <RoyalChip icon="badge" value={d.pharmacistName || "On duty"} label="pharmacist" />
            <RoyalChip icon="clock" value={d.fresh ? "Fresh" : "Live"} label="stock" />
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900">What we offer</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-violet-100">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Icon name={s.icon} className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-800">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LICENSING */}
      <section className="border-y border-violet-100 bg-violet-50/50">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 sm:grid-cols-2">
          <RoyalCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <RoyalCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </div>
      </section>

      {/* STOCK */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-bold text-slate-900">Medicine stock</h2>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-violet-100">
          <StockList
            d={d}
            theme={{
              wrap: "overflow-x-auto rounded-2xl ring-1 ring-violet-100",
              thead: "bg-violet-50 text-xs uppercase text-violet-700",
              th: "px-4 py-3",
              trBase: "bg-white",
              trAlt: "bg-violet-50/40",
              td: "px-4 py-3 border-t border-violet-50",
              empty: "py-8 text-center text-violet-700/50",
              searchInput: "mb-4 w-full rounded-full border border-violet-200 px-4 py-2 text-sm outline-none focus:border-violet-500 sm:max-w-sm",
            }}
          />
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-indigo-900 to-violet-800 p-10 text-white">
          <div>
            <h2 className="text-2xl font-bold">Visit us at the counter</h2>
            <p className="mt-2 text-violet-100">{d.address}</p>
          </div>
          {d.phone && (
            <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-violet-800 hover:bg-violet-50">
              <Icon name="phone" className="h-4 w-4" /> Call {d.phone}
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function RoyalChip({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur">
      <Icon name={icon} className="h-5 w-5 text-violet-200" />
      <span>
        <span className="block max-w-[10rem] truncate text-sm font-bold leading-tight">{value}</span>
        <span className="block text-xs text-violet-200">{label}</span>
      </span>
    </div>
  );
}

function RoyalCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-violet-100">
      <h3 className="mb-3 text-base font-bold text-violet-700">{title}</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-400">{k}</dt>
            <dd className="text-right font-semibold text-slate-700">{v}</dd>
          </div>
        ))}
      </dl>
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
