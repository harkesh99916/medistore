import { StockTable, type StockRow, type StockTheme } from "./StockTable";
import { Carousel, type CarouselSlide } from "./Carousel";
import { Icon, type IconName } from "./icons";

export type { StockRow } from "./StockTable";

/** Data every template receives — mapped from the Prisma store in page.tsx.
 * Templates render only the page BODY; the shared SiteHeader/SiteFooter and the
 * max-w-6xl container are provided by page.tsx.
 *
 * The five templates are intentionally DIFFERENT layouts, not just re-skins:
 *   classic  — homepage with an icon feature strip + two info cards
 *   modern   — hero + auto-rotating highlight carousel
 *   minimal  — single narrow editorial column, no boxes, no media
 *   bold     — full-bleed photo cover + two-column (stock | sidebar) layout
 *   clinical — official government-style form with a bordered register
 */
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
  { key: "classic", label: "Classic", description: "Business homepage: hero, a row of trust tiles, then licence & stock." },
  { key: "modern", label: "Modern", description: "Gradient hero with a rotating highlights carousel and card stock list." },
  { key: "minimal", label: "Minimal", description: "One narrow column, no boxes or images — pure typography." },
  { key: "bold", label: "Bold", description: "Full-bleed photo cover with a two-column stock + sidebar layout." },
  { key: "clinical", label: "Clinical", description: "Official FSDA form look: bordered header grid and a dense register." },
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
const SEARCH_LIGHT =
  "mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-xs";

const freshBadge = (fresh: boolean) =>
  `rounded-full px-3 py-1 text-xs font-semibold ${fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`;

/* ========================================================================== */
/* 1. CLASSIC — business homepage: hero + icon trust strip + two info cards   */
/* ========================================================================== */

function Classic(d: TemplateData) {
  const tiles: { icon: IconName; label: string; sub: string }[] = [
    { icon: "shield", label: "FSDA-compliant", sub: "Licence publicly disclosed" },
    { icon: "badge", label: "Registered pharmacist", sub: d.pharmacistName || "On record" },
    { icon: "clipboard", label: `${d.stockItems.length} medicines`, sub: "Live stock register" },
    { icon: d.fresh ? "clock" : "doc", label: d.fresh ? "Updated weekly" : "Stock register", sub: d.fresh ? "Fresh stock data" : "See below" },
  ];
  return (
    <>
      <header className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-6 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              {kind(d.isHospital)} • UP FSDA Disclosure
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">{d.name}</h1>
            <p className="mt-3 flex items-start gap-2 text-slate-600">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
              {d.address}
            </p>
            {d.phone && (
              <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                <Icon name="phone" className="h-4 w-4 text-slate-400" />
                {d.phone}
              </p>
            )}
          </div>
          {d.photoSrc ? (
            <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-36 w-36 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200" />
          ) : (
            <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-500">
              <Icon name="cross" className="h-16 w-16" />
            </div>
          )}
        </div>
      </header>

      {/* icon trust strip — the "gallery" that suits a clean homepage */}
      <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Icon name={t.icon} className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">{t.label}</p>
            <p className="truncate text-xs text-slate-500">{t.sub}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-3 text-lg font-semibold">Drug Licence</h2>
          <dl className="space-y-1 text-sm">
            <KV k="Licence number(s)" v={d.licenceNumbers || "—"} />
            <KV k="Licence holder" v={d.licenceHolder || "—"} />
          </dl>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-3 text-lg font-semibold">Registered Pharmacist</h2>
          <dl className="space-y-1 text-sm">
            <KV k="Name" v={d.pharmacistName || "—"} />
            <KV k="Registration no." v={d.pharmacistReg || "—"} />
          </dl>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Medicine Stock</h2>
          <span className={freshBadge(d.fresh)}>{d.stockLabel}</span>
        </div>
        <StockTable
          items={d.stockItems}
          isHospital={d.isHospital}
          theme={classicStock}
        />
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

/* ========================================================================== */
/* 2. MODERN — gradient hero + auto-rotating highlights carousel              */
/* ========================================================================== */

function Modern(d: TemplateData) {
  const slides: CarouselSlide[] = [
    { icon: "shield", title: "FSDA-Compliant Pharmacy", text: "Licence and pharmacist details are publicly disclosed, as required by UP FSDA." },
    { icon: "clock", title: d.fresh ? "Stock Updated Regularly" : "Live Stock Register", text: d.stockLabel },
    { icon: "badge", title: "Registered Pharmacist", text: `${d.pharmacistName || "On record"}${d.pharmacistReg ? ` · Reg. ${d.pharmacistReg}` : ""}` },
    { icon: "qr", title: "Verify at the Counter", text: "A QR standee at the billing counter links straight to this page." },
  ];
  return (
    <>
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-500 p-8 text-white shadow-lg sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
              {kind(d.isHospital)} • UP FSDA Disclosure
            </p>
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

      {/* rotating highlights — the carousel that suits a modern landing page */}
      <section className="mt-6">
        <Carousel slides={slides} />
      </section>

      <section className="mt-6 grid gap-5 sm:grid-cols-2">
        <ModCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
        <ModCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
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
            searchInput:
              "mb-4 w-full rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-emerald-500 sm:max-w-sm",
          }}
        />
      </section>
    </>
  );
}

/* ========================================================================== */
/* 3. MINIMAL — single narrow editorial column, no boxes, no media            */
/* ========================================================================== */

