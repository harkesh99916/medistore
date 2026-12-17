import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateStoreAction, deleteAccountAction } from "@/app/actions";
import { pharmacistPhotoSrc, shopImageSrc } from "@/lib/photo";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  phototype: "Photo must be a JPG, PNG, WEBP or GIF image (SVG is not allowed).",
  photosize: "Photo is too large. Please use an image under 2 MB.",
  delconfirm: "Store not deleted — the name you typed didn't match exactly.",
};

const TEMPLATES: { key: string; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Trustworthy local-pharmacy site: hero, highlights, about, stock, visit-us." },
  { key: "modern", label: "Modern", description: "Bold gradient landing page with a highlights carousel and big service cards." },
  { key: "minimal", label: "Minimal", description: "Airy editorial site — centred, lots of whitespace, pure typography." },
  { key: "bold", label: "Bold", description: "Dramatic dark brand site with a photo cover and a big stats band." },
  { key: "clinical", label: "Clinical", description: "Clean blue healthcare site with patient-info cards and a tidy register." },
];

export default async function StoreDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { saved, error } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: {
      pharmacist: {
        select: { name: true, regNumber: true, photoUrl: true, photoMime: true },
      },
    },
  });
  if (!store) redirect("/login");

  const p = store.pharmacist;
  const photoSrc = pharmacistPhotoSrc(store.id, p, store.updatedAt.getTime());
  const shopSrc = shopImageSrc(store.id, store, store.updatedAt.getTime());

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Store details</h1>

      {saved && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          Saved. Your public page is updated.
        </p>
      )}
      {error && ERRORS[error] && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{ERRORS[error]}</p>
      )}

      <form action={updateStoreAction} className="space-y-5">
        <Section title="Pharmacy">
          <Field label="Store name" name="name" defaultValue={store.name} required />
          <Textarea
            label="Drug licence number(s)"
            name="licenceNumbers"
            defaultValue={store.licenceNumbers}
            placeholder="Form 20B: ... | Form 21B: ..."
          />
          <Field label="Licence holder name" name="licenceHolder" defaultValue={store.licenceHolder} />
          <Textarea label="Premises address" name="address" defaultValue={store.address} />
          <Field label="Phone (optional)" name="phone" defaultValue={store.phone ?? ""} />
        </Section>

        <Section title="Registered pharmacist">
          <Field label="Pharmacist name" name="pharmacistName" defaultValue={p?.name ?? ""} />
          <Field
            label="Registration number"
            name="pharmacistReg"
            defaultValue={p?.regNumber ?? ""}
          />

          <div className="space-y-2">
            <span className="text-sm font-medium">Pharmacist photograph</span>
            <div className="flex items-start gap-4">
              {photoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoSrc}
                  alt="Current pharmacist photo"
                  className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                  No photo
                </div>
              )}
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  name="pharmacistPhotoFile"
                  accept="image/*"
                  className="block w-full text-sm"
                />
                <p className="text-xs text-slate-400">
                  Upload a JPG/PNG under 2 MB. Leave empty to keep the current photo.
                </p>
                {photoSrc && (
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    <input type="checkbox" name="removePhoto" className="h-4 w-4 rounded border-slate-300" />
                    Remove current photo
                  </label>
                )}
              </div>
            </div>
            <details className="text-xs text-slate-400">
              <summary className="cursor-pointer">Or use an external image URL</summary>
              <input
                name="pharmacistPhotoUrl"
                defaultValue={p?.photoUrl ?? ""}
                placeholder="https://..."
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </details>
          </div>
        </Section>

        <Section title="Storefront photo">
          <p className="text-sm text-slate-500">
            A photo of your shop, shown as a banner at the top of your public page.
          </p>
          <div className="flex items-start gap-4">
            {shopSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shopSrc}
                alt="Current storefront photo"
                className="h-20 w-32 rounded-lg object-cover ring-1 ring-slate-200"
              />
            ) : (
              <div className="flex h-20 w-32 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                No photo
              </div>
            )}
            <div className="flex-1 space-y-2">
              <input type="file" name="shopImageFile" accept="image/*" className="block w-full text-sm" />
              <p className="text-xs text-slate-400">
                Upload a JPG/PNG under 2 MB. Leave empty to keep the current photo.
              </p>
              {shopSrc && (
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  <input type="checkbox" name="removeShopImage" className="h-4 w-4 rounded border-slate-300" />
                  Remove current photo
                </label>
              )}
            </div>
          </div>
          <details className="text-xs text-slate-400">
            <summary className="cursor-pointer">Or use an external image URL</summary>
            <input
              name="shopImageUrl"
              defaultValue={store.shopImageUrl ?? ""}
              placeholder="https://..."
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </details>
        </Section>

        <Section title="Settings">
          <Checkbox
            label="This is a hospital / in-patient pharmacy (show PTR & PTC columns)"
            name="isHospital"
            defaultChecked={store.isHospital}
          />
          <Checkbox
            label="Publish my public page"
            name="published"
            defaultChecked={store.published}
          />
        </Section>

        <Section title="Public page design">
          <p className="text-sm text-slate-500">
            Choose how your public compliance page looks. Click “Preview” to see
            each design with your own data before saving.
          </p>
          <div className="space-y-3">
            {TEMPLATES.map((tpl) => {
              const selected = (store.template || "classic") === tpl.key;
              return (
                <label
                  key={tpl.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="template"
                    value={tpl.key}
                    defaultChecked={selected}
                    className="mt-1 h-4 w-4 border-slate-300 text-emerald-600"
                  />
                  <span className="flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{tpl.label}</span>
                      <a
                        href={`/s/${store.slug}?t=${tpl.key}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-emerald-600 hover:underline"
                      >
                        Preview ↗
                      </a>
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500">
                      {tpl.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            Preview works even before you publish. The design only goes live on
            your public page after you click “Save changes”.
          </p>
        </Section>

        <button className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
          Save changes
        </button>
      </form>

      {/* Danger zone — permanent account/store deletion */}
      <fieldset className="rounded-xl border border-red-200 bg-red-50/50 p-5">
        <legend className="px-1 text-sm font-semibold text-red-600">Danger zone</legend>
        <p className="text-sm text-slate-600">
          Permanently delete this store, its account and all data — stock,
          pharmacist details, imports and reminder history. Your public page and
          QR standee will stop working immediately.{" "}
          <strong className="text-red-700">This cannot be undone.</strong>
        </p>
        <form action={deleteAccountAction} className="mt-4 space-y-3">
          <label className="block">
            <span className="text-sm font-medium">
              Type your store name <strong>{store.name}</strong> to confirm
            </span>
            <input
              name="confirm"
              autoComplete="off"
              placeholder={store.name}
              className="mt-1 w-full rounded-lg border border-red-300 px-3 py-2 outline-none focus:border-red-500"
            />
          </label>
          <button className="rounded-lg bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700">
            Delete store &amp; account
          </button>
        </form>
      </fieldset>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
      <legend className="px-1 text-sm font-semibold text-slate-500">{title}</legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Textarea({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        rows={2}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Checkbox({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-slate-300"
      />
      {label}
    </label>
  );
}
