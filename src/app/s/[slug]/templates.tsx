import { StockTable, type StockRow, type StockTheme } from "./StockTable";
import { Carousel, type CarouselSlide } from "./Carousel";
import { Icon, type IconName } from "./icons";

export type { StockRow } from "./StockTable";

/** Data every template receives — mapped from the Prisma store in page.tsx.
 * Templates render the FULL page body as a real pharmacy website (their own
 * full-bleed section bands with inner max-w-6xl content). The shared
 * SiteHeader/SiteFooter come from page.tsx. */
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
};

export type TemplateKey = "classic" | "modern" | "minimal" | "bold" | "clinical";

export const TEMPLATES: { key: TemplateKey; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Trustworthy local-pharmacy website: hero, highlights, about, stock, visit-us." },
  { key: "modern", label: "Modern", description: "Gradient hero with a rotating highlights carousel and card stock list." },
  { key: "minimal", label: "Minimal", description: "One narrow column, no boxes or images — pure typography." },
  { key: "bold", label: "Bold", description: "Full-bleed photo cover with a two-column stock + sidebar layout." },
  { key: "clinical", label: "Clinical", description: "Blue medical look with a dense stock register." },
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

const kind = (isHospital: boolean) => (isHospital ? "Hospital Pharmacy" : "Retail Pharmacy");
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

const SEARCH_LIGHT =
  "mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-xs";

const freshBadge = (fresh: boolean) =>
  `rounded-full px-3 py-1 text-xs font-semibold ${fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`;

/** Temporary wrapper for templates not yet rebuilt into full websites. */
function LegacyShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-6 py-10">{children}</div>;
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
      {/* ---- HERO ---- */}
      <section className="border-b border-slate-100 bg-gradient-to-b from-emerald-50/70 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-14 lg:grid-cols-2 lg:py-20">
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
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              {d.address}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#stock" className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                Browse our stock
              </a>
              {d.phone && (
                <a href={telHref(d.phone)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                  <Icon name="phone" className="h-4 w-4" /> {d.phone}
                </a>
              )}
            </div>
          </div>

          {/* right visual card */}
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

      {/* ---- HIGHLIGHTS ---- */}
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

      {/* ---- ABOUT / LICENSING ---- */}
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

      {/* ---- STOCK ---- */}
      <section id="stock" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Our medicine stock</h2>
            <p className="mt-2 max-w-xl text-slate-600">
              Search our regularly-updated register for availability, brand and pricing.
            </p>
          </div>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <StockTable items={d.stockItems} isHospital={d.isHospital} theme={classicStock} />
        </div>
      </section>

      {/* ---- VISIT US ---- */}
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
  searchInput: SEARCH_LIGHT,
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
/* 2. MODERN  (to be rebuilt into a full website next)                        */
/* ========================================================================== */

function Modern(d: TemplateData) {
  const slides: CarouselSlide[] = [
    { icon: "shield", title: "FSDA-Compliant Pharmacy", text: "Licence and pharmacist details are publicly disclosed, as required by UP FSDA." },
    { icon: "clock", title: d.fresh ? "Stock Updated Regularly" : "Live Stock Register", text: d.stockLabel },
    { icon: "badge", title: "Registered Pharmacist", text: `${d.pharmacistName || "On record"}${d.pharmacistReg ? ` · Reg. ${d.pharmacistReg}` : ""}` },
    { icon: "qr", title: "Verify at the Counter", text: "A QR standee at the billing counter links straight to this page." },
  ];
  return (
    <LegacyShell>
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-500 p-8 text-white shadow-lg sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">{kind(d.isHospital)} • UP FSDA Disclosure</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">{d.name}</h1>
            <p className="mt-3 max-w-xl text-emerald-50">{d.address}</p>
            {d.phone && <p className="mt-1 text-sm text-emerald-100">Phone: {d.phone}</p>}
          </div>
          {d.photoSrc ? (
            <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-32 w-32 rounded-2xl object-cover ring-4 ring-white/40" />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-white/15 ring-4 ring-white/30">
              <Icon name="cross" className="h-14 w-14 text-white" />
            </div>
          )}
        </div>
      </header>

      <section className="mt-6">
        <Carousel slides={slides} />
      </section>

      <section className="mt-6 grid gap-5 sm:grid-cols-2">
        <ModCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
        <ModCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-800">Medicine Stock</h2>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <StockTable
          items={d.stockItems}
          isHospital={d.isHospital}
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
      </section>
    </LegacyShell>
  );
}

/* ========================================================================== */
/* 3. MINIMAL  (to be rebuilt)                                                 */
/* ========================================================================== */

function Minimal(d: TemplateData) {
  return (
    <LegacyShell>
      <div className="mx-auto max-w-2xl">
        <header className="border-b border-slate-200 pb-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-slate-400">{kind(d.isHospital)} — UP FSDA Disclosure</p>
          <h1 className="mt-4 text-4xl font-light tracking-tight text-slate-900">{d.name}</h1>
          <p className="mt-3 text-sm text-slate-500">{d.address}</p>
          {d.phone && <p className="mt-0.5 text-sm text-slate-400">{d.phone}</p>}
        </header>
        <section className="space-y-8 py-10">
          <MinRow label="Drug licence number(s)" value={d.licenceNumbers || "—"} />
          <MinRow label="Licence holder" value={d.licenceHolder || "—"} />
          <MinRow label="Registered pharmacist" value={d.pharmacistName || "—"} />
          <MinRow label="Pharmacist registration no." value={d.pharmacistReg || "—"} />
        </section>
        <section className="border-t border-slate-200 pt-8">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-sm font-medium uppercase tracking-[0.25em] text-slate-400">Medicine Stock</h2>
            <span className={`text-xs ${d.fresh ? "text-emerald-600" : "text-amber-600"}`}>{d.stockLabel}</span>
          </div>
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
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
      </div>
    </LegacyShell>
  );
}

/* ========================================================================== */
/* 4. BOLD  (to be rebuilt)                                                    */
/* ========================================================================== */

function Bold(d: TemplateData) {
  return (
    <LegacyShell>
      <header className="relative overflow-hidden rounded-3xl bg-slate-900 text-white">
        {d.photoSrc && <Photo src={d.photoSrc} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-emerald-900/30" />
        <div className="relative p-8 sm:p-12">
          <span className="inline-block rounded bg-emerald-400 px-2 py-1 text-xs font-black uppercase tracking-wider text-slate-900">{kind(d.isHospital)} • UP FSDA</span>
          <h1 className="mt-5 text-5xl font-black leading-none tracking-tight sm:text-6xl">{d.name}</h1>
          <p className="mt-4 max-w-xl font-medium text-slate-200">{d.address}</p>
          {d.phone && <p className="mt-1 font-semibold text-emerald-300">☎ {d.phone}</p>}
        </div>
      </header>
      <section className="mt-5 grid grid-cols-3 gap-4">
        <BoldTile icon="shield" label="FSDA-compliant" />
        <BoldTile icon="pill" label={`${d.stockItems.length} medicines`} />
        <BoldTile icon={d.fresh ? "clock" : "clipboard"} label={d.fresh ? "Updated weekly" : "Live register"} />
      </section>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border-2 border-slate-700 bg-slate-800 p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-black uppercase tracking-tight text-white">Medicine Stock</h2>
            <span className={`rounded px-3 py-1 text-xs font-black uppercase ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-400 text-slate-900"}`}>{d.stockLabel}</span>
          </div>
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
            theme={{
              wrap: "overflow-x-auto text-slate-200",
              thead: "border-b-2 border-slate-600 text-xs uppercase text-emerald-400",
              th: "py-3 pr-4 font-black",
              trBase: "border-b border-slate-700",
              trAlt: "border-b border-slate-700",
              td: "py-3 pr-4",
              empty: "py-8 text-center text-slate-500",
              searchInput: "mb-4 w-full rounded border-2 border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400 sm:max-w-xs",
            }}
          />
        </section>
        <aside className="space-y-5">
          <BoldCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <BoldCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
          <div className="rounded-xl bg-emerald-400 p-6 text-slate-900">
            <Icon name="qr" className="h-8 w-8" />
            <p className="mt-3 text-lg font-black uppercase leading-tight">Scan at the counter</p>
            <p className="mt-1 text-sm font-medium">A QR standee links straight to this public page.</p>
          </div>
        </aside>
      </div>
    </LegacyShell>
  );
}

/* ========================================================================== */
/* 5. CLINICAL  (to be rebuilt — no longer a government form)                  */
/* ========================================================================== */

function Clinical(d: TemplateData) {
  return (
    <LegacyShell>
      <header className="border border-blue-200 border-t-4 border-t-blue-700 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">{kind(d.isHospital)} · UP FSDA Public Disclosure</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{d.name}</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">{d.address}</p>
            {d.phone && <p className="mt-1 text-sm text-slate-500">Phone: {d.phone}</p>}
          </div>
          {d.photoSrc ? (
            <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-24 w-24 border border-blue-200 object-cover" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center border border-blue-200 bg-blue-50 text-blue-400"><Icon name="badge" className="h-10 w-10" /></div>
          )}
        </div>
      </header>
      <section className="mt-4 grid gap-4 sm:grid-cols-2">
        <ClinBlock title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
        <ClinBlock title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
      </section>
      <section className="mt-4 border border-blue-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-700 px-4 py-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-white">Medicine Stock Register</h2>
          <span className={`px-2 py-0.5 text-xs font-bold ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-300 text-slate-900"}`}>{d.stockLabel}</span>
        </div>
        <div className="p-4">
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
            theme={{
              wrap: "overflow-x-auto border border-blue-100",
              thead: "bg-blue-100 text-xs uppercase text-blue-900",
              th: "border border-blue-100 px-3 py-2",
              trBase: "bg-white",
              trAlt: "bg-sky-50",
              td: "border border-blue-100 px-3 py-2",
              empty: "py-6 text-center text-slate-400",
              searchInput: "mb-4 w-full rounded border border-blue-300 px-3 py-2 text-sm outline-none focus:border-blue-600 sm:max-w-xs",
            }}
          />
        </div>
      </section>
    </LegacyShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Small shared bits (used by the not-yet-rebuilt templates)                  */
/* -------------------------------------------------------------------------- */

function MinRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-1 text-lg font-light text-slate-800">{value}</dd>
    </div>
  );
}

function ModCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
      <h2 className="mb-3 text-base font-bold text-emerald-700">{title}</h2>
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

function BoldTile({ icon, label }: { icon: IconName; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-slate-800 bg-white p-4 text-center">
      <Icon name={icon} className="h-7 w-7 text-emerald-600" />
      <span className="text-xs font-black uppercase tracking-tight text-slate-900">{label}</span>
    </div>
  );
}

function BoldCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-xl border-2 border-slate-700 bg-slate-800 p-6">
      <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-emerald-400">{title}</h2>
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

function ClinBlock({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="border border-blue-200 bg-white">
      <h2 className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-blue-800">{title}</h2>
      <dl className="space-y-1 px-4 py-3 text-sm">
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

/* -------------------------------------------------------------------------- */

const COMPONENTS: Record<TemplateKey, (d: TemplateData) => React.ReactElement> = {
  classic: Classic,
  modern: Modern,
  minimal: Minimal,
  bold: Bold,
  clinical: Clinical,
};

export function renderTemplate(key: TemplateKey, data: TemplateData) {
  return COMPONENTS[key](data);
}