function Minimal(d: TemplateData) {
  return (
    <div className="mx-auto max-w-2xl">
      <header className="border-b border-slate-200 pb-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-slate-400">
          {kind(d.isHospital)} — UP FSDA Disclosure
        </p>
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
            searchInput:
              "mb-5 w-full border-0 border-b border-slate-200 bg-transparent px-0 py-2 text-sm outline-none focus:border-slate-800 sm:max-w-xs",
          }}
        />
      </section>
    </div>
  );
}

/* ========================================================================== */
/* 4. BOLD — full-bleed photo cover + two-column (stock | sidebar) layout     */
/* ========================================================================== */

function Bold(d: TemplateData) {
  return (
    <>
      {/* full-bleed cover; the single photo becomes a dramatic background */}
      <header className="relative overflow-hidden rounded-3xl bg-slate-900 text-white">
        {d.photoSrc && (
          <Photo src={d.photoSrc} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-emerald-900/30" />
        <div className="relative p-8 sm:p-12">
          <span className="inline-block rounded bg-emerald-400 px-2 py-1 text-xs font-black uppercase tracking-wider text-slate-900">
            {kind(d.isHospital)} • UP FSDA
          </span>
          <h1 className="mt-5 text-5xl font-black leading-none tracking-tight sm:text-6xl">{d.name}</h1>
          <p className="mt-4 max-w-xl font-medium text-slate-200">{d.address}</p>
          {d.phone && <p className="mt-1 font-semibold text-emerald-300">☎ {d.phone}</p>}
        </div>
      </header>

      {/* bold icon tiles */}
      <section className="mt-5 grid grid-cols-3 gap-4">
        <BoldTile icon="shield" label="FSDA-compliant" />
        <BoldTile icon="pill" label={`${d.stockItems.length} medicines`} />
        <BoldTile icon={d.fresh ? "clock" : "clipboard"} label={d.fresh ? "Updated weekly" : "Live register"} />
      </section>

      {/* two-column: stock takes the stage, licence/pharmacist in a sidebar */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border-2 border-slate-700 bg-slate-800 p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-black uppercase tracking-tight text-white">Medicine Stock</h2>
            <span className={`rounded px-3 py-1 text-xs font-black uppercase ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-400 text-slate-900"}`}>
              {d.stockLabel}
            </span>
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
              searchInput:
                "mb-4 w-full rounded border-2 border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400 sm:max-w-xs",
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
    </>
  );
}

/* ========================================================================== */
/* 5. CLINICAL — official FSDA form: bordered header grid + dense register    */
/* ========================================================================== */

function Clinical(d: TemplateData) {
  return (
    <>
      <div className="border-2 border-blue-800 bg-white">
        <div className="border-b-2 border-blue-800 bg-blue-800 px-4 py-2 text-center">
          <h1 className="text-base font-bold uppercase tracking-wide text-white">
            Form of Public Disclosure — {kind(d.isHospital)}
          </h1>
          <p className="text-[11px] text-blue-100">Government of Uttar Pradesh · Food Safety &amp; Drug Administration</p>
        </div>

        {/* official form header grid */}
        <table className="w-full border-collapse text-sm">
          <tbody>
            <tr>
              <td rowSpan={3} className="w-28 border border-blue-200 p-2 text-center align-top">
                {d.photoSrc ? (
                  <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="mx-auto h-24 w-20 border border-blue-300 object-cover" />
                ) : (
                  <div className="mx-auto flex h-24 w-20 items-center justify-center border border-blue-300 bg-blue-50 text-blue-400">
                    <Icon name="badge" className="h-10 w-10" />
                  </div>
                )}
              </td>
              <FormField label="Name of establishment" value={d.name} />
            </tr>
            <tr><FormField label="Address" value={d.address} /></tr>
            <tr><FormField label="Contact" value={d.phone || "—"} /></tr>
          </tbody>
        </table>

        {/* fielded licence + pharmacist blocks */}
        <table className="w-full border-collapse border-t border-blue-200 text-sm">
          <tbody>
            <tr>
              <FormField label="Drug licence number(s)" value={d.licenceNumbers || "—"} />
              <FormField label="Licence holder" value={d.licenceHolder || "—"} />
            </tr>
            <tr>
              <FormField label="Registered pharmacist" value={d.pharmacistName || "—"} />
              <FormField label="Registration no." value={d.pharmacistReg || "—"} />
            </tr>
          </tbody>
        </table>
      </div>

      <section className="mt-4 border-2 border-blue-800 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-800 px-4 py-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-white">Medicine Stock Register</h2>
          <span className={`px-2 py-0.5 text-xs font-bold ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-300 text-slate-900"}`}>
            {d.stockLabel}
          </span>
        </div>
        <div className="p-4">
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
            theme={{
              wrap: "overflow-x-auto border border-blue-200",
              thead: "bg-blue-100 text-xs uppercase text-blue-900",
              th: "border border-blue-100 px-3 py-2",
              trBase: "bg-white",
              trAlt: "bg-sky-50",
              td: "border border-blue-100 px-3 py-2",
              empty: "py-6 text-center text-slate-400",
              searchInput:
                "mb-4 w-full rounded border border-blue-300 px-3 py-2 text-sm outline-none focus:border-blue-600 sm:max-w-xs",
            }}
          />
        </div>
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Small shared bits                                                          */
/* -------------------------------------------------------------------------- */

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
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

function ModCard({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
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

function FormField({ label, value }: { label: string; value: string }) {
  return (
    <td className="border border-blue-200 p-2.5 align-top">
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-blue-700">{label}</span>
      <span className="mt-0.5 block font-medium text-slate-800">{value}</span>
    </td>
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
