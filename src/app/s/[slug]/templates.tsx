import Link from "next/link";

/** Data every template receives — mapped from the Prisma store in page.tsx. */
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

export type StockRow = {
  id: string;
  name: string;
  brand: string | null;
  manufacturer: string | null;
  generic: string | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  quantity: number | null;
};

export type TemplateKey = "classic" | "modern" | "minimal" | "bold" | "clinical";

export const TEMPLATES: { key: TemplateKey; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Clean white cards, emerald accents — the safe professional default." },
  { key: "modern", label: "Modern", description: "Gradient header with soft rounded cards for the stock list." },
  { key: "minimal", label: "Minimal", description: "Lots of whitespace, thin dividers, understated and typographic." },
  { key: "bold", label: "Bold", description: "Dark high-contrast header band and large type — stands out." },
  { key: "clinical", label: "Clinical", description: "Blue medical/form look with a dense striped stock table." },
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

type TableTheme = {
  wrap: string;
  thead: string;
  th: string;
  tr: (i: number) => string;
  td: string;
  empty: string;
};

function StockTable({
  items,
  isHospital,
  theme,
}: {
  items: StockRow[];
  isHospital: boolean;
  theme: TableTheme;
}) {
  const cols = isHospital ? 7 : 5;
  return (
    <div className={theme.wrap}>
      <table className="w-full text-left text-sm">
        <thead className={theme.thead}>
          <tr>
            <th className={theme.th}>Medicine</th>
            <th className={theme.th}>Manufacturer</th>
            <th className={theme.th}>Generic</th>
            <th className={theme.th}>MRP (₹)</th>
            {isHospital && <th className={theme.th}>PTR (₹)</th>}
            {isHospital && <th className={theme.th}>PTC (₹)</th>}
            <th className={theme.th}>In stock</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={cols} className={theme.empty}>
                No stock uploaded yet.
              </td>
            </tr>
          ) : (
            items.map((item, i) => (
              <tr key={item.id} className={theme.tr(i)}>
                <td className={`${theme.td} font-medium`}>
                  {item.name}
                  {item.brand ? <span className="opacity-50"> · {item.brand}</span> : null}
                </td>
                <td className={`${theme.td} opacity-80`}>{item.manufacturer || "—"}</td>
                <td className={`${theme.td} opacity-80`}>{item.generic || "—"}</td>
                <td className={theme.td}>{item.mrp != null ? item.mrp.toFixed(2) : "—"}</td>
                {isHospital && <td className={theme.td}>{item.ptr != null ? item.ptr.toFixed(2) : "—"}</td>}
                {isHospital && <td className={theme.td}>{item.ptc != null ? item.ptc.toFixed(2) : "—"}</td>}
                <td className={theme.td}>{item.quantity != null ? item.quantity : "—"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function Disclaimer({ className }: { className: string }) {
  return (
    <span className={className}>
      Published for UP FSDA transparency (Order FSDA/OC/2026-27/3208). Data maintained by the store.
    </span>
  );
}

const kind = (isHospital: boolean) => (isHospital ? "Hospital Pharmacy" : "Retail Pharmacy");

/* -------------------------------------------------------------------------- */
/* 1. CLASSIC                                                                 */
/* -------------------------------------------------------------------------- */

function Classic(d: TemplateData) {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              {kind(d.isHospital)} • UP FSDA Disclosure
            </p>
            <h1 className="mt-1 text-3xl font-bold">{d.name}</h1>
            <p className="mt-2 max-w-xl text-slate-600">{d.address}</p>
            {d.phone && <p className="mt-1 text-sm text-slate-500">Phone: {d.phone}</p>}
          </div>
          {d.photoSrc && (
            <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-28 w-28 rounded-lg object-cover ring-1 ring-slate-200" />
          )}
        </div>
      </header>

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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Medicine Stock</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${d.fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
            {d.stockLabel}
          </span>
        </div>
        <div className="mt-4">
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
            theme={{
              wrap: "overflow-x-auto",
              thead: "border-b text-xs uppercase text-slate-500",
              th: "py-2 pr-4",
              tr: () => "border-b border-slate-100",
              td: "py-2 pr-4",
              empty: "py-6 text-center text-slate-400",
            }}
          />
        </div>
      </section>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <Disclaimer className="" />
        <Link href={`/s/${d.slug}/standee`} className="font-semibold text-emerald-600 hover:underline">
          Counter QR standee →
        </Link>
      </footer>
    </main>
  );

  function KV({ k, v }: { k: string; v: string }) {
    return (
      <div className="flex justify-between gap-4">
        <dt className="text-slate-500">{k}</dt>
        <dd className="text-right font-medium">{v}</dd>
      </div>
    );
  }
}

/* -------------------------------------------------------------------------- */
/* 2. MODERN                                                                  */
/* -------------------------------------------------------------------------- */

function Modern(d: TemplateData) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-slate-50">
      <main className="mx-auto max-w-4xl px-6 py-10">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-500 p-8 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
                {kind(d.isHospital)} • UP FSDA Disclosure
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{d.name}</h1>
              <p className="mt-2 max-w-xl text-emerald-50">{d.address}</p>
              {d.phone && <p className="mt-1 text-sm text-emerald-100">Phone: {d.phone}</p>}
            </div>
            {d.photoSrc && (
              <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-28 w-28 rounded-2xl object-cover ring-4 ring-white/40" />
            )}
          </div>
        </header>

        <section className="mt-6 grid gap-5 sm:grid-cols-2">
          <ModCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <ModCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </section>

        <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-800">Medicine Stock</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${d.fresh ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
              {d.stockLabel}
            </span>
          </div>
          <div className="mt-4">
            <StockTable
              items={d.stockItems}
              isHospital={d.isHospital}
              theme={{
                wrap: "overflow-x-auto rounded-2xl ring-1 ring-slate-100",
                thead: "bg-slate-50 text-xs uppercase text-slate-500",
                th: "px-4 py-3",
                tr: (i) => (i % 2 ? "bg-slate-50/50" : "bg-white"),
                td: "px-4 py-3",
                empty: "py-8 text-center text-slate-400",
              }}
            />
          </div>
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <Disclaimer className="" />
          <Link href={`/s/${d.slug}/standee`} className="rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
            Counter QR standee →
          </Link>
        </footer>
      </main>
    </div>
  );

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
}

/* -------------------------------------------------------------------------- */
/* 3. MINIMAL                                                                 */
/* -------------------------------------------------------------------------- */

function Minimal(d: TemplateData) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <header className="flex items-start justify-between gap-6 border-b border-slate-200 pb-8">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400">
            {kind(d.isHospital)} — UP FSDA Disclosure
          </p>
          <h1 className="mt-3 text-3xl font-light tracking-tight text-slate-900">{d.name}</h1>
          <p className="mt-2 text-sm text-slate-500">{d.address}</p>
          {d.phone && <p className="mt-0.5 text-sm text-slate-400">{d.phone}</p>}
        </div>
        {d.photoSrc && (
          <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-20 w-20 rounded-full object-cover grayscale" />
        )}
      </header>

      <section className="grid gap-10 py-10 sm:grid-cols-2">
        <MinBlock title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
        <MinBlock title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
      </section>

      <section className="border-t border-slate-200 pt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-slate-400">Medicine Stock</h2>
          <span className={`text-xs ${d.fresh ? "text-emerald-600" : "text-amber-600"}`}>{d.stockLabel}</span>
        </div>
        <div className="mt-4">
          <StockTable
            items={d.stockItems}
            isHospital={d.isHospital}
            theme={{
              wrap: "overflow-x-auto",
              thead: "text-[11px] uppercase tracking-wider text-slate-300",
              th: "py-2 pr-4 font-medium",
              tr: () => "border-t border-slate-100",
              td: "py-3 pr-4 text-slate-600",
              empty: "py-8 text-center text-slate-300",
            }}
          />
        </div>
      </section>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
        <Disclaimer className="" />
        <Link href={`/s/${d.slug}/standee`} className="text-slate-500 underline hover:text-slate-800">
          Counter QR standee
        </Link>
      </footer>
    </main>
  );

  function MinBlock({ title, rows }: { title: string; rows: [string, string][] }) {
    return (
      <div>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-slate-400">{title}</h2>
        <dl className="space-y-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-slate-400">{k}</dt>
              <dd className="mt-0.5 text-slate-800">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
}

/* -------------------------------------------------------------------------- */
/* 4. BOLD                                                                    */
/* -------------------------------------------------------------------------- */

function Bold(d: TemplateData) {
  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-emerald-500">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-5 px-6 py-10">
          <div>
            <p className="inline-block rounded bg-slate-900 px-2 py-1 text-xs font-black uppercase tracking-wider text-emerald-400">
              {kind(d.isHospital)} • UP FSDA
            </p>
            <h1 className="mt-4 text-5xl font-black leading-none tracking-tight text-slate-900">{d.name}</h1>
            <p className="mt-3 max-w-xl font-medium text-emerald-950">{d.address}</p>
            {d.phone && <p className="mt-1 font-semibold text-emerald-900">☎ {d.phone}</p>}
          </div>
          {d.photoSrc && (
            <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-32 w-32 rounded-xl object-cover ring-4 ring-slate-900" />
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <section className="grid gap-5 sm:grid-cols-2">
          <BoldCard title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <BoldCard title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </section>

        <section className="mt-5 rounded-xl border-2 border-slate-700 bg-slate-800 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-black uppercase tracking-tight text-white">Medicine Stock</h2>
            <span className={`rounded px-3 py-1 text-xs font-black uppercase ${d.fresh ? "bg-emerald-400 text-slate-900" : "bg-amber-400 text-slate-900"}`}>
              {d.stockLabel}
            </span>
          </div>
          <div className="mt-4">
            <StockTable
              items={d.stockItems}
              isHospital={d.isHospital}
              theme={{
                wrap: "overflow-x-auto text-slate-200",
                thead: "border-b-2 border-slate-600 text-xs uppercase text-emerald-400",
                th: "py-3 pr-4 font-black",
                tr: () => "border-b border-slate-700",
                td: "py-3 pr-4",
                empty: "py-8 text-center text-slate-500",
              }}
            />
          </div>
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <Disclaimer className="" />
          <Link href={`/s/${d.slug}/standee`} className="rounded bg-emerald-500 px-4 py-2 font-black uppercase text-slate-900 hover:bg-emerald-400">
            QR standee →
          </Link>
        </footer>
      </main>
    </div>
  );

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
}

/* -------------------------------------------------------------------------- */
/* 5. CLINICAL                                                                */
/* -------------------------------------------------------------------------- */

function Clinical(d: TemplateData) {
  return (
    <div className="min-h-screen bg-sky-50">
      <div className="h-2 bg-blue-700" />
      <main className="mx-auto max-w-4xl px-6 py-8">
        <header className="border border-blue-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                {kind(d.isHospital)} · UP FSDA Public Disclosure
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">{d.name}</h1>
              <p className="mt-2 max-w-xl text-sm text-slate-600">{d.address}</p>
              {d.phone && <p className="mt-1 text-sm text-slate-500">Phone: {d.phone}</p>}
            </div>
            {d.photoSrc && (
              <Photo src={d.photoSrc} alt={`Pharmacist ${d.pharmacistName}`} className="h-24 w-24 border border-blue-200 object-cover" />
            )}
          </div>
        </header>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <ClinBlock title="Drug Licence" rows={[["Licence number(s)", d.licenceNumbers || "—"], ["Licence holder", d.licenceHolder || "—"]]} />
          <ClinBlock title="Registered Pharmacist" rows={[["Name", d.pharmacistName || "—"], ["Registration no.", d.pharmacistReg || "—"]]} />
        </section>

        <section className="mt-4 border border-blue-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-700 px-4 py-2.5">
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
                wrap: "overflow-x-auto border border-blue-100",
                thead: "bg-blue-100 text-xs uppercase text-blue-900",
                th: "border border-blue-100 px-3 py-2",
                tr: (i) => (i % 2 ? "bg-sky-50" : "bg-white"),
                td: "border border-blue-100 px-3 py-2",
                empty: "py-6 text-center text-slate-400",
              }}
            />
          </div>
        </section>

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <Disclaimer className="" />
          <Link href={`/s/${d.slug}/standee`} className="font-semibold text-blue-700 hover:underline">
            Counter QR standee →
          </Link>
        </footer>
      </main>
    </div>
  );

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
