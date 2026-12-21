import { redirect } from "next/navigation";
import { ImageInput } from "@/components/ImageInput";
import { requireStoreOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  updateStoreAction,
  addPharmacistAction,
  updatePharmacistAction,
  removePharmacistAction,
} from "@/app/actions";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { pharmacistPhotoSrc, shopImageSrc, usableImageUrl } from "@/lib/photo";
import { TEMPLATES } from "@/app/s/[slug]/templates";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  phototype: "Photo must be a JPG, PNG, WEBP or GIF image (SVG is not allowed).",
  photosize: "Photo is too large. Please use an image under 2 MB.",
  photourl: "That image link won't display. Paste a full link starting with https:// that opens the picture itself.",
  photoshare: "Google Drive / Photos, OneDrive and Dropbox share links open a web page, not a picture. Please upload the photo instead.",
  noname: "Store name can't be empty. Nothing was saved.",
  nopharmacist: "Pharmacist name can't be empty. Nothing was saved.",
};

export default async function StoreDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const session = await requireStoreOwner();
  const { saved, error } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { id: session.storeId },
    include: {
      pharmacists: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          qualification: true,
          regNumber: true,
          photoUrl: true,
          photoMime: true,
        },
      },
    },
  });
  if (!store) redirect("/login");

  const p = store.pharmacists[0] ?? null;
  const additionalPharmacists = store.pharmacists.slice(1);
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
          <Field
            label="Licence validity (optional)"
            name="licenceValidTill"
            defaultValue={store.licenceValidTill ?? ""}
            placeholder="e.g. Valid till 31/12/2028"
          />
          <Field label="Licence holder name" name="licenceHolder" defaultValue={store.licenceHolder} />
          <Textarea label="Premises address" name="address" defaultValue={store.address} />
          <Field label="Phone (optional)" name="phone" defaultValue={store.phone ?? ""} />
        </Section>

        <Section title="Registered pharmacist">
          <Field label="Pharmacist name" name="pharmacistName" defaultValue={p?.name ?? ""} />
          <Field
            label="Qualification (optional)"
            name="pharmacistQualification"
            defaultValue={p?.qualification ?? ""}
            placeholder="e.g. B.Pharm, D.Pharm"
          />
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
                <ImageInput name="pharmacistPhotoFile" className="block w-full text-sm" />
                <p className="text-xs text-slate-400">
                  Upload a JPG or PNG — large phone photos are resized automatically. Leave empty to keep the current photo.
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
                defaultValue={usableImageUrl(p?.photoUrl) ?? ""}
                placeholder="https://..."
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </details>
          </div>
        </Section>

        <Section title="Storefront photo">
          <p className="text-sm text-slate-500">
            A photo of your shop, shown at the top of your public page — as the hero
            background (or the arched feature photo in the Warm design).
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
              <ImageInput name="shopImageFile" className="block w-full text-sm" />
              <p className="text-xs text-slate-400">
                Upload a JPG or PNG — large phone photos are resized automatically. Leave empty to keep the current photo.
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
              defaultValue={usableImageUrl(store.shopImageUrl) ?? ""}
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
          {/* Publishing is controlled by MediStore (admin), not the owner. */}
          <p className="text-sm text-slate-600">
            Public page:{" "}
            {store.published ? (
              <strong className="text-emerald-700">Live</strong>
            ) : (
              <strong className="text-amber-700">Not published yet</strong>
            )}
            {" "}— MediStore publishes your page once the details are complete. Contact us
            to publish, unpublish or close your account.
          </p>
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

      {/* Additional pharmacists for 24x7 & hospital pharmacies */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Additional pharmacists (24×7 &amp; hospital stores)
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add shift or duty pharmacists if your pharmacy has more than one registered pharmacist.
          </p>
        </div>

        {additionalPharmacists.length > 0 && (
          <div className="space-y-4">
            {additionalPharmacists.map((ph) => {
              const phPhoto = pharmacistPhotoSrc(store.id, ph, store.updatedAt.getTime());
              return (
                <div key={ph.id} className="space-y-4 rounded-lg border border-slate-200 p-4">
                  <form action={updatePharmacistAction} className="space-y-4">
                    <input type="hidden" name="id" value={ph.id} />
                    <Field label="Pharmacist name" name="name" defaultValue={ph.name} required />
                    <Field
                      label="Qualification (optional)"
                      name="qualification"
                      defaultValue={ph.qualification ?? ""}
                      placeholder="e.g. B.Pharm, D.Pharm"
                    />
                    <Field
                      label="Registration number"
                      name="regNumber"
                      defaultValue={ph.regNumber}
                    />
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Pharmacist photograph</span>
                      <div className="flex items-start gap-4">
                        {phPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={phPhoto}
                            alt={`Pharmacist ${ph.name}`}
                            className="h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                            No photo
                          </div>
                        )}
                        <div className="flex-1 space-y-2">
                          <ImageInput name="photoFile" className="block w-full text-sm" />
                          {phPhoto && (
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
                          name="photoUrl"
                          defaultValue={usableImageUrl(ph.photoUrl) ?? ""}
                          placeholder="https://..."
                          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                      </details>
                    </div>
                    <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                      Save pharmacist
                    </button>
                  </form>
                  <form action={removePharmacistAction} className="border-t border-slate-100 pt-3">
                    <input type="hidden" name="id" value={ph.id} />
                    <ConfirmSubmit
                      message={`Remove pharmacist ${ph.name}?`}
                      className="text-sm font-semibold text-red-600 hover:underline"
                    >
                      Remove pharmacist
                    </ConfirmSubmit>
                  </form>
                </div>
              );
            })}
          </div>
        )}

        <details className="rounded-lg border border-dashed border-slate-300 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-emerald-700">
            + Add another pharmacist
          </summary>
          <form action={addPharmacistAction} className="mt-4 space-y-4">
            <Field label="Pharmacist name" name="name" placeholder="Full name" required />
            <Field
              label="Qualification (optional)"
              name="qualification"
              placeholder="e.g. B.Pharm, D.Pharm"
            />
            <Field label="Registration number" name="regNumber" placeholder="UPSPC-..." />
            <div className="space-y-2">
              <span className="text-sm font-medium">Pharmacist photograph (optional)</span>
              <ImageInput name="photoFile" className="block w-full text-sm" />
              <details className="text-xs text-slate-400">
                <summary className="cursor-pointer">Or use an external image URL</summary>
                <input
                  name="photoUrl"
                  placeholder="https://..."
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </details>
            </div>
            <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              Add pharmacist
            </button>
          </form>
        </details>
      </section>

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
